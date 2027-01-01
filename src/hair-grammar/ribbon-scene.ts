import { eyeInk } from './eye-slot';
import { ribbonPath, ringPath, ringPathCrisp, solidPath, toCell, tonePath, type Accessory, type HeadFrame, type PieceGradient, type Ribbon, type RibbonProfile } from './ribbon';

/** Palette de la scène au trait : encre, papier. Les gris des bandes de ton viennent du profil (mesurés sur la référence). */
export interface RibbonStyle { readonly ink: string; readonly paper: string; readonly widthScale: number; readonly minW: number }
export const RIBBON_STYLE: RibbonStyle = { ink: '#111111', paper: '#ffffff', widthScale: 1, minW: 0.3 };
const hex = (g: number): string => { const h = Math.max(0, Math.min(255, Math.round(g))).toString(16).padStart(2, '0'); return `#${h}${h}${h}`; };

/**
 * PALETTE INJECTABLE : comment un gris MESURÉ (0-255) devient une couleur de remplissage, et de quelle couleur est l'encre. Par défaut (`GRAY_PALETTE`) le gris reste un gris : la scène de référence
 * est identique octet pour octet à celle d'avant. Le moteur principal en injecte une autre (gris → teinte des cheveux, `repr/restitute.ts`) : MÊMES chemins, MÊMES niveaux, autre couleur.
 */
export interface RibbonPalette {
  readonly ink: string; readonly gray: (g: number) => string;
  /**
   * PEINTURE DÉPENDANT DE LA POSITION (passe 26, `repr/restitute.ts#gradientPalette`, docs/HAIR-COLOR-RENDER.md) : le dégradé racine → pointe du moteur (`appearance.gradient`) n'avait aucun effet sur la couche de rubans, qui ne connaît que « gris → couleur ».
   * `paint` rend le remplissage (`url(#rg…)`, dégradé radial centré sur le crâne) d'un ton ou d'une bande ; `at` rend la couleur d'un gris à une position (u, v) du profil (rubans à dégradé propre) ; `defs` rend les dégradés enregistrés par `paint`.
   * Les trois sont absents de la palette grise et de la palette des cheveux : le rendu historique est alors identique octet pour octet.
   */
  readonly paint?: (g: number, f: HeadFrame) => string;
  readonly at?: (g: number, u: number, v: number) => string;
  /** Remplissage de l'ENCRE (masses pleines et traits noirs : en une seule balise, c'est la plus grande surface de la plupart des coiffures) : `url(#rg…)`, l'encre de chaque palette de la rampe. */
  readonly inkPaint?: (f: HeadFrame) => string;
  readonly defs?: (f: HeadFrame) => string;
  /** Passe 53 : palette d'un groupe de pièces (`repr/palette-tint.ts`). Absente : toutes les pièces prennent cette palette. */
  readonly group?: (name: string) => RibbonPalette;
}
/** La palette qui peint cette pièce : celle de son groupe s'il y en a une. */
export const paletteOf = (a: { readonly group?: string }, pal: RibbonPalette): RibbonPalette => (a.group !== undefined && pal.group ? pal.group(a.group) : pal);
export const GRAY_PALETTE = (ink: string): RibbonPalette => ({ ink, gray: hex });
/** Masque appliqué aux BANDES DE TON seulement (jamais à l'encre) : `defs` définit `<mask id="id">`. Absent : aucune différence avec la scène d'avant. */
export interface ToneMask { readonly id: string; readonly defs: string }
/** Contenu d'une scène sans enveloppe : `defs` (dégradés, œil) et `body` (bandes, ou tons + masses + rubans), dans l'ordre de peinture, sans papier. */
export interface RibbonInner { readonly defs: string; readonly body: string }

/** Un ruban n'a un dégradé propre que si son gris mesuré dépasse ce seuil quelque part (sinon : noir commun). */
export const GRADIENT_MIN_GRAY = 90;
/** Gain sur le gris mesuré : la pointe est déjà amincie par l'effilement, éclaircir en plus compterait deux fois le fondu. */
export const GRADIENT_GAIN = 0.7;
const GRAY_FLOOR = 17; const GRAY_CEIL = 215; const STOPS = 5;
const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
/** Dégradé linéaire racine → pointe d'un ruban (axe = premier → dernier point, en pixels de cellule). */
function ribbonGradient(r: Ribbon, id: string, f: { ox: number; oy: number; unit: number }, gray: (g: number) => string): string | null {
  const g = r.g; const n = r.p.length;
  if (!g || g.length !== n || n < 2) return null;
  const a = r.p[0] as readonly number[]; const b = r.p[n - 1] as readonly number[];
  const x1 = f.ox + (a[0] as number) * f.unit; const y1 = f.oy + (a[1] as number) * f.unit; const x2 = f.ox + (b[0] as number) * f.unit; const y2 = f.oy + (b[1] as number) * f.unit;
  if (Math.hypot(x2 - x1, y2 - y1) < 0.5) return null;
  const stops = Array.from({ length: STOPS }, (_, k) => { const i = Math.round((k * (n - 1)) / (STOPS - 1)); return `<stop offset="${f1((i / (n - 1)) * 100)}%" stop-color="${gray(Math.max(GRAY_FLOOR, Math.min(GRAY_CEIL, (g[i] as number) * GRADIENT_GAIN)))}"/>`; }).join('');
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}">${stops}</linearGradient>`;
}

/** Centre (moyenne des points, repère u, v) d'un ruban : sa position pour la palette dépendant de la position. */
const centre = (r: Ribbon): readonly [number, number] => { let u = 0; let v = 0; for (const q of r.p) { u += q[0]; v += q[1]; } return [u / r.p.length, v / r.p.length]; };

/** Identifiant déterministe du découpage d'une pièce : FNV-1a de l'anneau (cellules, arrondi 0,1 px). Préfixe `rgc` : `restituteGroup` le réécrit par tête (`<prefix>-rgc…`), deux têtes d'une même scène ne partagent donc jamais un identifiant. */
const clipId = (ring: readonly (readonly [number, number])[], f: HeadFrame): string => { let h = 2166136261; for (const [u, v] of ring) { const p = toCell(f, u, v); for (const x of [p.x, p.y]) { h ^= Math.round(x * 10); h = Math.imul(h, 16777619) >>> 0; } } return `rgc${h.toString(36)}`; };
/** Identifiant déterministe d'un dégradé de pièce (préfixe `rgs`, réécrit par tête comme `rgc`) : même axe et mêmes couleurs = même dégradé. */
const hashText = (t: string): string => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
/** Dégradé d'une pièce : identifiant + définition SVG. Avec une palette à dégradé racine → pointe (`at`), chaque stop prend la couleur à SA position sur l'axe. */
export function pieceGradient(g: PieceGradient, f: HeadFrame, pal: RibbonPalette): { id: string; def: string } {
  const a = toCell(f, g.a[0], g.a[1]); const b = toCell(f, g.b[0], g.b[1]);
  const stops = g.stops.map(([o, gray, op]) => { const c = pal.at ? pal.at(gray, g.a[0] + (g.b[0] - g.a[0]) * o, g.a[1] + (g.b[1] - g.a[1]) * o) : pal.gray(gray); return `<stop offset="${Math.round(o * 1000) / 1000}" stop-color="${c}"${op !== undefined && op < 1 ? ` stop-opacity="${Math.round(op * 1000) / 1000}"` : ''}/>`; }).join('');
  const body = `gradientUnits="userSpaceOnUse" x1="${f1(a.x)}" y1="${f1(a.y)}" x2="${f1(b.x)}" y2="${f1(b.y)}">${stops}</linearGradient>`;
  const id = `rgs${hashText(body)}`;
  return { id, def: `<linearGradient id="${id}" ${body}` };
}
/** Remplissage d'une pièce : couleur propre, dégradé, encre, ou gris → palette (dans cet ordre de priorité). */
export function pieceFill(a: Pick<Accessory, 'fill' | 'gray' | 'grad' | 'ink' | 'group'>, f: HeadFrame, base: RibbonPalette): string {
  if (a.fill) return a.fill;
  const pal = paletteOf(a, base);
  if (a.grad) return `url(#${pieceGradient(a.grad, f, pal).id})`;
  if (a.ink) return pal.inkPaint ? pal.inkPaint(f) : pal.ink;
  return pal.paint ? pal.paint(a.gray ?? 128, f) : pal.gray(a.gray ?? 128);
}
/** Pièces du profil (`accessories`), peintes par-dessus les rubans : une balise par pièce ; `fill` propre, ou `gray` → palette des cheveux (reflets, qui suivent la teinte). Profil sans pièce : chaîne vide, scène inchangée octet pour octet.
 *  Pièce à `clip` / `opacity` (ombre portée, passe 34) : `clip-path` vers une définition de `accessoryDefs` et `fill-opacity` ; toujours UNE balise `<path>` par pièce (les découpages vivent dans les `defs`, pas dans le corps : le décompte des chemins de `repr/verify.ts` reste exact). */
export const accessoryMarkup = (P: RibbonProfile, pal: RibbonPalette = GRAY_PALETTE(RIBBON_STYLE.ink)): string => (P.accessories ?? []).map((a) => `<path d="${(a.crisp ? ringPathCrisp : ringPath)(a.ring, P.frame)}" fill="${pieceFill(a, P.frame, pal)}"${a.opacity !== undefined ? ` fill-opacity="${Math.round(a.opacity * 1000) / 1000}"` : ''}${a.clip ? ` clip-path="url(#${clipId(a.clip, P.frame)})"` : ''}${a.edge ? ` stroke="${a.edge}" stroke-width="${f1((a.edgeW ?? 0.006) * P.frame.unit)}" stroke-linejoin="round"` : ''}/>`).join('');
/** Définitions des pièces (découpages des `clip`, dégradés des `grad`), une par contenu distinct. Chaîne vide si aucune pièce n'en porte. */
export const accessoryDefs = (P: RibbonProfile, pal: RibbonPalette = GRAY_PALETTE(RIBBON_STYLE.ink)): string => {
  const seen = new Set<string>(); let out = '';
  for (const a of P.accessories ?? []) {
    if (a.clip) { const id = clipId(a.clip, P.frame); if (!seen.has(id)) { seen.add(id); out += `<clipPath id="${id}"><path d="${ringPath(a.clip, P.frame)}"/></clipPath>`; } }
    if (a.grad && !a.fill) { const g = pieceGradient(a.grad, P.frame, paletteOf(a, pal)); if (!seen.has(g.id)) { seen.add(g.id); out += g.def; } }
  }
  return out;
};

const wrap = (inner: RibbonInner, view: { w: number; h: number; px: number }, paper: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view.w} ${view.h}" width="${view.w * view.px}" height="${view.h * view.px}"><defs>${inner.defs}</defs><rect width="100%" height="100%" fill="${paper}"/>${inner.body}</svg>`;

/** Couche à bandes iso-tons : un `<path>` évenodd par seuil, du plus clair au plus sombre ; le dernier seuil porte l'encre de la palette. */
export function bandInner(P: RibbonProfile, pal: RibbonPalette): RibbonInner {
  const b = P.bands ?? []; const last = b.length - 1;
  const body = b.map((q, i) => `<path d="${q.d}" fill="${i === last ? (pal.inkPaint ? pal.inkPaint(P.frame) : pal.ink) : (pal.paint ? pal.paint(q.gray, P.frame) : pal.gray(q.gray))}" fill-rule="evenodd"/>`).join('');
  return { defs: pal.defs ? pal.defs(P.frame) : '', body };   // `body` est calculé d'abord : les définitions sont enregistrées à l'appel de `paint` / `inkPaint`
}

/** Scène à bandes : un `<path>` évenodd par seuil, du plus clair au plus sombre. Le dernier seuil porte l'encre : son gris est remplacé par l'encre de la scène. */
export function bandScene(P: RibbonProfile, view: { w: number; h: number; px: number }, st: RibbonStyle = RIBBON_STYLE): string {
  const i = bandInner(P, GRAY_PALETTE(st.ink));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view.w} ${view.h}" width="${view.w * view.px}" height="${view.h * view.px}"><rect width="100%" height="100%" fill="${st.paper}"/>${i.body}</svg>`;
}

/**
 * Couches de STRUCTURE (sans papier ni enveloppe) : bandes de ton → œil → masses pleines + rubans noirs → rubans à dégradé. `layers = 'auto'` prend les bandes si le profil en porte.
 * C'est la brique commune de `ribbonScene` (référence, papier blanc) et de `repr/restitute.ts` (moteur principal, palette des cheveux) : un seul constructeur de chemins.
 */
export function ribbonInner(P: RibbonProfile, st: RibbonStyle = RIBBON_STYLE, pal: RibbonPalette = GRAY_PALETTE(st.ink), rolesIn: ReadonlySet<string> = new Set(['hair', 'face']), layers: 'auto' | 'bands' | 'ribbons' = 'auto', toneMask?: ToneMask): RibbonInner {
  if (P.bands && layers !== 'ribbons') return bandInner(P, pal);
  const f = P.frame;
  // Si le profil porte une place d'œil, le vrai moteur d'yeux remplace l'encre tracée du rôle `eye` ; sinon la trace est conservée.
  const eye = P.eyeSlot ? eyeInk(P.eyeSlot) : null;
  const roles = eye ? rolesIn : new Set([...rolesIn, 'eye']);
  const tones0 = [...P.tones].sort((a, b) => a.level - b.level).map((t) => `<path d="${tonePath(t, f)}" fill="${pal.paint ? pal.paint(t.gray, f) : pal.gray(t.gray)}" fill-rule="evenodd"/>`).join('');
  const tones = toneMask ? `<g mask="url(#${toneMask.id})">${tones0}</g>` : tones0;
  const solids = P.solids.filter((s) => roles.has(s.role)).map((s) => solidPath(s, f)).join(' ');
  // Rubans à gris mesuré clair quelque part : remplis un à un par un dégradé racine → pointe ; les autres restent dans le trait noir commun.
  const kept = P.ribbons.filter((r) => roles.has(r.role));
  const isGrad = (r: Ribbon): boolean => !!r.g && Math.max(...r.g) > GRADIENT_MIN_GRAY;
  const gradDefs: string[] = []; const gradPaths: string[] = [];
  const flat: Ribbon[] = [];
  for (const r of kept) {
    const d = isGrad(r) ? ribbonPath(r, f, st.widthScale, st.minW) : '';
    const id = `rg${r.id}`; const c = pal.at && d ? centre(r) : null; const gr = d ? ribbonGradient(r, id, f, c ? ((g: number): string => pal.at!(g, c[0], c[1])) : pal.gray) : null;
    if (d && gr) { gradDefs.push(gr); gradPaths.push(`<path d="${d}" fill="url(#${id})"/>`); } else flat.push(r);
  }
  const ink = flat.map((r) => ribbonPath(r, f, st.widthScale, st.minW)).filter(Boolean).join(' ');
  const inkFill = pal.inkPaint ? pal.inkPaint(f) : pal.ink;   // AVANT `defs` : la palette à dégradé enregistre ses définitions à la demande (un `url(#…)` sans définition = encre invisible, vu sur la tresse)
  const acc = accessoryMarkup(P, pal); const accDefs = accessoryDefs(P, pal);   // AVANT `defs` (même raison que `inkFill`)
  return { defs: `${toneMask ? toneMask.defs : ''}${eye ? eye.defs : ''}${pal.defs ? pal.defs(f) : ''}${gradDefs.join('')}${accDefs}`, body: `${tones}${eye ? eye.markup : ''}<path d="${solids} ${ink}" fill="${inkFill}" fill-rule="nonzero"/>${gradPaths.join('')}${acc}` };
}

/**
 * Scène complète, ordre de peinture : papier → bandes de ton (claires puis sombres) → masses pleines → rubans fins.
 * SVG de chemins uniquement (aucun filtre) ; une seule balise `<path>` par bande et une pour toute l'encre → peu de nœuds, rastérisation rapide.
 */
export function ribbonScene(P: RibbonProfile, view: { w: number; h: number; px: number }, st: RibbonStyle = RIBBON_STYLE, rolesIn: ReadonlySet<string> = new Set(['hair', 'face']), layers: 'auto' | 'bands' | 'ribbons' = 'auto'): string {
  // Profil à bandes iso-tons précompilées : papier → bandes (claires puis sombres) ; aucun chemin à reconstruire (construction = concaténation).
  if (P.bands && layers !== 'ribbons') return bandScene(P, view, st);
  return wrap(ribbonInner(P, st, GRAY_PALETTE(st.ink), rolesIn, layers), view, st.paper);
}

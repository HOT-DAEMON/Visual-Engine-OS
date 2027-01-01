import type { ResolvedAppearance } from '../../appearance';
import { mix } from '../../core/color';
import type { FaceLandmarks } from '../../face';
import { posedFace, type PosedFace } from '../../face/pose';
import { hexOf, labRgb, toLab } from '../../relief/oklab';
import { SKULL } from '../descriptors/mask';
import { FACE01 } from '../ribbon-verify';
import { GRAY_PALETTE, paletteOf, pieceFill, pieceGradient, RIBBON_STYLE, ribbonInner, type RibbonInner, type RibbonPalette, type ToneMask } from '../ribbon-scene';
import { solidPath, toCell, type HeadFrame, type RibbonProfile } from '../ribbon';
import type { BackingBand, HairRepresentation, RefMap, ReprAnchor } from './types';

/**
 * RESTITUTION de la couche fidèle dans le moteur principal : les MÊMES chemins (`ribbonInner`, un seul constructeur) posés par une similitude (`<g transform>`), peints avec la palette des cheveux.
 * Rien n'est recalculé : même nombre de rubans, mêmes anneaux (donc mêmes trous), mêmes niveaux de gris — seule la couleur change (gris mesuré → teinte des cheveux).
 */
export const GRAY_LO = 30; export const GRAY_HI = 240;
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Plage de tons des cheveux utilisée par la palette : la bande la plus claire de la référence est un reflet doux (`TONE_HI`), pas la couleur de la lumière pleine ; l'encre est l'ombre propre des cheveux (`TONE_INK`). */
export const TONE_HI = 0.35; export const TONE_LO = -0.8; export const TONE_INK = -1;
/** Gris mesuré (0-255) → ton continu des cheveux : 30 = ombre (`TONE_LO`), 240 = reflet doux (`TONE_HI`). L'ordre des niveaux est conservé (monotone) ; l'encre reste dans la famille de la couleur (aucun noir pur sous des cheveux clairs). */
export function hairPalette(ra: ResolvedAppearance): RibbonPalette {
  const ink = ra.tone(TONE_INK); const raw = (g: number): string => ra.tone(TONE_LO + (TONE_HI - TONE_LO) * clamp01((g - GRAY_LO) / (GRAY_HI - GRAY_LO)));
  const d = clamp01((DARK_FROM - lumHex(ra.base)) / DARK_RANGE);
  return d <= 0 ? { ink, gray: raw } : darkLift(ra, ink, raw, d);   // cheveux clairs ou moyens : palette historique, au bit près
}

/**
 * Palette OBSERVÉE d'un profil (docs/HAIR-SEGMENT.md) : gris → couleur MESURÉE de la référence, interpolée en lumière linéaire entre les entrées présentes (constante hors bornes). Rend `null` si le profil n'en porte pas.
 * Pourquoi : la rampe du moteur (base + ombre + lumière) ne représente pas une référence bi-tonale (brun sombre / crème : écart de 35/255 mesuré sur h16). Non recolorable : c'est la couleur de LA référence.
 */
export function observedPalette(P: RibbonProfile): RibbonPalette | null {
  const o = P.observedPalette; if (!o || o.lut.length === 0) return null;
  const lin = (c: number): number => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const enc = (l: number): number => Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055));
  const rgb = (h: string): number[] => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16))); const stops = o.lut.map(([g, c]) => ({ g, c: rgb(c) }));
  const hex = (l: number[]): string => '#' + l.map((v) => enc(Math.min(1, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  return { ink: o.ink, gray: (g: number): string => { const a = stops[0]!; const z = stops[stops.length - 1]!; if (g <= a.g) return hex(a.c); if (g >= z.g) return hex(z.c); let i = 1; while (stops[i]!.g < g) i++; const lo = stops[i - 1]!; const hi = stops[i]!; const t = (g - lo.g) / (hi.g - lo.g); return hex(lo.c.map((v, k) => v + (hi.c[k]! - v) * t)); } };
}

/**
 * CHAMP DE CRÂNE (passe 26, docs/HAIR-COLOR-RENDER.md) : la position « le long de la mèche » d'un point de cheveu = sa distance à la surface du crâne du moteur (ellipse `SKULL`, 0,45 × 0,46 H) rapportée à la distance de la pointe `d98`
 * (98e centile des points d'encre hors du crâne). C'est LA définition de `scripts/hair-grammar/measure-color.py` : ce que la mesure lit, le rendu le reproduit, et la boucle mesure → rendu → mesure se vérifie.
 * Repère de tête des descripteurs : s = (u − axe)/H, t = (v − sommet)/H, H = menton − sommet ; axe = demi-contour du visage (la tête de face est symétrique), sommet et menton = repères du profil (`FACE01` par défaut).
 * Les points sont ceux du profil (rubans, anneaux de ton et de masse de rôle `hair`) : approximation du centile en AIRE de la mesure (les sommets de bord sont un peu plus loin que les pixels) — l'écart est mesuré par la boucle (docs/HAIR-COLOR-RENDER.md).
 */
export interface SkullField { readonly cu: number; readonly cv: number; readonly ru: number; readonly rv: number; readonly d98: number; readonly rho: (u: number, v: number) => number }
const SKULL_D = 0.455;   // (r − 1) × SKULL_D ≈ distance à la surface, en H (moyenne des deux demi-axes)
export function skullFieldOf(P: RibbonProfile): SkullField | null {
  const lm = P.landmarks ?? FACE01; const H = lm.chinV - lm.crownV; const axis = lm.faceContourU / 2;
  const cu = axis + SKULL.cs * H; const cv = lm.crownV + SKULL.ct * H; const ru = SKULL.rs * H; const rv = SKULL.rt * H;
  const dist = (u: number, v: number): number => (Math.hypot((u - cu) / ru, (v - cv) / rv) - 1) * SKULL_D;
  const ds: number[] = []; const add = (u: number, v: number): void => { const r = Math.hypot((u - cu) / ru, (v - cv) / rv); if (r > 1.02) ds.push((r - 1) * SKULL_D); };
  for (const r of P.ribbons) if (r.role === 'hair') for (const q of r.p) add(q[0], q[1]);
  for (const t of P.tones) if (t.level === 1) for (const ring of t.rings) for (const q of ring) add(q[0], q[1]);
  for (const s of P.solids) if (s.role === 'hair') for (const q of s.ring) add(q[0], q[1]);
  if (ds.length < 30) return null;
  ds.sort((a, b) => a - b); const d98 = ds[Math.min(ds.length - 1, Math.floor(0.98 * ds.length))] as number; if (!(d98 > 0.06)) return null;
  return { cu, cv, ru, rv, d98, rho: (u, v) => clamp01(dist(u, v) / d98) };
}

/**
 * ENCRE TEINTÉE par la rampe (dégradé seulement ; la palette plate reste « au bit près »). L'encre historique = l'ombre la plus profonde de la base : sa teinte glisse vers le rouge/brun saturé (`ra.tone(TONE_INK)`) — sur une pointe dorée, la masse de
 * cheveux devenait CUIVRE ROUGE alors que le plan demandait de l'or (mesuré en boucle fermée : course de teinte 4° pour 32° planifiés). On garde la CLARTÉ de l'encre (la structure ombre/lumière ne bouge pas) et on lui donne la TEINTE de la rampe,
 * avec la chroma de la rampe réduite comme l'est la clarté (√L_encre / L_base), hors gamut → chroma réduite.
 */
export function tintInk(ink: string, base: string): string {
  const i = toLab(ink); const b = toLab(base); const C = Math.hypot(b.a, b.b); const h = Math.atan2(b.b, b.a); const k = Math.sqrt(Math.max(0, i.L) / Math.max(0.05, b.L));
  for (let n = 0; n <= 10; n++) { const c = C * Math.min(1, k) * (1 - n / 10); const rgb = labRgb({ L: i.L, a: c * Math.cos(h), b: c * Math.sin(h) }); if (rgb.every((v) => v >= -0.5 && v <= 255.5) || n === 10) return hexOf(rgb.map((v) => Math.min(255, Math.max(0, v)))); }
  return ink;
}

/**
 * PALETTE À DÉGRADÉ RACINE → POINTE : `ra.ramp(ρ)` (le dégradé du moteur : `appearance.gradient` ou `look.tipColor`) donne la couleur de base à la position ρ ; chaque base redevient une palette de cheveux complète (`hairPalette` de son apparence : ombre, lumière, relèvement des cheveux
 * sombres), et chaque ton est peint par un dégradé radial centré sur le crâne qui passe d'une palette à l'autre. `mk` fabrique l'apparence d'une couleur de base (même réglage que la chevelure, sans dégradé).
 * Rend `null` si le profil n'a pas de champ de crâne (trop peu de points hors du crâne) : la palette des cheveux reste.
 */
export const GRADIENT_STOPS = 6;
export function gradientPalette(P: RibbonProfile, ra: ResolvedAppearance, mk: (base: string) => ResolvedAppearance, palOf: (a: ResolvedAppearance) => RibbonPalette = hairPalette): RibbonPalette | null {   // `palOf` (passe 34) : palette de chaque stop ; défaut = palette historique
  const F = skullFieldOf(P); if (!F) return null;
  const pals = Array.from({ length: GRADIENT_STOPS }, (_, k) => palOf(mk(ra.ramp(k / (GRADIENT_STOPS - 1)))));
  const inks = pals.map((p, k) => tintInk(p.ink, ra.ramp(k / (GRADIENT_STOPS - 1))));
  const rmax = 1 + F.d98 / SKULL_D; const defs = new Map<string, string>(); const q = (v: number): string => (Math.round(v * 1000) / 1000).toString();
  const radial = (id: string, f: HeadFrame, col: (p: RibbonPalette, k: number) => string): string => {
    if (defs.has(id)) return `url(#${id})`;
    const c = toCell(f, F.cu, F.cv); const sx = F.ru * f.unit * rmax; const sy = F.rv * f.unit * rmax;
    const stops = [`<stop offset="0" stop-color="${col(pals[0]!, 0)}"/>`, ...pals.map((p, k) => `<stop offset="${q((1 + (k / (GRADIENT_STOPS - 1)) * (rmax - 1)) / rmax)}" stop-color="${col(p, k)}"/>`)].join('');
    defs.set(id, `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="matrix(${q(sx)} 0 0 ${q(sy)} ${q(c.x)} ${q(c.y)})">${stops}</radialGradient>`); return `url(#${id})`;
  };
  const paint = (g: number, f: HeadFrame): string => radial(`rgf${g}`, f, (p) => p.gray(g));
  return { ink: pals[0]!.ink, gray: pals[0]!.gray, paint, inkPaint: (f) => radial('rgfink', f, (_p, k) => inks[k]!), at: (g, u, v) => pals[Math.round(F.rho(u, v) * (GRADIENT_STOPS - 1))]!.gray(g), defs: () => [...defs.values()].join('') };
}

/** Obscurité d'une couleur de cheveux : 0 au-dessus de `DARK_FROM` (luminance 0-255 de la base), 1 à `DARK_FROM − DARK_RANGE` et en dessous. */
export const DARK_FROM = 90; export const DARK_RANGE = 55;
/** Écart de luminance (0-255) visé entre l'encre et le reflet doux sur cheveux très sombres, et exposant de la courbe qui étire les tons moyens (< 1 = relève les ombres moyennes). */
export const DARK_MIN_SPREAD = 80; export const DARK_GAMMA = 0.85;
const lumHex = (hex: string): number => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
/**
 * Cheveux SOMBRES : sur du brun très foncé, le ton historique envoie tous les gris moyens de la référence à une luminance proche de l'encre (21-30 contre 17) : la texture des mèches s'écrase.
 * Chaque ton vise `inkL + (hiL − inkL) × t^DARK_GAMMA` (t = position du gris dans [GRAY_LO, GRAY_HI], `hiL` ≥ `inkL + DARK_MIN_SPREAD`), mélangé à la palette historique selon l'obscurité `d` ; on ne fait que RELEVER
 * (cible = brut + d × max(0, droite − brut)) : combinaison convexe de fonctions croissantes, donc l'ordre des niveaux reste monotone, et l'encre n'est pas touchée. Teinte gardée : mélange vers la lumière des cheveux, puis vers le blanc si
 * elle ne suffit pas. Mémoïsé par niveau de gris (la palette est appelée par chemin).
 */
function darkLift(ra: ResolvedAppearance, ink: string, raw: (g: number) => string, d: number): RibbonPalette {
  const memo = new Map<number, string>(); const inkL = lumHex(ink); const hiL = Math.max(lumHex(raw(GRAY_HI)), inkL + DARK_MIN_SPREAD);
  const lift = (g: number): string => {
    const hit = memo.get(g); if (hit) return hit;
    const c0 = raw(g); const t = clamp01((g - GRAY_LO) / (GRAY_HI - GRAY_LO)); const l0 = lumHex(c0); const target = l0 + d * Math.max(0, inkL + (hiL - inkL) * Math.pow(t, DARK_GAMMA) - l0);
    let c = c0;
    if (target - l0 > 0.5) {
      const toward = lumHex(ra.light) >= target ? ra.light : '#ffffff'; let lo = 0; let hi = 1;
      for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (lumHex(mix(c0, toward, m)) < target) lo = m; else hi = m; }
      c = mix(c0, toward, hi);
    }
    memo.set(g, c); return c;
  };
  return { ink, gray: lift };
}

/** Plage de l'ajustement de largeur des références de FACE : ±12 % autour de l'échelle verticale (au-delà, la tête du moteur n'a plus les proportions de la référence : repli procédural). */
export const FRONTAL_WIDTH_FIT = 0.12;
/**
 * Échelle référence → moteur (px moteur par unité de profil). 3/4 et profil : verticale seule (œil → menton), le LACET absorbe l'écart de largeur (`fitYaw`). De FACE (lacet figé à 0°, rien d'autre ne l'absorbe) :
 * moyenne géométrique de l'échelle verticale et de l'échelle horizontale (œil proche → bord lointain du crâne), bornée à ±`FRONTAL_WIDTH_FIT` : l'écart de largeur est partagé entre largeur et hauteur au lieu d'être subi tout entier.
 */
export function refScale(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace | null): number {
  const kv = (2 * (lm.chinY - lm.eyeY)) / P.frame.unit;
  if (anchor.pose !== 'frontal' || !posed) return kv;
  const eyeX = anchor.eye === 'imageRight' ? lm.orbit.right.cx : lm.orbit.left.cx; const far = anchor.eye === 'imageRight' ? -posed.skullHalf(lm.eyeY) : posed.skullHalf(lm.eyeY);
  const kw = Math.abs(eyeX - far) / (refContourU(P) * P.frame.unit); const r = Math.sqrt(kw / kv);
  return kv * Math.min(1 + FRONTAL_WIDTH_FIT, Math.max(1 - FRONTAL_WIDTH_FIT, Number.isFinite(r) ? r : 1));
}

/**
 * Repère de la référence → repère du moteur principal : unité = 2 × (menton − yeux) (même convention que `measure-cuts.py`), origine = centre de l'œil PROCHE.
 * Tête de face : `lm.orbit` ; tête POSÉE : le nœud posé de l'œil proche (`posed.nodes`) — l'œil se déplace à l'écran avec le lacet, la référence doit le suivre (sinon décalage ≈ la course de l'œil).
 */
export function refMapFromFace(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace | null = null): RefMap {
  const k = refScale(P, anchor, lm, posed ?? (anchor.pose === 'frontal' ? posedFace(lm, 0) : null)); const o = anchor.eye === 'imageRight' ? lm.orbit.right : lm.orbit.left;
  const n = anchor.pose === 'frontal' ? undefined : posed?.nodes.get(anchor.eye === 'imageRight' ? 'eyeR' : 'eyeL'); const cx = n ? n.x : o.cx; const cy = n ? n.y : o.cy;   // de face : l'œil DESSINÉ (orbite), pas le nœud posé (écart jusqu'à 0,08 H à lacet nul)
  return { k, tx: cx - k * P.frame.ox, ty: cy - k * P.frame.oy };
}

/** Distance œil proche → contour lointain du visage dans la RÉFÉRENCE (fraction de la hauteur de tête, positive) : `faceContourU` du profil (repère mesuré), à défaut celui de la cellule 01. */
export const refContourU = (P: RibbonProfile): number => Math.abs((P.landmarks ?? FACE01).faceContourU);

/** Même distance sur la tête POSÉE du moteur principal : œil proche (nœud posé) → contour lointain du crâne à la ligne des yeux, divisée par l'unité de la référence mise à l'échelle. */
export function posedContourU(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace): number {
  const k = refScale(P, anchor, lm, posed); const n = anchor.pose === 'frontal' ? (anchor.eye === 'imageRight' ? { x: lm.orbit.right.cx } : { x: lm.orbit.left.cx }) : posed.nodes.get(anchor.eye === 'imageRight' ? 'eyeR' : 'eyeL'); if (!n) return NaN;
  const far = anchor.eye === 'imageRight' ? -posed.skullHalf(lm.eyeY) : posed.skullHalf(lm.eyeY);
  return Math.abs(n.x - far) / (k * P.frame.unit);
}
/** Écart (fraction de la hauteur de tête) entre la tête posée et la référence : 0 = même cadrage œil → contour. */
export const contourGap = (P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks, posed: PosedFace): number => posedContourU(P, anchor, lm, posed) - refContourU(P);

/**
 * Lacet (degrés, convention `FaceHeadPose.yawDeg`) qui rapproche le plus la tête du moteur principal de la référence, cherché par pas de 0,5° du côté de l'œil proche (œil proche à droite de l'image ⇒ visage tourné
 * vers la gauche ⇒ lacet négatif). Rend aussi l'écart résiduel : un écart > `contourTolU` veut dire qu'AUCUN lacet ne convient à cette tête (proportions trop différentes de la référence).
 */
export function fitYaw(P: RibbonProfile, anchor: ReprAnchor, lm: FaceLandmarks): { yawDeg: number; gap: number } {
  if (anchor.pose === 'frontal') return { yawDeg: 0, gap: contourGap(P, anchor, lm, posedFace(lm, 0)) };   // référence de FACE : le lacet n'est pas ajusté (0°), seul l'écart de largeur de visage est mesuré
  const sign = anchor.eye === 'imageRight' ? -1 : 1; let best = { yawDeg: 0, gap: Infinity };
  for (let a = 0; a <= 75; a += 0.5) { const y = sign * a; const g = contourGap(P, anchor, lm, posedFace(lm, y)); if (Math.abs(g) < Math.abs(best.gap)) best = { yawDeg: y, gap: g }; }
  return best;
}

export interface RestituteOpts {
  /** `bands` : couche fidèle au pixel (porte aussi les traits du visage) ; `ribbons` : structure ; `auto` : bandes si le profil en a. */
  readonly layers?: 'auto' | 'bands' | 'ribbons';
  /** `hair` : rôle cheveux seulement, sans œil de référence (le moteur principal dessine le visage) ; `all` : profil entier (planche de référence). */
  readonly scope?: 'hair' | 'all';
  /** Masque des bandes de ton sur le visage (`toneExclusion`), actif par défaut en portée `hair` ; `false` seulement pour les artefacts « avant ». */
  readonly maskTones?: boolean;
  /** Silhouette de la tête du moteur (chemin SVG, repère du parent du groupe) : requise pour `jawBacking`, qu'elle exclut (le fond ne montre que l'écart entre le menton du moteur et la masse extraite). */
  readonly faceOutline?: string;
  /**
   * PROFONDEUR cou / nuque (passe 44, docs/HAIR-PASS44-DEPTH.md) : `true` sort le fond sombre sous le visage (`jawBacking` + bandes de nuque = la masse DERRIÈRE la tête et le cou) de `markup` pour le rendre dans `back`, que l'hôte peint AVANT le cou.
   * Les mèches du groupe (rideaux, frange, calotte) restent devant. Absent / `false` : `markup` contient le fond comme avant, octet pour octet (planches, vérificateurs, tests).
   */
  readonly splitBack?: boolean;
  /** Identifiant posé sur le groupe de mèches (`<g id>`) pour que l'hôte le reprenne par `<use>` au-dessus des yeux (occlusion sourcils / paupières, passe 44). Absent = aucun attribut ajouté, octet pour octet. */
  readonly groupId?: string;
}

/** Vue de rendu d'un profil : en portée `hair`, ni rubans/masses de visage ou d'œil, ni œil de référence (objet dérivé, le profil n'est pas modifié). */
export function scopedProfile(P: RibbonProfile, scope: 'hair' | 'all'): RibbonProfile {
  return scope === 'all' ? P : { ...P, eyeSlot: undefined, ribbons: P.ribbons.filter((r) => r.role === 'hair'), solids: P.solids.filter((s) => s.role === 'hair') };
}
/**
 * Masque des bandes de ton en portée `hair` : les tons de la référence portent aussi l'ombrage du VISAGE (joue, lèvre, dessous de frange) ; sur le visage du moteur principal ils se liraient comme des taches.
 * On exclut donc (noir) les masses de rôle `face` et les zones protégées du profil (yeux, nez, bouche) : mêmes règles que `iso-verify.ts` (« les cheveux ne recouvrent pas le visage »).
 */
export function toneExclusion(P: RibbonProfile, id: string): ToneMask {
  const face = P.solids.filter((s) => s.role === 'face' || s.role === 'eye').map((s) => solidPath(s, P.frame)).join(' ');
  const boxes = (P.protect ?? []).map((z) => { const a = toCell(P.frame, z.box[0], z.box[1]); const b = toCell(P.frame, z.box[2], z.box[3]); return `<rect x="${f3(a.x)}" y="${f3(a.y)}" width="${f3(b.x - a.x)}" height="${f3(b.y - a.y)}" fill="#000"/>`; }).join('');
  return { id, defs: `<mask id="${id}" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000"><rect x="-4000" y="-4000" width="8000" height="8000" fill="#fff"/>${face ? `<path d="${face}" fill="#000"/>` : ''}${boxes}</mask>` };
}
const f3 = (v: number): string => (Math.round(v * 1000) / 1000).toString();

export function restituteInner(rep: HairRepresentation, pal: RibbonPalette, o: RestituteOpts = {}, maskId = 'tm'): RibbonInner {
  if (!rep.faithful) return { defs: '', body: '' };
  const scope = o.scope ?? 'hair';
  return ribbonInner(scopedProfile(rep.faithful, scope), RIBBON_STYLE, pal, scope === 'all' ? new Set(['hair', 'face']) : new Set(['hair']), o.layers ?? 'ribbons', scope === 'hair' && o.maskTones !== false ? toneExclusion(rep.faithful, maskId) : undefined);
}

const f = (v: number): string => (Math.round(v * 1000) / 1000).toString();
/** Fond sombre : l'anneau du visage de la référence (repère du profil → repère du groupe), peint avant les bandes ; le visage du moteur, dessiné par-dessus, ne laisse voir que l'écart. */
function jawBackingPath(P: RibbonProfile, ring: readonly (readonly [number, number])[], ink: string): string {
  const d = ring.map(([u, v], i) => { const q = toCell(P.frame, u, v); return `${i ? 'L' : 'M'}${f(q.x)} ${f(q.y)}`; }).join('') + 'Z';
  return `<path data-role="jaw-backing" d="${d}" fill="${ink}"/>`;
}
/** Teinte du fond sous le visage : le ton le plus SOMBRE des bandes de la référence (il se fond dans la masse de cheveux : l'encre pure faisait deux ailes noires à bord dur), à défaut l'encre. */
function jawBackingFill(P: RibbonProfile, pal: RibbonPalette, gray?: number): string {
  const g = (P.bands ?? []).map((b) => b.gray); return g.length ? pal.gray(Math.min(...g)) : gray !== undefined ? pal.gray(gray) : pal.ink;
}
/** Groupe SVG posé dans le repère du moteur principal ; identifiants de dégradé préfixés (plusieurs visages dans une scène). */
export function restituteGroup(rep: HairRepresentation, map: RefMap, pal: RibbonPalette, prefix: string, o: RestituteOpts = {}): { defs: string[]; markup: string; back: string } {
  const i = restituteInner(rep, pal, o, `${prefix}-tm`); const pre = (s: string): string => s.replace(/id="rg/g, `id="${prefix}-rg`).replace(/url\(#rg/g, `url(#${prefix}-rg`);
  const mid = `${prefix}-jb`; const jb = rep.jawBacking && rep.faithful && o.faceOutline && (o.scope ?? 'hair') === 'hair';   // fond sombre sous le visage (cf. `HairRepresentation.jawBacking`)
  const clips = new Map<NonNullable<BackingBand['clip']>, string>(); for (const b of rep.jawBackingBands ?? []) if (b.clip && !clips.has(b.clip)) clips.set(b.clip, `${prefix}-jbc${clips.size}`);   // passe 52 : découpes propres au fond
  const bands = (rep.jawBackingBands ?? []).map((b) => jawBackingPath(rep.faithful!, b.ring, pieceFill(b.grad || b.ink ? b : { fill: paletteOf(b, pal).gray(b.gray) }, rep.faithful!.frame, pal)).replace('data-role="jaw-backing"', `data-role="jaw-backing-band"${b.opacity !== undefined ? ` fill-opacity="${f(b.opacity)}"` : ''}${b.clip ? ` clip-path="url(#${clips.get(b.clip)})"` : ''}`)).join('');   // passe 32 : modelé de la nuque, dans le même masque que le fond
  const bandDefs = jb ? (rep.jawBackingBands ?? []).flatMap((b) => (b.grad ? [pieceGradient(b.grad, rep.faithful!.frame, paletteOf(b, pal))] : [])) : [];
  const back = jb ? `<g mask="url(#${mid})"><g transform="matrix(${f(map.k)} 0 0 ${f(map.k)} ${f(map.tx)} ${f(map.ty)})">${jawBackingPath(rep.faithful!, rep.jawBacking!, jawBackingFill(rep.faithful!, paletteOf({ group: 'back/body' }, pal), rep.jawBackingGray))}${pre(bands)}</g></g>` : '';
  const bdefs = jb ? [`<mask id="${mid}" maskUnits="userSpaceOnUse" x="-4000" y="-4000" width="8000" height="8000"><rect x="-4000" y="-4000" width="8000" height="8000" fill="#fff"/><path d="${o.faceOutline}" fill="#000"/></mask>`, ...[...new Map(bandDefs.map((g) => [g.id, g.def])).values()].map(pre), ...(rep.faithful ? [...clips].map(([ring, id]) => `<clipPath id="${id}">${jawBackingPath(rep.faithful!, ring, '#000')}</clipPath>`) : [])] : [];
  const gid = o.groupId ? ` id="${o.groupId}"` : '';
  return { defs: [...bdefs, ...(i.defs ? [pre(i.defs)] : [])], markup: `${o.splitBack ? '' : back}<g${gid} data-repr="${rep.id}" transform="matrix(${f(map.k)} 0 0 ${f(map.k)} ${f(map.tx)} ${f(map.ty)})">${pre(i.body)}</g>`, back: o.splitBack ? back : '' };
}

/** Scène autonome (planche de référence, tests) : papier + couche fidèle à l'échelle `px`. Palette grise par défaut = même rendu que `ribbonScene`. */
export function restituteScene(rep: HairRepresentation, view: { w: number; h: number; px: number }, o: RestituteOpts & { pal?: RibbonPalette; paper?: string } = {}): string {
  const g = restituteGroup(rep, { k: view.px, tx: 0, ty: 0 }, o.pal ?? GRAY_PALETTE(RIBBON_STYLE.ink), 'sc', { scope: 'all', layers: 'auto', ...o });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view.w * view.px} ${view.h * view.px}" width="${view.w * view.px}" height="${view.h * view.px}"><defs>${g.defs.join('')}</defs><rect width="100%" height="100%" fill="${o.paper ?? RIBBON_STYLE.paper}"/>${g.markup}</svg>`;
}

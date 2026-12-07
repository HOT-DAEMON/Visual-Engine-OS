/**
 * Itération 20 : masque de la couche tête (raster) pour la jonction tête / cou.
 *
 * Contexte (mesuré aux itérations 16 à 19) : la tête 3D est une IMAGE (PNG 720×840 intégré dans le SVG), pas des tracés. Jusqu'à l'itération 19 elle était tranchée par une droite horizontale
 * (`nuchalClipY`) quel que soit le lacet : à 45°, 90° et 135° la droite passe par la bouche ou la mâchoire (tête « coupée »), et de dos elle tronque la queue de cheveux et laisse deux triangles de peau
 * (angles de la mâchoire) bordés d'un contour noir qui forme un « collier » sous les cheveux. Ce module remplace la droite par un masque calculé sur les pixels de la couche tête.
 *
 * Aucune dépendance (tableaux typés) pour rester testable ; l'assemblage (rendu de la couche, génération du `clipPath`) est dans `scripts/lib/figure-back.ts`.
 */
import { labOf } from '../verify/skin-tint';
export interface Rgba { readonly data: ArrayLike<number>; readonly width: number; readonly height: number }
/** Classes de pixels de la couche tête. */
export const HEAD_BG = 0, HEAD_DARK = 1, HEAD_SKIN = 2;
export const HEAD_DARK_MAX = 90; // calibré : cheveux et contours (24–48 par canal, `scripts/body-20/calib-head-colors.ts`) contre peau (144, 96, 72)

/**
 * Fond (couleur `bg` à `tol` près en distance L1). Si `skin` est donné : peau = pixel à moins de `skinDE` (ΔE76) de la peau de l'hôte ; TOUT le reste est « sombre » au sens de ce module, c'est-à-dire cheveux ou contour (classe `HEAD_DARK`,
 * quelle que soit la couleur des cheveux : l'hôte 7 a des cheveux châtains et la peau très claire). Sans `skin` : règle d'origine, sombre = tous les canaux sous `darkMax`.
 * (Itération 20 : la première version n'avait que la règle sombre ; elle prenait les cheveux châtains de l'hôte 7 pour de la peau.)
 */
/**
 * Itération 22 : écart maximal en a* et en b* (CIELAB) entre un pixel et la peau de l'hôte pour compter comme PEAU. Cause du défaut « cheveux blancs en bloc rectangulaire » (femme de 70 ans, hôte 11, 180°) : les gris clairs des
 * cheveux blancs ont le L* de la peau ombrée mais aucune teinte ; à ΔE76 < 25 seul, 24 770 des 24 917 pixels « peau » de la couche tête étaient des cheveux, la masse sombre (cheveux) ne comptait que les ombres, et le masque de nuque
 * coupait le reste en rectangles. Même tolérance que `NAPE_AB_TOL` (échantillon de nuque, itération 21). `undefined` (défaut de `classifyHead`) = règle d'origine, ΔE76 seul (témoin des tests négatifs).
 */
export const HEAD_SKIN_AB_TOL = 9;
export function classifyHead(img: Rgba, bg: readonly [number, number, number], tol = 12, darkMax = HEAD_DARK_MAX, skin?: readonly [number, number, number], skinDE = 25, skinAB?: number): Uint8Array {
  const { data, width: w, height: h } = img, out = new Uint8Array(w * h), sl = skin ? labOf([skin[0], skin[1], skin[2]]) : null;
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4]!, g = data[i * 4 + 1]!, b = data[i * 4 + 2]!;
    if (Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]) < tol) { out[i] = HEAD_BG; continue; }
    if (sl) { const l = labOf([r, g, b]); out[i] = Math.hypot(l[0] - sl[0], l[1] - sl[1], l[2] - sl[2]) < skinDE && (skinAB === undefined || (Math.abs(l[1] - sl[1]) < skinAB && Math.abs(l[2] - sl[2]) < skinAB)) ? HEAD_SKIN : HEAD_DARK; } else out[i] = Math.max(r, g, b) < darkMax ? HEAD_DARK : HEAD_SKIN;
  }
  return out;
}

/** Min (érosion) ou max (dilatation) glissant d'un masque binaire, élément structurant carré de demi-côté `r` (séparable, O(n·r)). */
function slide(m: Uint8Array, w: number, h: number, r: number, wantMax: boolean): Uint8Array {
  const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = wantMax ? 0 : 1; for (let k = -r; k <= r; k++) { const xx = x + k, q = xx < 0 || xx >= w ? (wantMax ? 0 : 0) : m[y * w + xx]!; if (wantMax ? q > v : q < v) v = q; } tmp[y * w + x] = v; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = wantMax ? 0 : 1; for (let k = -r; k <= r; k++) { const yy = y + k, q = yy < 0 || yy >= h ? 0 : tmp[yy * w + x]!; if (wantMax ? q > v : q < v) v = q; } out[y * w + x] = v; }
  return out;
}
export const erode = (m: Uint8Array, w: number, h: number, r: number): Uint8Array => slide(m, w, h, r, false);
export const dilate = (m: Uint8Array, w: number, h: number, r: number): Uint8Array => slide(m, w, h, r, true);
/** Ouverture : retire les structures plus fines que 2r + 1 pixels (contours, traits), garde les masses (cheveux, queue). */
export const open = (m: Uint8Array, w: number, h: number, r: number): Uint8Array => dilate(erode(m, w, h, r), w, h, r);

/** En dessous de cette part de pixels du crâne en masse sombre épaisse, la tête est considérée sans cheveux (hôte 42 : 0,3 % ; hôtes à cheveux : de l'ordre de 40 à 60 %). */
export const BALD_CORE_FRACTION = 0.02;
export interface NapeMaskOptions {
  /** Rangée (pixels) de la ligne de découpage nucale. */
  readonly clipRow: number;
  /** Colonne du centre de la tête et demi-largeur (pixels) de la colonne du cou du corps à `clipRow` : au-delà, la peau sous les cheveux n'appartient pas au cou. */
  readonly cx: number; readonly neckHalf: number;
  /** Demi-épaisseur de l'ouverture qui sépare les masses sombres (cheveux) des traits sombres (contours) ; défaut 3. */
  readonly coreR?: number;
  /** Les contours sombres à moins de `haloR` pixels d'une masse de cheveux sont gardés (contour des cheveux) ; défaut 4. */
  readonly haloR?: number;
  /** Pixels dont le retrait de la peau latérale commence AU-DESSUS de la base des cheveux au bord du cou (les triangles de mâchoire naissent sous les angles des cheveux, plus haut qu'au bord du cou) ; les oreilles sont plus haut encore (mesuré : bas de l'oreille ≈ 0,10 h au-dessus de la base centrale des cheveux, hôte 3, `adultMale`). Défaut 0. */
  readonly lateralMargin?: number;
}
export interface NapeMask { readonly keep: Uint8Array; readonly yBand: number; readonly hairBottomAtNeckEdge: number; /** Tête sans masse de cheveux (crâne nu) : repère de l'oreille et raccord lissé crâne / cou. */ readonly bald: boolean; /** Bald seulement : polylignes (pixels) du raccord, une par côté, pour y tracer le contour manquant. */ readonly edges: readonly (readonly [number, number][])[] }
/**
 * Masque « nuque » (vues de dos). Au-dessus de `yBand` : tout est gardé. À partir de `yBand` :
 *  - cheveux (ouverture des pixels sombres, plus leur halo de contour) : gardés, y compris sous `clipRow` (la queue de cheveux n'est plus tronquée) ;
 *  - peau et traits sombres latéraux au cou (|x − cx| > neckHalf) : retirés (les deux triangles de mâchoire et leur contour) ;
 *  - peau dans la colonne du cou, au-dessus de `clipRow` : gardée (la nuque jusqu'au haut du cou du corps) ; en dessous : retirée (c'est le cou du corps qui se voit).
 * `yBand` = rangée de la base des cheveux au bord de la colonne du cou, moins 4 pixels, moins `lateralMargin`.
 */
export function napeMask(cls: Uint8Array, w: number, h: number, o: NapeMaskOptions): NapeMask {
  const dark = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) dark[i] = cls[i] === HEAD_DARK ? 1 : 0;
  const core = open(dark, w, h, o.coreR ?? 3), hair = dilate(core, w, h, o.haloR ?? 4);
  const edgeX = [Math.round(o.cx - o.neckHalf), Math.round(o.cx + o.neckHalf)];
  let hb = 0; // base des cheveux (rangée la plus basse de masse sombre) aux bords de la colonne du cou, hors queue de cheveux : on prend la plus haute des deux bases
  const bases = edgeX.map((x) => { let b = -1; for (let y = 0; y < o.clipRow + 4 && y < h; y++) if (core[y * w + x]) b = y; return b; });
  hb = Math.max(0, Math.min(...bases.filter((b) => b >= 0), o.clipRow));
  let nonBg = 0, coreN = 0; for (let i = 0; i < w * h; i++) { if (cls[i] !== HEAD_BG) nonBg++; if (core[i]) coreN++; }
  if (coreN < BALD_CORE_FRACTION * nonBg) return baldNapeMask(cls, w, h, o);
  const yBand = Math.max(0, hb - 4 - Math.round(o.lateralMargin ?? 0)), keep = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = cls[i]!;
    if (c === HEAD_BG) continue;
    if (y < yBand) { keep[i] = 1; continue; }
    if (hair[i]) { keep[i] = 1; continue; }
    const inNeck = Math.abs(x - o.cx) <= o.neckHalf;
    keep[i] = inNeck && y < o.clipRow ? 1 : 0;
  }
  return { keep, yBand, hairBottomAtNeckEdge: hb, bald: false, edges: [] };
}

/**
 * Rectangles (pixels) d'un masque binaire à partir de la rangée `y0` : suites horizontales par rangée, fusionnées verticalement quand deux rangées consécutives ont la même suite.
 * Retourne des `[x, y, largeur, hauteur]`.
 */
export function maskRects(m: Uint8Array, w: number, h: number, y0: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [], open: Map<string, [number, number, number, number]> = new Map();
  for (let y = y0; y <= h; y++) {
    const runs: string[] = [], seen = new Set<string>();
    if (y < h) for (let x = 0; x < w; x++) if (m[y * w + x]) { let e = x; while (e + 1 < w && m[y * w + e + 1]) e++; runs.push(`${x}:${e - x + 1}`); x = e; }
    for (const r of runs) { seen.add(r); const cur = open.get(r); if (cur) cur[3]++; else { const [xs, ws] = r.split(':').map(Number) as [number, number]; open.set(r, [xs, y, ws, 1]); } }
    for (const [k, v] of [...open]) if (!seen.has(k)) { out.push(v); open.delete(k); }
  }
  return out;
}
/** `clipPath` SVG (contenu) : bande au-dessus de `yBand` (rectangle) + rectangles du masque en dessous. Coordonnées pixel → scène : `x = vbX + px / kx`, `y = vbY + py / kx`. */
export function clipPathMarkup(m: { readonly keep: Uint8Array; readonly yBand: number }, w: number, h: number, vb: { x: number; y: number }, kx: number): string {
  const f = (v: number): string => (+v.toFixed(3)).toString(), eps = 0.5 / kx;
  const top = `<rect x="${f(vb.x - 600)}" y="${f(vb.y - 600)}" width="${f(w / kx + 1200)}" height="${f(m.yBand / kx + 600)}"/>`;
  const rs = maskRects(m.keep, w, h, m.yBand).map(([x, y, rw, rh]) => `<rect x="${f(vb.x + x / kx - 0.0)}" y="${f(vb.y + y / kx)}" width="${f(rw / kx + eps * 0.1)}" height="${f(rh / kx + eps * 0.1)}"/>`).join('');
  return top + rs;
}

export interface SpurMask { readonly keep: Uint8Array; readonly yBand: number; readonly removed: number }
/**
 * Pointes parasites du contour (défaut 3 de `BODY-JUNCTIONS-19-REMAINING` : « trait noir sous l'oreille à 90° »). Mesure : la pointe a la couleur du CONTOUR de la peau (46, 26, 21), pas celle des cheveux (25, 15, 8) ; c'est une pointe
 * triangulaire du tracé de silhouette de la tête 3D, large de ≈ 8 px et longue de ≈ 20 px à 900 px de large, qui pend sous la mâchoire (présente avec et sans découpe). Règle : dans une colonne qui contient de la peau, un pixel sombre situé à plus de
 * `tol` pixels SOUS la peau la plus basse de la colonne, et qui ne fait pas partie d'une masse de cheveux (ouverture de rayon `coreR` plus halo `haloR`), est retiré.
 * Retourne `null` si rien n'est à retirer. `yBand` : première rangée touchée moins 2 (le masque ne couvre que la bande en dessous).
 */
export function spurMask(cls: Uint8Array, w: number, h: number, o: { tol: number; coreR?: number; haloR?: number }): SpurMask | null {
  const dark = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) dark[i] = cls[i] === HEAD_DARK ? 1 : 0;
  const hair = dilate(open(dark, w, h, o.coreR ?? 5), w, h, o.haloR ?? 2), keep = new Uint8Array(w * h);
  let removed = 0, yMin = h;
  const low = new Int32Array(w).fill(-1);
  for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (cls[y * w + x] === HEAD_SKIN) { low[x] = y; break; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = cls[i]!;
    if (c === HEAD_BG) continue;
    if (c === HEAD_DARK && low[x]! >= 0 && y > low[x]! + o.tol && !hair[i]) { removed++; if (y < yMin) yMin = y; continue; }
    keep[i] = 1;
  }
  return removed === 0 ? null : { keep, yBand: Math.max(0, yMin - 2), removed };
}

const smoothstep01 = (u: number): number => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
/**
 * Nuque d'une tête sans cheveux (crâne nu : sans masse de cheveux, la « base des cheveux » n'existe pas ; la première version laissait la coupe plate et un bloc central, hôte 42).
 * Repère : le bas du contour de l'oreille (pixel sombre le plus bas, latéral au cou, au-dessus de la ligne de coupe). À partir de cette rangée, la peau latérale au cou est coupée par une courbe en S (smoothstep) qui descend de
 * la rangée de l'oreille, à `neckHalf + span` du centre, jusqu'à la ligne de coupe, au bord du cou : le crâne se resserre en cou au lieu de finir en marche. `span` = `taperSpan` (défaut `neckHalf`).
 */
export function baldNapeMask(cls: Uint8Array, w: number, h: number, o: NapeMaskOptions & { readonly taperSpan?: number }): NapeMask {
  let earRow = -1;
  // Pixels sombres INTÉRIEURS (aucun fond à 6 px dans les 4 directions) : le contour de silhouette, sombre lui aussi, descendrait jusqu'à la ligne de coupe et fausserait le repère (hôte 13 à 150°).
  const inner = (x: number, y: number): boolean => [[-6, 0], [6, 0], [0, -6], [0, 6]].every(([dx, dy]) => { const xx = x + dx!, yy = y + dy!; return xx >= 0 && yy >= 0 && xx < w && yy < h && cls[yy * w + xx] !== HEAD_BG; });
  for (let y = 0; y < Math.min(h, o.clipRow); y++) for (let x = 0; x < w; x++) if (cls[y * w + x] === HEAD_DARK && Math.abs(x - o.cx) > o.neckHalf && inner(x, y)) earRow = Math.max(earRow, y);
  const yBand = Math.max(0, Math.min(earRow >= 0 ? earRow + 2 : Math.round(o.clipRow - 0.8 * o.neckHalf), o.clipRow - 4)), span = o.taperSpan ?? o.neckHalf, keep = new Uint8Array(w * h);
  const yLim = (x: number): number => { const d = Math.abs(x - o.cx) - o.neckHalf; return d <= 0 ? o.clipRow : yBand + (o.clipRow - yBand) * (1 - smoothstep01(d / span)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (cls[i] === HEAD_BG) continue; keep[i] = y < yBand || (cls[i] === HEAD_SKIN && y < yLim(x)) ? 1 : 0; }
  // Trait de raccord : seulement là où il y a de la peau juste au-dessus de la courbe (sinon il déborderait hors de la silhouette du crâne), une polyligne par suite continue.
  const edges: [number, number][][] = [];
  for (const sgn of [-1, 1]) {
    let cur: [number, number][] = [];
    for (let d = 0; d <= span; d += 1) {
      const x = Math.round(o.cx + sgn * (o.neckHalf + d)), yl = yLim(x);
      if (x >= 0 && x < w && cls[Math.max(0, Math.round(yl) - 2) * w + x] === HEAD_SKIN) cur.push([x, yl]); else { if (cur.length > 1) edges.push(cur); cur = []; }
    }
    if (cur.length > 1) edges.push(cur);
  }
  return { keep, yBand, hairBottomAtNeckEdge: yBand, bald: true, edges };
}

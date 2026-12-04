import { ribbonLength, ribbonOutline, type Ribbon, type RibbonPoint } from '../ribbon';

/**
 * MESURES 2D d'un trait (ruban), dans le repère de tête de la référence (u, v ; unité = hauteur de tête). Tout ce module est `observed` au sens de `state.ts` : fonctions déterministes des points visibles, sans hypothèse
 * sur le volume. Rien n'est recalculé de ce que `ribbon.ts` sait déjà (contour, longueur) : on l'appelle. Seules les grandeurs que le protocole exige et que rien ne calculait sont ajoutées : profil de largeur classé,
 * courbure signée, inflexions, ondulation, rugosité du contour, gris racine / milieu / pointe, et le SENS racine → pointe (déduit, voir `rootEvidence`).
 */
export type Pt = readonly [number, number];
const mean = (a: readonly number[]): number => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Seuils, tous MESURÉS sur les 14 profils du dépôt (docs/HAIR-EXTRACTION-VERDICTS.md) ou posés avec leur raison. */
export const TH = {
  /** Dissymétrie de largeur (largeur des 30 % de début / de fin) à partir de laquelle un trait est « effilé d'un côté » : 47 % des traits (mesure passe 19). */
  taperRatio: 1.4,
  /** Écart de gris (0-255) entre les deux bouts au-delà duquel le gradient compte : sous 8 le bruit de mesure l'emporte. */
  grayDelta: 8,
  /** Tolérance de position d'un bout de trait partagé avec un autre : p25 des écarts mesurés = 0,002–0,003 H, mais jamais sous 0,008 H (1 px à l'échelle des cellules). */
  endpoint: 0.008,
  /** Courbure (1/H) au-delà de laquelle un point est « courbe » pour le classement des textures. */
  curved: 6,
} as const;

export const points = (r: Ribbon): Pt[] => r.p.map((q) => [q[0], q[1]] as const);
export const widths = (r: Ribbon): number[] => r.p.map((q) => q[2]);
export function arclen(pts: readonly Pt[]): number[] { const s = [0]; for (let i = 1; i < pts.length; i++) s.push((s[i - 1] as number) + dist(pts[i - 1] as Pt, pts[i] as Pt)); return s; }

/** Courbure signée (1/H) aux points intérieurs (cercle par trois points consécutifs : signe = sens du virage dans le repère (u, v) avec v vers le bas). Les deux bouts reprennent la valeur voisine. */
export function curvature(pts: readonly Pt[]): number[] {
  const n = pts.length; const k = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = pts[i - 1] as Pt; const b = pts[i] as Pt; const c = pts[i + 1] as Pt; const ab = dist(a, b); const bc = dist(b, c); const ca = dist(c, a);
    const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    k[i] = ab * bc * ca > 1e-12 ? (2 * cr) / (ab * bc * ca) : 0;
  }
  if (n > 2) { k[0] = k[1] as number; k[n - 1] = k[n - 2] as number; }
  return k;
}
/** Inflexions = changements de signe de la courbure, en ignorant le bruit (|k| < 1 1/H est une quasi-droite). */
export function inflections(k: readonly number[]): number { let n = 0; let last = 0; for (const v of k) { if (Math.abs(v) < 1) continue; const s = Math.sign(v); if (last !== 0 && s !== last) n++; last = s; } return n; }

export interface TaperShape { readonly ratio: number; readonly peakAt: number; readonly shape: 'tapered' | 'flared' | 'pinched' | 'uniform'; readonly thinEnd: 0 | 1 | null }
/**
 * Profil de largeur classé. `ratio` = largeur moyenne des 30 % de début / des 30 % de fin ; `peakAt` = position (0-1, par abscisse curviligne) de la largeur maximale ;
 * `thinEnd` = le bout le plus fin quand la dissymétrie atteint `TH.taperRatio` (null sinon). `pinched` = largeur centrale nettement sous les deux bouts (étranglement).
 */
export function taperShape(w: readonly number[], s: readonly number[]): TaperShape {
  const n = w.length; const k = Math.max(1, Math.floor(n * 0.3)); const w0 = mean(w.slice(0, k)); const w1 = mean(w.slice(-k)); const ratio = w0 / Math.max(1e-9, w1);
  let imax = 0; for (let i = 1; i < n; i++) if ((w[i] as number) > (w[imax] as number)) imax = i;
  const total = s[n - 1] || 1; const peakAt = (s[imax] as number) / total; const mid = mean(w.slice(Math.floor(n * 0.4), Math.ceil(n * 0.6) + 1)); const ends = Math.min(w0, w1);
  const a = Math.max(ratio, 1 / ratio);
  const shape: TaperShape['shape'] = mid < 0.7 * ends ? 'pinched' : a >= TH.taperRatio ? (peakAt < 0.15 || peakAt > 0.85 ? 'flared' : 'tapered') : 'uniform';
  // « flared » = la largeur maximale est AU bout, l'autre bout est fin (balai, pointe de tresse) ; « tapered » = renflement intérieur puis effilé.
  return { ratio, peakAt, shape, thinEnd: a >= TH.taperRatio ? (ratio < 1 ? 0 : 1) : null };
}

/** Rugosité apparente du contour : écart quadratique moyen entre le bord réel (gauche + droit) et une version lissée (moyenne mobile sur 5 points), en fraction de la largeur médiane. 0 = bord lisse. */
export function roughness(r: Ribbon, f: { ox: number; oy: number; unit: number }): number {
  const o = ribbonOutline(r, f, 1, 0.5); const n = r.p.length; if (n < 5 || o.length < 2 * n) return 0;
  const side = (pts: { x: number; y: number }[]): number => { let acc = 0; let c = 0; for (let i = 2; i < pts.length - 2; i++) { const mx = mean([-2, -1, 0, 1, 2].map((d) => (pts[i + d] as { x: number }).x)); const my = mean([-2, -1, 0, 1, 2].map((d) => (pts[i + d] as { y: number }).y)); acc += Math.hypot((pts[i] as { x: number }).x - mx, (pts[i] as { y: number }).y - my); c++; } return c ? acc / c : 0; };
  const left = o.slice(0, n); const right = o.slice(n + 1, 2 * n + 1).reverse(); const wMed = [...r.p.map((q) => q[2] * f.unit)].sort((a, b) => a - b)[n >> 1] || 1;
  return (side(left) + side(right)) / 2 / wMed;
}

/** Contours gauche et droit (repère de tête) : normale à la ligne médiane × demi-largeur LOCALE. Mêmes formules que `ribbonOutline` (sans les capuchons). */
export function sideCurves(r: Ribbon): { left: Pt[]; right: Pt[] } {
  const n = r.p.length; const L: Pt[] = []; const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = r.p[Math.max(0, i - 1)] as RibbonPoint; const b = r.p[Math.min(n - 1, i + 1)] as RibbonPoint; let tx = b[0] - a[0]; let ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    const p = r.p[i] as RibbonPoint; const h = p[2] / 2; L.push([p[0] - ty * h, p[1] + tx * h]); R.push([p[0] + ty * h, p[1] - tx * h]);
  }
  return { left: L, right: R };
}

/** Texture apparente (PROJETÉE) d'un trait : inflexions par unité de longueur et courbure moyenne. Deux classes seulement sont séparables sur une projection (lisse / ondulé / bouclé / crépu = seuils sur la densité d'inflexions et la courbure). */
export type Texture = 'smooth' | 'wavy' | 'curly' | 'coily';
export function textureOf(k: readonly number[], length: number): { texture: Texture; inflPerH: number; meanAbsK: number } {
  const inf = inflections(k); const inflPerH = length > 1e-6 ? inf / length : 0; const meanAbsK = mean(k.map(Math.abs));
  const texture: Texture = meanAbsK > 2.5 * TH.curved || inflPerH > 24 ? 'coily' : meanAbsK > 1.4 * TH.curved ? 'curly' : inflPerH > 6 || meanAbsK > 0.6 * TH.curved ? 'wavy' : 'smooth';
  return { texture, inflPerH, meanAbsK };
}

export interface RootEvidence { readonly rootEnd: 0 | 1 | null; readonly confidence: number; readonly basis: string; readonly taper: TaperShape; readonly grayDelta: number | null }
/**
 * SENS RACINE → POINTE d'un trait. Constat (mesuré, docs/HAIR-EXTRACTION-VERDICTS.md) : l'ordre des points d'un ruban n'est PAS un ordre racine → pointe (gris croissant 42 / décroissant 33 sur ref-02, 160 / 155 sur ref-h14) ;
 * il faut donc le déduire. Deux indices indépendants : (1) l'EFFILEMENT — le bout le plus fin est la pointe (`TH.taperRatio`) ; (2) le GRADIENT DE GRIS — le bout le plus clair est la pointe (convention du trait : racines sombres).
 * Mesure : l'extrémité effilée est aussi la plus claire dans 85 % des 1 314 traits dotés de gris, 97 % des 782 à effilement net. L'ACCORD de deux indices n'est PAS une vérité terrain (il n'y en a pas) : la confiance reflète la cohérence.
 * Désaccord, ou aucun indice net : `rootEnd` = null (inconnu).
 */
export function rootEvidence(r: Ribbon): RootEvidence {
  const pts = points(r); const taper = taperShape(widths(r), arclen(pts)); const n = r.p.length; const k = Math.max(1, Math.floor(n * 0.3));
  const dg = r.g && r.g.length === n ? mean(r.g.slice(-k)) - mean(r.g.slice(0, k)) : null;
  const tipByTaper: 0 | 1 | null = taper.thinEnd; const tipByGray: 0 | 1 | null = dg !== null && Math.abs(dg) > TH.grayDelta ? (dg > 0 ? 1 : 0) : null;   // gris croissant vers la fin ⇒ pointe = fin
  const other = (t: 0 | 1): 0 | 1 => (t === 0 ? 1 : 0);
  if (tipByTaper !== null && tipByGray !== null) return tipByTaper === tipByGray ? { rootEnd: other(tipByTaper), confidence: 0.9, basis: 'effilement et gradient de gris concordent (97 % d\'accord sur 782 traits à effilement net)', taper, grayDelta: dg } : { rootEnd: null, confidence: 0, basis: 'effilement et gradient de gris se contredisent', taper, grayDelta: dg };
  if (tipByTaper !== null) return { rootEnd: other(tipByTaper), confidence: 0.65, basis: 'effilement seul (pas de gris mesuré ou gradient < seuil)', taper, grayDelta: dg };
  if (tipByGray !== null) return { rootEnd: other(tipByGray), confidence: 0.55, basis: 'gradient de gris seul (largeur symétrique ; 85 % d\'accord avec l\'effilement toutes dissymétries confondues)', taper, grayDelta: dg };
  return { rootEnd: null, confidence: 0, basis: 'largeur symétrique et gris plat : aucun indice de sens', taper, grayDelta: dg };
}

export const lengthOf = ribbonLength;
export const meanOf = mean;
export const distOf = dist;

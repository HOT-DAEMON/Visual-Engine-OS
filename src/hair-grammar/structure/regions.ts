import { FACE01 } from '../ribbon-verify';
import type { FaceLandmarks } from '../ribbon';
import { H0, LIFT, silhouetteAt } from './volume';
import type { Pt, RegionKind, StrandKind } from './types';

/**
 * NIVEAUX 2 et 3 : RÉGIONS anatomiques et GROUPES de flux. Aucun de ces découpages n'est dans l'image : ce sont des CONVENTIONS DE LECTURE posées sur le repère de tête (état `deduced`, hypothèses dites dans `build.ts`).
 * La région d'une mèche est une fonction de son centre de gravité dans le repère de la tête déduite (pas de seuil en pixels) ; le groupe est un faisceau de mèches de même sens d'écoulement dans une région.
 */
export interface Geometry {
  readonly lm: FaceLandmarks;
  /** Signe de l'image côté contour lointain (−1 : à gauche de l'œil proche). */
  readonly farSign: -1 | 1;
  readonly axisU: number; readonly yawDeg: number; readonly eyeShiftX: number; readonly hScale: number;
}
export const geometryOf = (lm: FaceLandmarks | undefined, contourU: number, yawDeg: number, axisU: number, eyeShiftX: number, hScale = 1): Geometry => ({ lm: lm ?? FACE01, farSign: contourU < 0 ? -1 : 1, axisU, yawDeg, eyeShiftX, hScale });

/** Hauteur normalisée : 0 au sommet du crâne, 1 au menton (sur les repères MESURÉS de la cellule). */
export const tOf = (g: Geometry, v: number): number => (v - g.lm.crownV) / Math.max(1e-6, g.lm.chinV - g.lm.crownV);
export const T = { crown: 0.22, fringe: 0.5, ear: 0.62, chin: 1 } as const;
/** Marge (H) au-delà de la silhouette du crâne : le décollement MAXIMAL d'un cheveu posé (`LIFT[1]`). Au-delà, la masse ne repose plus sur le crâne : « halo » (volume de la coiffure). */
export const HALO_MARGIN = LIFT[1];

/** Silhouette du crâne dans le repère image de la référence au niveau v (origine : œil proche). */
export function skullEdges(g: Geometry, v: number): { l: number; r: number } | null {
  const top = -H0.ry + 1e-3 - H0.eyeY; const s = silhouetteAt(g.yawDeg, H0.eyeY + Math.max(v, top)); if (!s) return null;   // au-dessus du sommet : on juge sur la largeur du sommet (la hauteur est jugée à part)
  return { l: (s.l - g.eyeShiftX) * g.hScale, r: (s.r - g.eyeShiftX) * g.hScale };
}

export function regionKindOf(g: Geometry, c: Pt): RegionKind {
  const [u, v] = c; const t = tOf(g, v);
  if (t >= T.chin - 0.02) return 'fall';
  const e = skullEdges(g, v);
  if (!e || u < e.l - HALO_MARGIN || u > e.r + HALO_MARGIN || t < -HALO_MARGIN / (g.lm.chinV - g.lm.crownV)) return 'halo';
  if (t < T.crown) return 'crown';
  const nearSide = g.farSign === -1 ? u > 0.12 : u < -0.12;   // au-delà de l'œil proche, du côté de l'oreille
  if (t >= T.ear) return 'ear-nape';
  if (nearSide) return 'temple';
  return t < T.fringe ? 'fringe' : 'temple';
}
export function sideOf(g: Geometry, u: number): 'left' | 'right' | 'center' { const d = u - g.axisU; return Math.abs(d) < 0.05 ? 'center' : d < 0 ? 'left' : 'right'; }

/** Sens d'écoulement d'une mèche : corde d'un bout à l'autre, MODULO π (sans sens racine → pointe). Degrés dans ]−90, 90], 0 = horizontal, 90 = vertical. */
export function flowDeg(pts: readonly Pt[]): number {
  const a = pts[0] as Pt; const b = pts[pts.length - 1] as Pt; let d = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  while (d > 90) d -= 180; while (d <= -90) d += 180; return d;
}
/** Classe d'orientation (pas de 30°, circulaire) : deux mèches voisines de 29° ne se séparent pas par un effet de bord de classe — la classe 90° (vertical) englobe ]75, 90] et ]−90, −75]. */
export const FLOW_BIN = 30;
export function flowBin(deg: number): number { const s = ((deg % 180) + 180) % 180; return Math.round(s / FLOW_BIN) % (180 / FLOW_BIN); }
export const circMeanDeg = (angles: readonly number[], w: readonly number[]): number => { let c = 0; let s = 0; angles.forEach((a, i) => { const r = (2 * a * Math.PI) / 180; const k = w[i] ?? 1; c += k * Math.cos(r); s += k * Math.sin(r); }); return (Math.atan2(s, c) * 90) / Math.PI; };

/**
 * Rôle d'une mèche par rang RELATIF à la coiffure (convention de lecture, pas une mesure) : `contour` = région hors crâne (elle dessine la silhouette) ; `fringe` = région de frange ;
 * `main` = longueur ≥ 75e centile ET largeur médiane ≥ médiane de la coiffure ; `transition` = longueur < 40 % de la longueur médiane (raccord, mèche d'appoint) ; `secondary` sinon.
 */
export function strandKind(region: RegionKind, length: number, width: number, q: { lenMed: number; len75: number; widMed: number }): StrandKind {
  if (region === 'halo') return 'contour'; if (region === 'fringe') return 'fringe';
  if (length >= q.len75 && width >= q.widMed) return 'main'; if (length < 0.4 * q.lenMed) return 'transition'; return 'secondary';
}
export const quantile = (a: readonly number[], p: number): number => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))] as number; };

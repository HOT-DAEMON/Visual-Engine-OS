import type { Vec } from '../../geometry/eye/primitives';
import { axisAt, rightSamples, type Outline } from '../outline';
import type { FaceLandmarks } from '../landmarks';
import type { Poly } from '../poly';

/**
 * Polygones du menton et de la tête (géométrie pure) : la silhouette de la TÊTE entière (contour fermé), celle du MENTON (du sillon
 * mentolabial au bas, fermée par une corde) et la ligne de MÂCHOIRE (contour bas, du coin de mâchoire gauche au droit). Servent aux
 * ombres de contact (la mâchoire projette sur le cou), aux lumières de contour du menton et à la vérification.
 */
/** Point droit et son miroir, portés sur la ligne médiane (menton dévié) ; identiques au miroir pur sans déviation. */
const rightOf = (o: Outline) => (q: Vec): Vec => (o.shift ? { x: q.x + axisAt(o, q.y), y: q.y } : q);
const leftOf = (o: Outline) => (q: Vec): Vec => ({ x: o.shift ? axisAt(o, q.y) - q.x : -q.x, y: q.y });
const mirrored = (o: Outline, r: readonly Vec[]): Vec[] => [...r.map(rightOf(o)), ...[...r].reverse().map(leftOf(o))];

export function headPoly(lm: FaceLandmarks): Poly {
  return mirrored(lm.outline, rightSamples(lm.outline, 24));
}

/** Menton : points du contour dont l'ordonnée est sous le sillon mentolabial, refermés par la corde du sillon. */
export function chinPoly(lm: FaceLandmarks): Poly {
  const r = rightSamples(lm.outline, 24).filter((q) => q.y >= lm.chin.sulcusY);
  if (r.length === 0) return [];
  const top = r[0] as Vec;
  return mirrored(lm.outline, [{ x: top.x, y: lm.chin.sulcusY }, ...r]);
}

/** Ligne de mâchoire : du bas de l'oreille gauche au coin de mâchoire, au menton, puis symétriquement (polyligne). */
export function jawline(lm: FaceLandmarks): Vec[] {
  const r = rightSamples(lm.outline, 24).filter((q) => q.y >= lm.jaw.gonion.y - 0.05 * lm.H);
  return [...[...r].reverse().map(leftOf(lm.outline)), ...r.map(rightOf(lm.outline))];
}

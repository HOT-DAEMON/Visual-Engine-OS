import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import { halfWidthAt } from '../../outline';
import type { MouthExt } from './types';

/** MASSÉTER : saillie à l'angle de la mâchoire, juste en dedans du contour, à hauteur de bouche ; le serrage des dents la renforce. */
export function masseterGeometry(p: FaceParams, lm: FaceLandmarks): MouthExt['masseter'] {
  const amount = p.mouth.muscles.masseter;
  if (amount <= 0) return null;
  const y = lm.mouthY + 0.012 * lm.H, half = halfWidthAt(lm.outline, y);
  const bulbs = [-1, 1].map((s) => ({ c: { x: s * half * 0.71, y }, rx: half * 0.12, ry: 0.075 * lm.H, rotDeg: -s * 16 }));
  return { bulbs, strength: amount * (0.7 + 0.6 * p.deform.articulation.clench) };
}

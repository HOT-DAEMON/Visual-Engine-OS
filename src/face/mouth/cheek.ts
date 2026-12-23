import { mulberry32 } from '../../core/prng';
import type { Vec } from '../../geometry/eye/primitives';
import type { FaceParams } from '../../schema';
import type { FaceLandmarks } from '../landmarks';
import { halfWidthAt } from '../outline';
import type { MouthGeo } from './types';

export interface CheekEllipse { readonly c: Vec; readonly rx: number; readonly ry: number; readonly rot: number }
export interface CheekGeo {
  /** Montée relative des commissures (0 = aucune, 1 = grand sourire) : lue sur la GÉOMÉTRIE, pas sur un paramètre d'expression. */
  readonly lift: { readonly left: number; readonly right: number };
  readonly apples: readonly (CheekEllipse & { readonly side: -1 | 1; readonly weight: number })[];
  readonly dimples: readonly (readonly Vec[])[];
  readonly chin: readonly CheekEllipse[];
}

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Géométrie des joues et du menton, dérivée de la bouche finale : toutes les expressions de la grammaire les pilotent sans câblage supplémentaire. */
export function cheekGeo(p: FaceParams, lm: FaceLandmarks, m: MouthGeo): CheekGeo | null {
  const C = p.mouth.cheek;
  if (C.mode !== 'on') return null;
  const { W, H } = lm;
  const lo = m.closure[(m.closure.length - 1) / 2] as Vec;
  const liftOf = (k: Vec): number => clamp((lo.y - k.y) / (0.028 * H), 0, 1);
  const lift = { left: liftOf(m.corners.left), right: liftOf(m.corners.right) };
  const apples = ([-1, 1] as const).flatMap((side) => {
    const l = side < 0 ? lift.left : lift.right, weight = C.apple * l;
    if (weight <= 0.01) return [];
    const y = lm.eyeY + 0.55 * (m.corners.left.y - lm.eyeY) - 0.012 * H * l;
    const rx = 0.11 * W, edge = halfWidthAt(lm.outline, y);
    return [{ c: { x: side * Math.min(0.27 * W, edge - rx * 1.05), y }, rx, ry: 0.052 * H, rot: -18 * side, side, weight }];
  });
  const dimples = C.dimple > 0 ? ([-1, 1] as const).map((side) => {
    const k = side < 0 ? m.corners.left : m.corners.right, len = 0.014 * H * (0.6 + C.dimple), x = k.x + side * 0.038 * W;
    return Array.from({ length: 7 }, (_, i) => { const t = i / 6 - 0.5; return { x: x + side * 0.006 * W * (1 - 4 * t * t), y: k.y + t * len * 2 }; });
  }) : [];
  const chin: CheekEllipse[] = [];
  if (C.chin > 0) {
    const top = m.lowerLipBottomY + 0.022 * H, bottom = lm.chinY - 0.028 * H;
    if (bottom > top) {
      const r = mulberry32(C.seed), half = Math.min(lm.chin.half * 0.55, m.halfWidth * 0.55), depth = Math.min(bottom - top, 0.06 * H);
      // Faisceaux du mentonnier : deux rangées arquées, en quinconce (un semis au hasard se lit comme des cicatrices).
      for (const [row, count] of [[0.3, 5], [0.68, 4]] as const) for (let i = 0; i < count; i++) {
        const t = (2 * i) / (count - 1) - 1, x = t * half * (row < 0.5 ? 1 : 0.7) + (r() - 0.5) * 0.008 * W;
        chin.push({ c: { x, y: top + depth * (row + 0.14 * t * t) + (r() - 0.5) * 0.004 * H }, rx: (0.012 + 0.006 * r()) * W, ry: (0.0032 + 0.0012 * r()) * H, rot: 22 * t });
      }
    }
  }
  return { lift, apples, dimples, chin };
}

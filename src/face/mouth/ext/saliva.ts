import { mulberry32 } from '../../../core/prng';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import type { MouthGeo } from '../types';
import type { SalivaGeo, SalivaString } from './types';

/** Quantités propres à chaque état (mêmes états qu'en volumétrique) : film 0–1, gouttes, filaments, accumulation, écoulement. */
const STATE = {
  dry: { film: 0, drops: 0, strings: 0, pool: 0, flow: 0 }, light: { film: 0.45, drops: 0, strings: 0, pool: 0, flow: 0 }, wet: { film: 1, drops: 3, strings: 0, pool: 0, flow: 0 },
  pooling: { film: 1, drops: 5, strings: 0, pool: 1, flow: 0 }, strings: { film: 0.9, drops: 5, strings: 3, pool: 0.2, flow: 0 }, drops: { film: 0.9, drops: 14, strings: 0, pool: 0.2, flow: 0 },
  flowing: { film: 1, drops: 9, strings: 2, pool: 0.7, flow: 1 },
} as const;

/** Salive vectorielle : reflets du film, gouttes sur la lèvre inférieure, filaments entre les arcades, nappe au plancher, écoulement vers le menton. Déterministe (graine). */
export function salivaGeometry(p: FaceParams, lm: FaceLandmarks, base: MouthGeo): SalivaGeo | null {
  const S = p.mouth.saliva;
  if (S.state === 'none' || S.state === 'dry') return null;
  const Q = STATE[S.state], r = mulberry32(S.seed >>> 0), U = lm.W / 300, n = base.lowerLip.length / 2;
  const top = base.lowerLip.slice(0, n), bot = base.lowerLip.slice(n).reverse();
  /** Point de la lèvre inférieure : s ∈ [−1, 1] le long, t ∈ [0, 1] du bord interne au liseré. */
  const onLip = (s: number, t: number): Vec => { const i = Math.round(((s + 1) / 2) * (n - 1)), a = top[i]!, b = bot[i]!; return { x: a.x, y: a.y + (b.y - a.y) * t }; };
  const film = Array.from({ length: Math.round(1 + 4 * S.continuity * Q.film) }, () => ({ c: onLip((r() - 0.5) * 1.3, 0.28 + 0.3 * r()), rx: (1.6 + 3 * S.thickness) * U * (0.6 + 0.8 * r()), ry: (0.28 + 0.4 * S.thickness) * U, rotDeg: (r() - 0.5) * 12 }));
  const drops = Array.from({ length: S.droplets ?? Q.drops }, () => ({ c: onLip((r() - 0.5) * 1.6, 0.2 + 0.7 * r()), r: (0.45 + 0.85 * r() ** 2) * U }));
  const strings: SalivaString[] = [];
  const N = base.closure.length, up = base.cavity.slice(0, N), lo = base.cavity.slice(N).reverse();
  const count = base.cavity.length ? (S.strings ?? Q.strings) : 0;
  for (let k = 0; k < count; k++) {
    const i = Math.round((0.2 + 0.6 * ((k + 0.5 * r()) / Math.max(1, count))) * (N - 1)), a = up[i]!, b = { x: lo[i]!.x + (r() - 0.5) * 3 * U, y: lo[i]!.y }, gap = b.y - a.y;
    if (gap < 3 * U) continue;
    // Au-delà d'une longueur de rupture le fil CASSE : deux moignons terminés par une perle.
    const broken = gap > 0.13 * lm.H, mid = { x: (a.x + b.x) / 2 + (r() - 0.5) * 5 * U, y: a.y + gap * 0.66 };
    strings.push({ a, b, mid, broken, width: (0.35 + 0.6 * S.thickness) * U });
  }
  const pool = base.cavity.length && Q.pool > 0 ? lo.filter((q) => Math.abs(q.x) < base.halfWidth * 0.5).map((q) => ({ x: q.x, y: q.y - 0.2 })) : [];
  const poolTop = pool.map((q) => ({ x: q.x, y: q.y - Q.pool * base.gapPx * 0.09 * Math.max(0, 1 - (q.x / (base.halfWidth * 0.5)) ** 2) }));
  let drip: SalivaGeo['drip'] = null;
  if (Q.flow > 0) {
    const from = onLip(0.34, 0.45), end = { x: from.x + 1.5 * U, y: Math.min(lm.chinY - 2 * U, onLip(0.34, 1).y + 0.55 * (lm.chinY - onLip(0.34, 1).y)) };
    drip = { from, end, width: (0.8 + 1.2 * S.thickness) * U, bead: (1.5 + 1.2 * S.thickness) * U };
  }
  return { film, drops, strings, pool: pool.length > 2 ? [...poolTop, ...[...pool].reverse()] : null, drip, opacity: Q.film };
}

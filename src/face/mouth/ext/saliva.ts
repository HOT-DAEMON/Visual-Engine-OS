import { mulberry32 } from '../../../core/prng';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import type { MouthGeo } from '../types';
import type { Bulb, SalivaGeo, SalivaString } from './types';

/** Quantités propres à chaque état (mêmes états qu'en volumétrique) : film 0–1, gouttes, filaments, accumulation, écoulement. */
const STATE = {
  dry: { film: 0, drops: 0, strings: 0, pool: 0, flow: 0 }, light: { film: 0.45, drops: 0, strings: 0, pool: 0, flow: 0 }, wet: { film: 1, drops: 3, strings: 0, pool: 0, flow: 0 },
  pooling: { film: 1, drops: 5, strings: 0, pool: 1, flow: 0 }, strings: { film: 0.9, drops: 5, strings: 3, pool: 0.2, flow: 0 }, drops: { film: 0.9, drops: 14, strings: 0, pool: 0.2, flow: 0 },
  flowing: { film: 1, drops: 9, strings: 2, pool: 0.7, flow: 1 },
} as const;

/** Salive vectorielle : reflets par zone, gouttes (tirées ou placées), filaments ancrés au choix, nappe au plancher, écoulement vers le menton. Déterministe (graine). */
export function salivaGeometry(p: FaceParams, lm: FaceLandmarks, base: MouthGeo, tongueTip: Vec | null = null): SalivaGeo | null {
  const S = p.mouth.saliva;
  if (S.state === 'none' || S.state === 'dry') return null;
  const Q = STATE[S.state], r = mulberry32(S.seed >>> 0), U = lm.W / 300, mm = (2 * base.halfWidth) / 50, n = base.lowerLip.length / 2;
  const top = base.lowerLip.slice(0, n), bot = base.lowerLip.slice(n).reverse(), chin = lm.chinY - 2 * U;
  /** Point de la lèvre inférieure : s ∈ [−1, 1] le long, t du bord interne (0) au liseré (1) ; au-delà de 1, la goutte descend sur le menton. */
  const onLip = (s: number, t: number): Vec => { const i = Math.round(((s + 1) / 2) * (n - 1)), a = top[i]!, b = bot[i]!, y = a.y + (b.y - a.y) * Math.min(1, t) + Math.max(0, t - 1) * 0.3 * (chin - b.y); return { x: a.x, y: Math.min(chin, y) }; };
  const film = Array.from({ length: Math.round((1 + 4 * S.continuity * Q.film) * S.local.lips) }, () => ({ c: onLip((r() - 0.5) * 1.3, 0.28 + 0.3 * r()), rx: (1.6 + 3 * S.thickness) * U * (0.6 + 0.8 * r()) * (0.5 + S.glint.size), ry: (0.28 + 0.4 * S.thickness) * U * (0.5 + S.glint.size), rotDeg: (r() - 0.5) * 12 }));
  const size = (S.dropletSize / 0.9) * U;
  const drops = [
    ...Array.from({ length: S.droplets ?? Q.drops }, () => ({ c: onLip((r() - 0.5) * 1.6, 0.2 + 0.7 * r()), r: (0.45 + 0.85 * r() ** 2) * size })),
    ...S.dropletsAt.map((d) => ({ c: onLip(d.s, d.t), r: 0.9 * d.size * U })),
  ];
  const N = base.closure.length, up = base.cavity.slice(0, N), lo = base.cavity.slice(N).reverse(), open = base.cavity.length > 0;
  const strings: SalivaString[] = [];
  const count = open ? (S.strings ?? Q.strings) : 0;
  for (let k = 0; k < count; k++) {
    const i = Math.round((0.2 + 0.6 * ((k + 0.5 * r()) / Math.max(1, count))) * (N - 1)), jitter = (r() - 0.5) * 3 * U;
    // Ancrage : d'une lèvre à l'autre, des dents (un peu en retrait), du haut vers la langue, ou du voile vers la langue.
    const inset = S.stringAnchor === 'teeth' ? 0.14 : 0, span = lo[i]!.y - up[i]!.y;
    const toTongue = (S.stringAnchor === 'tongue' || S.stringAnchor === 'palate') && tongueTip !== null;
    const a = { x: up[i]!.x * (S.stringAnchor === 'palate' ? 0.45 : 1), y: up[i]!.y + inset * span };
    const b = toTongue ? { x: tongueTip.x + (a.x - tongueTip.x) * 0.35 + jitter, y: tongueTip.y + 1.5 * U } : { x: lo[i]!.x + jitter, y: lo[i]!.y - inset * span };
    const gap = b.y - a.y;
    if (gap < 3 * U) continue;
    // Au-delà de la longueur de rupture le fil CASSE : deux moignons terminés par une perle.
    const broken = gap > S.breakLength * mm, mid = { x: (a.x + b.x) / 2 + (r() - 0.5) * 5 * U, y: a.y + gap * 0.66 };
    strings.push({ a, b, mid, broken, width: (S.stringRadius / 0.45) * (0.35 + 0.6 * S.thickness) * U });
  }
  const amount = S.pool ?? Q.pool;
  const pool = open && amount > 0 ? lo.filter((q) => Math.abs(q.x) < base.halfWidth * 0.5).map((q) => ({ x: q.x, y: q.y - 0.2 })) : [];
  const poolTop = pool.map((q) => ({ x: q.x, y: q.y - amount * base.gapPx * 0.09 * Math.max(0, 1 - (q.x / (base.halfWidth * 0.5)) ** 2) }));
  // Reflets des autres zones : sur les arcades (dents, collet), au milieu de la langue et au fond.
  const glints: Bulb[] = [];
  const spot = (at: Vec, k: number): void => { if (k > 0) glints.push({ c: at, rx: (0.5 + 1.6 * S.glint.size) * k * U, ry: (0.3 + 0.7 * S.glint.size) * k * U, rotDeg: -18 }); };
  if (open && Q.film > 0.5) for (const s of [0.3, 0.44, 0.58, 0.7]) {
    const i = Math.round(s * (N - 1)), span = lo[i]!.y - up[i]!.y;
    spot({ x: up[i]!.x, y: up[i]!.y + 0.17 * span }, S.local.teeth);
    spot({ x: up[i]!.x + 2 * U, y: up[i]!.y + 0.05 * span }, 0.7 * S.local.gums);
  }
  if (open && Q.film > 0.5) {
    if (tongueTip) spot({ x: tongueTip.x - 2.5 * U, y: tongueTip.y + 4 * U }, 1.5 * S.local.tongue);
    const c = Math.floor(N / 2);
    spot({ x: up[c]!.x + 5 * U, y: up[c]!.y + 0.35 * (lo[c]!.y - up[c]!.y) }, S.local.cavity);
  }
  const flow = S.flow ?? Q.flow;
  let drip: SalivaGeo['drip'] = null;
  if (flow > 0) {
    const from = onLip(0.34, 0.45), edge = onLip(0.34, 1), end = { x: from.x + 1.5 * U, y: Math.min(chin, edge.y + 0.55 * flow * (lm.chinY - edge.y)) };
    drip = { from, end, width: (0.8 + 1.2 * S.thickness) * U, bead: (1.5 + 1.2 * S.thickness) * U };
  }
  return { film, drops, strings, pool: pool.length > 2 ? [...poolTop, ...[...pool].reverse()] : null, drip, glints, opacity: Q.film };
}

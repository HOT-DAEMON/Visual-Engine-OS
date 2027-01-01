import { prng } from '../vec';
import { clamp, type P2 } from '../puff/kit';
import { backMass } from './back';
import { finishOf, type FinishInput } from './finish';
import { sweepFrame } from './guides';
import { paintFlicks, paintSheets, type Piece } from './paint';
import type { SweepHairSpec } from './spec';

/**
 * GÉOMÉTRIE d'une graine : charpente (`guides.ts`), peinture des nappes (`paint.ts`), masse arrière (`back.ts`). Tout est construit pour un balayage vers +s puis MIROITÉ (`side`),
 * et l'ondulation des longueurs est une déformation commune à toutes les pièces (les plis et les reflets restent donc dans leur nappe).
 */
export type { Piece } from './paint';
export interface SweepShape { readonly ring: P2[]; readonly flicks: P2[][]; readonly under: Piece[]; readonly pieces: Piece[]; readonly backing: P2[]; readonly backShade: Piece[]; readonly tipPoints: P2[]; readonly backTips: P2[]; readonly shineDepths: number[]; readonly lockCount: number; readonly backSilhouette: P2[] }

export function sweepShape(S: SweepHairSpec, finish: FinishInput = {}): SweepShape {
  const fin = finishOf(finish);
  const g = prng(S.seed * 313 + 9);
  const F = sweepFrame(S, g); const under = paintFlicks(F, fin); const paint = paintSheets(S, F, g, fin); const back = backMass(S, prng(S.seed * 577 + 3), fin);   // tirage PROPRE : retoucher la peinture ne déplace pas la géométrie arrière
  // ONDULÉ : la même déformation, plus ample et qui commence plus haut : nappes, plis, reflets et mèches ondulent ENSEMBLE
  const amp = S.flow === 'wavy' ? 0.032 + S.wave : S.wave; const from = S.flow === 'wavy' ? 0.78 : 1.02;
  const warp = ([s, t]: P2): P2 => { const k = clamp((t - from) / 0.45, 0, 1); const d = clamp((t - 0.8) / 1.0, 0, 1); return [S.side * (s + S.drift * d * d * (3 - 2 * d) + amp * k * k * (3 - 2 * k) * Math.sin(S.waveK * (t - 1.02))), t]; };
  const W = (r: readonly P2[]): P2[] => r.map(warp);
  const piece = (q: Piece): Piece => ({ ...q, ring: W(q.ring), ...(q.grad ? { grad: { ...q.grad, a: warp(q.grad.a), b: warp(q.grad.b) } } : {}) });
  return { ring: W(F.ring), flicks: F.flicks.map((q) => W(q.ring)), under: under.map(piece), pieces: paint.pieces.map(piece), backing: W(back.ring), backShade: back.bands.map(piece), tipPoints: W([F.farTips.point, F.nearTips.point, ...F.flicks.map((q) => q.tip)]), backTips: W(back.points), shineDepths: paint.shineDepths, backSilhouette: W(back.silhouette), lockCount: F.farTips.notches.length + F.nearTips.notches.length + 2 + F.flicks.length };
}

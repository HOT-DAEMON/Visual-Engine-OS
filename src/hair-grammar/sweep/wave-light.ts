import { guideAt, tornSheen, type Sheet } from '../sheet/surface';
import { LQ } from '../repr/palette-lacquer';
import type { Piece } from './paint';
import type { SweepHairSpec } from './spec';

/**
 * REFLETS D'ONDULATION (passe 51, atlas 05 §4.4) : sur des longueurs ondulées, chaque BOMBÉ accroche la lumière. La hauteur de la crête se DÉDUIT de la déformation commune (`shape.ts` : sin(waveK·(t − 1,02))),
 * donc le reflet tombe toujours sur le bombé de la mèche, jamais dans son creux.
 */
export const crestT = (waveK: number): number => 1.02 + Math.PI / (2 * waveK);

/** Abscisse `u` de la nappe (dernier tronçon) à la hauteur `t` du bord externe (dichotomie : `t` y croît avec `u`). */
function uAt(S: Sheet, t: number): number {
  let lo = 2; let hi = 3;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (guideAt(S.outer, m)[1] < t) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export function waveLights(S: SweepHairSpec, far: Sheet, near: Sheet, g: () => number): Piece[] {
  const t = crestT(S.waveK); const out: Piece[] = [];
  for (const [sheet, depth, opacity, v1] of [[far, 0.058, 0.72, 0.68], [near, 0.036, 0.4, 0.54]] as const) {
    const u = uAt(sheet, Math.min(t, guideAt(sheet.outer, 2.75)[1]));
    const shine = tornSheen(sheet, { v0: 0.06, v1, u: (k) => u - 0.06 * k + 0.05 * Math.sin(Math.PI * k), depth, teeth: 3, spike: 0.1 }, g);
    out.push({ kind: 'wave-light', ring: shine.ring, gray: LQ.halo, opacity });
  }
  return out;
}

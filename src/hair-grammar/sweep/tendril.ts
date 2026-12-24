import type { P2 } from '../puff/kit';
import { guidePoints, onSheet, stroke, type Sheet } from '../sheet/surface';
import { LQ, PLUM } from '../repr/palette-lacquer';
import type { Piece } from './paint';

/**
 * MÈCHE QUI ENCADRE LE VISAGE (passe 51, atlas 05 §1.2 « mèche frontale », §1.5) : une seule mèche fine, côté raie, qui quitte la nappe à la tempe, longe la joue et se recourbe sous la mâchoire. Pointue aux deux bouts.
 * Elle passe DEVANT la peau (`free`) avec sa propre ombre portée, et reste à l'écart des traits : ni les yeux, ni le nez, ni la bouche (vérifié par `verify.ts`).
 */
export function tendril(near: Sheet, g: () => number): Piece[] {
  const root = onSheet(near, 0.62, 0.9); const end = 1.16 + 0.26 * g(); const curl = 0.05 + 0.05 * g();
  const path = guidePoints([[root, [-0.375, 0.42], [-0.292, 0.74], [-0.338, 0.96]], [[-0.338, 0.96], [-0.378, 1.14], [-0.4, end - 0.04], [-0.33 + curl, end + 0.02]]], 20);
  const w = 0.05 + 0.014 * g();
  const shift = (d: number): P2[] => path.map(([s, t]) => [s + d, t] as P2);
  return [
    { kind: 'tendril-cast', ring: stroke(shift(0.018).map(([s, t]) => [s, t + 0.012] as P2), w * 0.8, 0.85), gray: LQ.abyss, opacity: 0.2, free: true },
    { kind: 'tendril-ink', ring: stroke(path, w + 0.012, 0.8), ink: true, free: true },
    { kind: 'tendril', ring: stroke(path, w, 0.8), grad: { a: [0, root[1]], b: [0, end], stops: [[0, LQ.lit - 14], [0.45, LQ.lit], [0.8, LQ.mid], [1, PLUM]] }, free: true },
    { kind: 'tendril-light', ring: stroke(guidePoints([[[root[0] - 0.014, root[1] + 0.08], [-0.37, 0.46], [-0.31, 0.7], [-0.34, 0.94]]], 20), w * 0.3, 0.9), gray: LQ.halo, opacity: 0.55, free: true },
  ];
}

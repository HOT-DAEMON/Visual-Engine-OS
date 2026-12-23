import { describe, expect, it } from 'vitest';
import { sampleSweepHair } from '../src/hair-grammar/sweep/spec';
import { sweepShape, type SweepShape } from '../src/hair-grammar/sweep/shape';
import { verifySweep } from '../src/hair-grammar/sweep/verify';
import { LQ } from '../src/hair-grammar/repr/palette-lacquer';

const S = sampleSweepHair(2);
const H = sweepShape(S);
const messages = (h: SweepShape): string => verifySweep(S, h).map((i) => `${i.layer}:${i.message}`).join('\n');

describe('passe 50 : fond modelé et reflet de masse', () => {
  it('fond redevenu ombre profonde à hauteur du visage : signalé', () => {
    const backShade = H.backShade.map((p) => (p.kind === 'back-body' ? { ...p, grad: { ...p.grad!, stops: [[0.28, LQ.abyss]] as const } } : p));
    expect(messages({ ...H, backShade })).toContain('trou noir');
  });
  it('mèches arrière ou reflet de masse retirés : signalés', () => {
    expect(messages({ ...H, backShade: H.backShade.filter((p) => p.kind !== 'back-strand') })).toContain('derrière les joues');
    expect(messages({ ...H, pieces: H.pieces.filter((p) => p.kind !== 'mass-light') })).toContain('mass-light');
  });
  it('les mèches arrière restent dans la masse, pour 40 graines', () => {
    for (let s = 0; s < 40; s++) {
      const h = sweepShape(sampleSweepHair(s));
      const xs = h.backing.map((p) => p[0]);
      for (const piece of h.backShade.filter((p) => p.kind === 'back-strand'))
        for (const [x] of piece.ring) {
          expect(x).toBeGreaterThan(Math.min(...xs) - 0.02);
          expect(x).toBeLessThan(Math.max(...xs) + 0.02);
        }
    }
  });
});

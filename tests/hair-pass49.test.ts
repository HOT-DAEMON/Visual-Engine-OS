import { describe, expect, it } from 'vitest';
import { sampleSweepHair } from '../src/hair-grammar/sweep/spec';
import { sweepShape } from '../src/hair-grammar/sweep/shape';
import { foldedCells, verifySweep } from '../src/hair-grammar/sweep/verify';
import type { Sheet } from '../src/hair-grammar/sheet/surface';

const S = sampleSweepHair(2);
const H = sweepShape(S);
const messages = (h: typeof H): string => verifySweep(S, h).map((i) => `${i.layer}:${i.message}`).join('\n');

describe('passe 49 : la vérification mord sur les nouveaux défauts', () => {
  it('nappe repliée : détectée', () => {
    const flat: Sheet = { outer: [[[0, 0], [0, 0.3], [0, 0.7], [0, 1]]], inner: [[[1, 0], [1, 0.3], [1, 0.7], [1, 1]]] };
    const crossed: Sheet = { outer: flat.outer, inner: [[[1, 0], [-1, 0.3], [-1, 0.7], [-1, 1]]] };
    expect(foldedCells(flat)).toBe(0);
    expect(foldedCells(crossed)).toBeGreaterThan(0);
  });
  it('calotte rectangulaire : signalée carrée et trop volumineuse', () => {
    const box: [number, number][] = [[-0.62, -0.15], [0.62, -0.15], [0.62, 1.8], [-0.62, 1.8]];
    const out = messages({ ...H, ring: box });
    expect(out).toContain('calotte carrée');
    expect(out).toContain('volume de calotte hors bornes');
  });
  it('relief retiré : signalé', () => {
    expect(messages({ ...H, pieces: H.pieces.filter((p) => p.kind !== 'roll-under') })).toContain('roll-under');
  });
  it('geste commun : les longueurs dérivent vers le côté balayé, pas le haut de la tête', () => {
    for (let s = 0; s < 20; s++) {
      const spec = sampleSweepHair(s);
      const a = sweepShape(spec).ring;
      const b = sweepShape({ ...spec, drift: 0 }).ring;
      a.forEach((p, i) => {
        const q = b[i]!;
        const shift = (p[0] - q[0]) * spec.side;
        expect(shift).toBeGreaterThanOrEqual(-1e-9);
        if (q[1] <= 0.8) expect(shift).toBeLessThan(1e-9);
      });
    }
  });
});

import { describe, expect, it } from 'vitest';
import { BRAID_RANGES, CORN_ANGLE, CORN_REACH, cornrowModels, sampleBraid } from '../src/hair-grammar/braid/braid';
import { horseshoe } from '../src/hair-grammar/puff/puff';

/** Passe 26 : la calotte n'est plus un « bol » noir lisse — les nattes collées couvrent le crâne jusqu'au contour et descendent sur le lobe latéral (09 : aucune plage lisse entre la lisière et le contour). */
describe('nattes collées de la calotte de tresse', () => {
  const inPoly = (q: readonly [number, number], ring: readonly (readonly [number, number])[]): boolean => { let c = false; for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[i]!; const b = ring[k]!; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  it('constantes et plage : balayage 82° → −38° (sous l’équateur), contour à 0,95, 6-9 nattes par côté', () => {
    expect(CORN_ANGLE[0]).toBeGreaterThan(70); expect(CORN_ANGLE[1]).toBeLessThan(0); expect(CORN_REACH).toBeGreaterThan(0.9); expect(CORN_REACH).toBeLessThanOrEqual(1);
    expect(BRAID_RANGES.cornrows).toEqual([6, 9]);
  });
  for (const seed of [1, 4, 8, 12, 23]) it(`graine ${seed} : chaque natte reste DANS la calotte (extrémité extérieure) et le dernier arc passe sous le milieu de la calotte`, () => {
    const S = sampleBraid(seed); const cap = horseshoe(S.cap); const M = cornrowModels(S.cap, S.cornrows, S.cornW); expect(M.length).toBe(2 * S.cornrows);
    let lowest = -Infinity;
    for (const m of M) { const end = m.axis.pts[m.axis.pts.length - 1] as [number, number]; expect(inPoly(end, cap)).toBe(true); lowest = Math.max(lowest, end[1]); }
    expect(lowest).toBeGreaterThan(S.cap.cy);   // au moins une natte finit sous le centre de la calotte (lobe latéral couvert)
  });
});

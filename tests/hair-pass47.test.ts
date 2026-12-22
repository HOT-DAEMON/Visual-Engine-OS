import { describe, expect, it } from 'vitest';
import { issuesOf, measure, renderShot } from '../scripts/hair-grammar/lib-render-verify';
import { generatedRepresentation } from '../src/hair-grammar/puff/generated';
import { sampleSweepHair, SWEEP_RANGES } from '../src/hair-grammar/sweep/spec';
import { sweepShape } from '../src/hair-grammar/sweep/shape';
import { verifySweep } from '../src/hair-grammar/sweep/verify';

describe('famille « nappe balayée » (passe 47, réf. 05)', () => {
  it('200 graines : géométrie, anatomie et style sans défaut ; les deux côtés et l’oreille dégagée sont tirés', () => {
    const bad: string[] = []; const sides = new Set<number>(); const tuck = new Set<boolean>();
    for (let s = 0; s < 200; s++) { const S = sampleSweepHair(s); sides.add(S.side); tuck.add(S.tuck); for (const i of verifySweep(S)) bad.push(`${s} ${i.layer} ${i.message}`); }
    expect(bad).toEqual([]); expect(sides.size).toBe(2); expect(tuck.size).toBe(2);
  });
  it('les paramètres restent dans leurs plages et la graine est déterministe', () => {
    for (let s = 0; s < 40; s++) { const S = sampleSweepHair(s); expect(S.length).toBeGreaterThanOrEqual(SWEEP_RANGES.length[0]); expect(S.length).toBeLessThanOrEqual(SWEEP_RANGES.length[1]); }
    expect(JSON.stringify(generatedRepresentation('sweep', 7).faithful)).toBe(JSON.stringify(generatedRepresentation('sweep', 7).faithful));
  });
  it('le vérificateur mord : mèche sur l’œil, crâne nu', () => {
    const S = sampleSweepHair(1); const H = sweepShape(S);
    expect(verifySweep(S, { ...H, ring: [[-0.6, -0.2], [0.6, -0.2], [0.6, 1.2], [-0.6, 1.2]] }).some((i) => i.layer === 'anatomy')).toBe(true);
    expect(verifySweep(S, { ...H, ring: H.ring.map(([s, t]) => [s * 0.6, t * 0.9 + 0.1] as const) as never }).some((i) => i.message.startsWith('crâne nu'))).toBe(true);
  });
  it('rendu (couche commune `lib-render-verify`) : visages 321 et 900, graines 1-24, aucun défaut sur pixels', () => {
    const bad: string[] = [];
    for (const faceSeed of [321, 900]) for (let seed = 1; seed <= 24; seed++) { const o = { faceSeed, width: 700, color: '#2a1d18' }; for (const i of issuesOf(measure(renderShot('sweep', seed, false, o), renderShot('sweep', seed, true, o), renderShot('sweep', seed, false, { ...o, plain: true })), 'sweep')) bad.push(`${faceSeed}/${seed} ${i}`); }
    expect(bad).toEqual([]);
  }, 300_000);
});

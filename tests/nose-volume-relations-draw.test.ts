import { describe, expect, it } from 'vitest';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { facetDots } from '../src/head-turntable/nose-volume/crease-stroke';
import { columellaFacts, COLUMELLA_SPAN_MIN, FACET_GAP_MAX, FACET_LEN_MIN, facetGap, facetLength, inkBlots, noseRelationChecks, SPILL_MAX } from '../src/head-turntable/nose-volume/verify-relations';

const spec = (family: string, alarBlend?: number) => specOf(volumeCase(family, alarBlend === undefined ? {} : { tip: { alarBlend } }));

describe('relations dessinées du nez (docs/NOSE-P2-RELATIONS-2.md)', () => {
  for (const family of ['droit', 'charnu', 'epate', 'fin']) it(`${family} : trois couches vertes`, () => {
    const s = spec(family);
    for (const c of (['geometry', 'anatomy', 'style'] as const).flatMap((l) => noseRelationChecks(s, l))) expect(c.ok, `${c.id} = ${c.value}`).toBe(true);
  }, 240_000);

  it('`tip.alarBlend` : pli franc à 0, plus court à 0,5, absent à 1', () => {
    const [sharp, neutral, fused] = [0, 0.5, 1].map((b) => facetLength(spec('droit', b))) as [number, number, number];
    expect(sharp).toBeGreaterThan(neutral);
    expect(neutral).toBeGreaterThanOrEqual(FACET_LEN_MIN);
    expect(fused).toBe(0);
  }, 240_000);

  it('témoin : sans la bande, la columelle ne se lit plus', () => {
    expect(columellaFacts(spec('droit'), () => 0).span).toBeLessThan(COLUMELLA_SPAN_MIN);
  }, 120_000);
  it('témoin : une bande sans limite recouvre les narines', () => {
    expect(columellaFacts(spec('droit'), () => 1).spill).toBeGreaterThan(SPILL_MAX);
  }, 120_000);
  it('témoin : un pli décollé de la peau est détecté', () => {
    const s = spec('droit');
    expect(facetGap(s, facetDots(s).map((l) => l.map((d) => ({ ...d, p: { ...d.p, z: d.p.z + 0.01 } }))))).toBeGreaterThan(FACET_GAP_MAX);
  }, 120_000);
  it('témoin : sans longueur minimale, le pli vu de bout redevient une miette', () => {
    expect(inkBlots(spec('epate'), 0.01, 0)).toBeGreaterThan(0);
  }, 120_000);
});

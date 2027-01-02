import { describe, expect, it } from 'vitest';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { HOOK_MAX, noseDorsumShelfCheck, noseWedgeTipCheck, ridgeShelf, SHELF_MIN, wedgeHook } from '../src/head-turntable/nose-volume/verify-silhouette';

describe('silhouette et sommet d’ombre du nez (docs/NOSE-P3-SILHOUETTE.md)', () => {
  it('défaut injecté : un plateau sous la bosse est mesuré comme une marche, un dos droit non', () => {
    const step = (y: number): number => (y < 0.4 ? y : y < 0.7 ? 0.4 : 0.4 + (y - 0.7));
    expect(ridgeShelf(step, 0, 1)).toBeLessThan(SHELF_MIN);
    expect(ridgeShelf((y) => y, 0, 1)).toBeCloseTo(1, 5);
  });
  it('défaut injecté : une pointe en deçà de son bord interne est un crochet', () => {
    expect(wedgeHook([[0.011, 0.62], [0.015, 0.63]])).toBeGreaterThan(HOOK_MAX);
    expect(wedgeHook([[0.016, 0.62], [0.015, 0.63]])).toBe(0);
  });
  for (const seed of [102, 31]) it(`busqué, graine ${seed} : pas de marche sur le profil`, () => {
    const c = noseDorsumShelfCheck(specOf(volumeCase('busque', {}, seed)));
    expect(c.ok, `${c.id} = ${c.value}`).toBe(true);
  }, 120_000);
  for (const seed of [102, 31, 7]) it(`retroussé, graine ${seed} : pas de crochet au sommet de l’ombre`, () => {
    const c = noseWedgeTipCheck(specOf(volumeCase('retrousse', {}, seed)));
    expect(c.ok, `${c.id} = ${c.value}`).toBe(true);
  }, 120_000);
});

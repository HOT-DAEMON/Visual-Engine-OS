import { describe, expect, it } from 'vitest';
import { noseCel } from '../src/head-turntable/nose-volume/cel';
import { monotoneCurve } from '../src/head-turntable/nose-volume/curves';
import { tipRead, tipReadOf } from '../src/head-turntable/nose-volume/tip-read';
import { tipChecks, underFacts } from '../src/head-turntable/nose-volume/verify-tip';
import { lightOf, LIT_PATTERN } from '../src/head-turntable/nose-volume/verify-lit';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';

/** Signature de la pointe de face (`docs/NOSE-P3-TIP-READ.md`) : la lecture ne dépend pas de la taille du nez, et la règle VOIT une forme manquante. */
const plain = { exp: 1.83, half: 0.0156, wing: 0.041, proj: 0.141, below: 0.033, columella: 0.015, cleft: 0 };
const cast = (family: string) => {
  const spec = specOf(volumeCase(family));
  return { spec, facts: underFacts(spec, noseCel(spec, { yaw: 0, pitch: 0, roll: 0 }, lightOf(LIT_PATTERN))!) };
};

describe('lecture de la pointe', () => {
  it('un nez courant ne porte aucun trait', () => {
    expect(Object.values(tipReadOf(plain))).toEqual([0, 0, 0, 0, 0, 0]);
  });
  it('même forme en plus grand : même lecture', () => {
    const big = tipReadOf({ ...plain, half: 0.0156 * 1.4, wing: 0.041 * 1.4, proj: 0.141 * 1.4 }), small = tipReadOf(plain);
    expect(big.bulb).toBeCloseTo(small.bulb, 10);
    expect(big.flat).toBeCloseTo(small.flat, 10);
  });
  it('large et peu saillant : plat ; la même base avec une pointe effilée ne l’est plus', () => {
    const wide = { ...plain, wing: 0.057, proj: 0.132 };
    expect(tipReadOf(wide).flat).toBe(1);
    expect(tipReadOf({ ...wide, exp: 1.15 }).flat).toBe(0);
  });
});

describe('courbe à angle franc', () => {
  const pts = [[-1, 0], [0, 1], [1, 0]] as const;
  it('lisse : pente nulle au sommet ; anguleuse : la pente arrive entière', () => {
    const round = monotoneCurve(pts), sharp = monotoneCurve(pts, new Set([1]));
    expect(1 - round(0.05)).toBeLessThan(0.01);
    expect(1 - sharp(0.05)).toBeGreaterThan(0.04);
  });
});

describe('règles de l’ombre sous le nez', () => {
  it('défaut injecté : une pointe annoncée effilée sur l’ombre d’un nez droit est refusée', () => {
    const { facts } = cast('droit'), claimed = { ...tipReadOf(plain), point: 1 };
    expect(tipChecks(claimed, facts).filter((c) => !c.ok).map((c) => c.id)).toEqual(['vol.nose.tip-drop']);
  }, 120000);
  it('ombre en deux morceaux ou descendue vers la bouche : refusée', () => {
    const bad = tipChecks(tipReadOf(plain), { drop: 0, notch: 0, pieces: 2, reach: 0.6 });
    expect(bad.filter((c) => !c.ok).map((c) => c.id)).toEqual(['vol.nose.under-one', 'vol.nose.under-lip']);
  });
  for (const family of ['fin', 'tombant', 'charnu', 'bifide', 'epate', 'retrousse'] as const) {
    it(`${family} : l’ombre dessinée dit la pointe`, () => {
      const { spec, facts } = cast(family), checks = tipChecks(tipRead(spec), facts);
      expect(checks.length).toBeGreaterThan(2);
      expect(checks.filter((c) => !c.ok)).toEqual([]);
    }, 120000);
  }
});

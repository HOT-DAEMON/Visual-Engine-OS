import { describe, expect, it } from 'vitest';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { noseCelCheck } from '../src/head-turntable/nose-volume/verify-cel';

const spec = (family: string, shading: 'drawn' | 'computed') => specOf(volumeCase(family, { volume: { material: { shading } } }));

describe('ombre dessinée du nez (docs/NOSE-CEL-SHADOW.md)', () => {
  for (const family of ['droit', 'epate', 'fin', 'aquilin']) it(`${family} : le mode dessiné reste sous le seuil de bords`, () => {
    const c = noseCelCheck(spec(family, 'drawn'));
    expect(c.ok, `${c.id} = ${c.value}`).toBe(true);
  }, 120_000);
  for (const family of ['droit', 'aquilin']) it(`défaut injecté : ${family} en ombre calculée (tons empilés) dépasse le seuil`, () => {
    expect(noseCelCheck(spec(family, 'computed')).ok).toBe(false);
  }, 120_000);
});

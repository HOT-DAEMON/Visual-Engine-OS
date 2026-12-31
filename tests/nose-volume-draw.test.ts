import { describe, expect, it } from 'vitest';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { celSmoothCheck, creaseReadCheck, floatingInk, noseDrawChecks } from '../src/head-turntable/nose-volume/verify-draw';

const spec = (family: string) => specOf(volumeCase(family));

describe('dessin du nez : courbes, encre et pli (docs/NOSE-P2-RELATIONS.md)', () => {
  for (const family of ['droit', 'aquilin', 'epate', 'charnu', 'tombant']) it(`${family} : bord d'ombre courbe, aucun trait flottant, pli lisible`, () => {
    for (const c of noseDrawChecks(spec(family))) expect(c.ok, `${c.id} = ${c.value}`).toBe(true);
  }, 240_000);
  it('témoin : les points de passage reliés en ligne brisée dépassent le virage toléré', () => {
    expect(celSmoothCheck(spec('droit'), true).ok).toBe(false);
  }, 120_000);
  // l'aquilin ne porte plus ce défaut depuis que sa bosse est adoucie (profil en marche) ; le busqué le montre encore
  it('témoin : sans le filtre de hauteur, le busqué garde un arc qui flotte', () => {
    expect(floatingInk(spec('busque'), false)).toBeGreaterThan(0);
    expect(floatingInk(spec('busque'))).toBe(0);
  }, 120_000);
  it('témoin : sans tolérance de profondeur, le pli disparaît', () => {
    expect(creaseReadCheck(spec('droit'), -0.01).ok).toBe(false);
  }, 120_000);
});

import { describe, expect, it } from 'vitest';
import { visibleDiff } from '../scripts/nose-3d/kit';
import { clayShot } from '../scripts/nose-volume/argile';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import type { NoseField } from '../src/head-turntable/nose-volume/sdf';
import { columellaDrop, COLUMELLA_MIN, frontZ, TIP_ALA_MAX, tipAlaSlope, tipSeam, tipSeamMax, noseVolumeFrame } from '../src/head-turntable/nose-volume/verify-anatomy';

/**
 * CHARPENTE DU NEZ (docs/NOSE-ANATOMY.md) : crus latéraux, crus médiaux, peau par région, tissus fibro-graisseux, septum dorsal, dômes inégaux.
 * Chaque règle est prouvée sur un défaut INJECTÉ dans le champ (un puits, une marche, une columelle disparue) ; chaque levier, par une lecture réelle sur l'argile.
 */
const fieldOf = (family: string, volume: Record<string, unknown> = {}): NoseField => noseVolume(specOf(volumeCase(family, { volume }))).field;

describe('règles de la charpente : un nez sain passe', () => {
  for (const family of ['droit', 'fin', 'charnu', 'tombant']) {
    it(`${family} : aucune des trois règles en échec`, () => {
      const bad = noseVolumeFrame(specOf(volumeCase(family))).filter((c) => !c.ok);
      expect(bad.map((c) => `${c.id}=${c.value}`)).toEqual([]);
    });
  }
  it('la borne de marche monte avec l’angularité commandée, jamais en dessous de la borne de base', () => {
    expect(tipSeamMax(2)).toBe(0.25);
    expect(tipSeamMax(1.5)).toBe(0.25);
    expect(tipSeamMax(1.15)).toBeCloseTo(0.32, 6);
  });
});

describe('défauts injectés : les règles les voient', () => {
  it('un puits entre la pointe et l’aile fait échouer vol.nose.tip-ala', () => {
    const F = fieldOf('droit'), A = F.anchors, w = A.wings[1]!, x1 = A.tip.x + (w.c.x - A.tip.x) * 0.3, x2 = A.tip.x + (w.c.x - A.tip.x) * 0.5, zc = frontZ(F, x1, A.tip.y - 0.2 * A.tipRy) - 0.08;
    const pit: NoseField = { ...F, sdf: (x, y, z) => (x > x1 && x < x2 && z > zc ? 0.01 : F.sdf(x, y, z)) };
    expect(tipAlaSlope(F)).toBeLessThan(TIP_ALA_MAX);
    expect(tipAlaSlope(pit)).toBeGreaterThan(TIP_ALA_MAX);
  });
  it('une marche en travers de la pointe fait échouer vol.nose.tip-seam', () => {
    const F = fieldOf('droit'), A = F.anchors, step: NoseField = { ...F, sdf: (x, y, z) => F.sdf(x, y, z) + (y < A.tip.y ? 0.004 : 0) };
    expect(tipSeam(F)).toBeLessThan(tipSeamMax(A.tipExp));
    expect(tipSeam(step)).toBeGreaterThan(tipSeamMax(A.tipExp));
  });
  it('une columelle noyée dans le plan de la base fait échouer vol.nose.columella-relief', () => {
    const F = fieldOf('droit'), flat: NoseField = { ...F, body: (x, y, z) => Math.max(F.body(x, y, z), y - F.floor(z) - 0.0001) };
    expect(columellaDrop(F)).toBeGreaterThan(COLUMELLA_MIN);
    expect(columellaDrop(flat)).toBeLessThan(COLUMELLA_MIN);
  });
});

describe('leviers de charpente : lecture réelle sur l’argile (> 1 % des pixels entre les extrêmes)', () => {
  const LEVERS: readonly (readonly [string, string, object, object, number, number])[] = [
    ['skinRegions.dorsum', 'droit', { skinRegions: { dorsum: -1 } }, { skinRegions: { dorsum: 1 } }, 20, 0],
    ['skinRegions.tip', 'droit', { skinRegions: { tip: -1 } }, { skinRegions: { tip: 1 } }, 35, 0],
    ['skinRegions.alae', 'droit', { skinRegions: { alae: -1 } }, { skinRegions: { alae: 1 } }, 0, 0],
    ['fat.supratip', 'aquilin', { fat: { supratip: -1 } }, { fat: { supratip: 1 } }, 80, 0],
    ['fat.alarLobule', 'droit', { fat: { alarLobule: -1 } }, { fat: { alarLobule: 1 } }, 0, 0],
    ['septalDorsum', 'aquilin', { septalDorsum: -1 }, { septalDorsum: 1 }, 25, 0],
    ['domeSkew', 'charnu', { domeSkew: -1 }, { domeSkew: 1 }, 0, 0],
    ['lateralCrus.width', 'droit', { lateralCrus: { width: 0 } }, { lateralCrus: { width: 1 } }, 35, 0],
    ['lateralCrus.cephalic', 'droit', { lateralCrus: { cephalic: 0 } }, { lateralCrus: { cephalic: 1 } }, 35, 0],
    ['lateralCrus.asymmetry', 'droit', { lateralCrus: { asymmetry: -1 } }, { lateralCrus: { asymmetry: 1 } }, 0, 0],
    ['columella.relief', 'droit', { columella: { relief: 0 } }, { columella: { relief: 1 } }, 0, 45],
    ['columella.crura', 'droit', { columella: { crura: 0 } }, { columella: { crura: 1 } }, 0, 45],
  ];
  for (const [id, family, lo, hi, yaw, pitch] of LEVERS) {
    it(`${id} (${family}, lacet ${yaw}°, tangage ${pitch}°)`, () => {
      const shot = (o: object) => clayShot(specOf(volumeCase(family, { volume: o as Record<string, unknown> })), yaw, pitch, 340, 1.5);
      expect(visibleDiff(shot(lo), shot(hi))).toBeGreaterThan(0.01);
    }, 60_000);
  }
});

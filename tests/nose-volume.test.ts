import { describe, expect, it } from 'vitest';
import { buildParts } from '../src/head-turntable/parts';
import { PART } from '../src/head-turntable/mesh';
import { v3 } from '../src/head-turntable/math';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import { topology } from '../src/head-turntable/nose-volume/metrics';
import { nostrilWall, type Nostril3d } from '../src/head-turntable/nose-volume/cavity';
import { noseVisibility, noseVolumeAnatomy, noseVolumeGeometry } from '../src/head-turntable/nose-volume/verify';
import { NoseVolume } from '../src/schema/face-nose-volume';
import { caseSpec, visibleDiff } from '../scripts/nose-3d/kit';
import { noseShot, specOf, volumeCase } from '../scripts/nose-volume/kit';
import { PARAMS } from '../scripts/nose-volume/params';

/** NEZ VOLUMÉTRIQUE (docs/NOSE-VOLUME.md) : opt-in, règles des trois couches, détection de défauts injectés, effet visible des paramètres, rotations. */
const up = (): number => 1;   // toute arête est « au-dessus de la peau »
const P = [v3(0, 0, 0), v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1), v3(5, 0, 0), v3(6, 0, 0), v3(5, 1, 0), v3(5, 0, 1)];
const tetra = (o: number): [number, number, number][] => [[o, o + 1, o + 2], [o, o + 1, o + 3], [o, o + 2, o + 3], [o + 1, o + 2, o + 3]];

describe('opt-in et schéma', () => {
  it('sans `nose.volume`, aucune surface volumétrique : le nez par régions est inchangé', () => {
    const spec = caseSpec({ seed: 102, family: 'droit' }).spec;
    expect(spec.nose.regions!.volume).toBeUndefined();
    expect(buildParts(spec).some((m) => m.id === PART.nose)).toBe(false);
  });
  it('avec `volume: {}`, une surface de nez unique remplace les pièces', () => {
    expect(buildParts(specOf(volumeCase('droit'))).filter((m) => m.id === PART.nose)).toHaveLength(1);
  });
  it('valeurs par défaut et bornes', () => {
    expect(NoseVolume.parse({})).toEqual({ skin: 0.5, depth: 0.55, septum: 0, gloss: 0.5, shadow: 0.35 });
    expect(() => NoseVolume.parse({ septum: 2 })).toThrow();
    expect(() => NoseVolume.parse({ inconnu: 1 })).toThrow();
  });
});

describe('règles de géométrie et d’anatomie', () => {
  for (const [family, seed] of [['droit', 102], ['fin', 31], ['retrousse', 31], ['charnu', 7]] as const) {
    it(`${family}/${seed} : aucune règle bloquante en échec`, () => {
      const spec = specOf(volumeCase(family, {}, seed));
      expect([...noseVolumeGeometry(spec), ...noseVolumeAnatomy(spec)].filter((c) => !c.ok && c.kind === 'hard')).toEqual([]);
    }, 60_000);
  }
});

describe('défauts injectés : les règles les voient', () => {
  it('surface fermée saine', () => { expect(topology(P, tetra(0), up)).toEqual({ holes: 0, nonManifold: 0, parts: 1 }); });
  it('face retirée → trou', () => { expect(topology(P, tetra(0).slice(1), up).holes).toBe(3); });
  it('face retirée SOUS la peau → ignorée (couture voulue)', () => { expect(topology(P, tetra(0).slice(1), () => 0).holes).toBe(0); });
  it('arête à trois faces → signalée', () => { expect(topology(P, [...tetra(0), [0, 1, 4]], up).nonManifold).toBeGreaterThan(0); });
  it('morceau détaché → deux morceaux', () => { expect(topology(P, [...tetra(0), ...tetra(4)], up).parts).toBe(2); });
  it('cavité plus large que son volume → paroi négative', () => {
    const ball = (x: number, y: number, z: number): number => Math.hypot(x, y, z) - 0.01;
    const n = (long: number): Nostril3d => ({ side: 1, c: v3(0, 0, 0), u: v3(1, 0, 0), w: v3(0, 0, 1), d: v3(0, -1, 0), long, short: long, depth: 0.004 });
    expect(nostrilWall(ball, n(0.004))).toBeGreaterThan(0);
    expect(nostrilWall(ball, n(0.03))).toBeLessThan(0);
  });
});

describe('effet visible et rotations', () => {
  for (const id of ['volume.septum', 'volume.skin', 'nostrils.visibility', 'groove.depth', 'morph.tip.point']) {
    it(`${id} change l'image`, () => {
      const p = PARAMS.find((q) => q.id === id)!, shot = (o: Record<string, unknown>) => noseShot(specOf(volumeCase(p.family, o)), p.view, 300, 260);
      expect(visibleDiff(shot(p.lo), shot(p.hi))).toBeGreaterThan(0.004);
    }, 60_000);
  }
  it('aucune miette détachée sur la grille lacet × tangage', () => {
    const spec = specOf(volumeCase('droit'));
    for (const yaw of [-60, -30, 0, 30, 60]) for (const pitch of [-30, 0, 40]) expect(noseVisibility(spec, yaw, pitch).crumbs, `${yaw}/${pitch}`).toBe(0);
  }, 60_000);
  it('déterministe', () => {
    const a = noseVolume(specOf(volumeCase('aquilin'))).mesh, b = noseVolume(specOf(volumeCase('aquilin'))).mesh;
    expect(b.T.length).toBe(a.T.length);
    expect(b.P).toEqual(a.P);
  }, 60_000);
});

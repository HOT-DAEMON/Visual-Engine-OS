import { describe, expect, it } from 'vitest';
import { buildParts } from '../src/head-turntable/parts';
import { PART } from '../src/head-turntable/mesh';
import type { GBuf } from '../src/head-turntable/raster';
import { v3 } from '../src/head-turntable/math';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import { topology } from '../src/head-turntable/nose-volume/metrics';
import { fitNostrils, nostrilWall, WALL, type Nostril3d } from '../src/head-turntable/nose-volume/cavity';
import { distToProfile } from '../src/head-turntable/nose-volume/metrics';
import { enclosedHoles, noseVisibility, noseVolumeAnatomy, noseVolumeGeometry } from '../src/head-turntable/nose-volume/verify';
import { NoseVolume } from '../src/schema/face-nose-volume';
import { caseSpec, visibleDiff } from '../scripts/nose-3d/kit';
import { noseShot, specOf, volumeCase } from '../scripts/nose-volume/kit';
import { PARAMS } from '../scripts/nose-volume/params';
import { settingNose } from '../scripts/nose-volume/settings';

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
    expect(NoseVolume.parse({})).toEqual({ skin: 0.5, depth: 0.55, septum: 0, gloss: 0.5, shadow: 0.24, depthSkew: 0, columella: { thickness: 0.5, relief: 0.2, crura: 0.2 }, vault: { bone: 0, cartilage: 0 }, alarRim: 0, infratip: 0, sill: 0, lateralCrus: { width: 0.5, cephalic: 0, asymmetry: 0 }, skinRegions: { dorsum: 0, tip: 0, alae: 0 }, fat: { supratip: 0, alarLobule: 0 }, septalDorsum: 0, domeSkew: 0, material: { shading: 'drawn', bounce: 0.5, core: 0.6, crease: 0.6, roughness: { tip: 0.35, alae: 0.7 } } });
    expect(() => NoseVolume.parse({ vault: { bone: 2 } })).toThrow();
    expect(() => NoseVolume.parse({ alarRim: -2 })).toThrow();
    expect(() => NoseVolume.parse({ material: { roughness: { bridge: 0.5 } } })).toThrow();   // retiré : aucun effet visible
    expect(() => NoseVolume.parse({ depthSkew: 2 })).toThrow();
    expect(() => NoseVolume.parse({ columella: { thickness: -1 } })).toThrow();
    expect(() => NoseVolume.parse({ septum: 2 })).toThrow();
    expect(() => NoseVolume.parse({ inconnu: 1 })).toThrow();
    // charpente (anatomy.ts) : chaque levier borné à [0, 1] ou [−1, 1], aucun champ inconnu toléré
    for (const bad of [{ lateralCrus: { width: 2 } }, { lateralCrus: { cephalic: -2 } }, { lateralCrus: { asymmetry: 2 } }, { skinRegions: { tip: 2 } }, { fat: { supratip: -2 } }, { fat: { alarLobule: 2 } }, { septalDorsum: 2 }, { domeSkew: -2 }, { columella: { relief: 2 } }, { columella: { crura: -1 } }, { lateralCrus: { inconnu: 1 } }, { fat: { inconnu: 1 } }]) expect(() => NoseVolume.parse(bad), JSON.stringify(bad)).toThrow();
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

describe('campagne : cas devenus tests', () => {
  it('distToProfile lit la distance NORMALE : sur un ressaut de pente 7, 0,0014 U en y n\'est pas 0,010 U', () => {
    const k = [[0, 0], [0.005, 0.0367]];
    expect(distToProfile(k, 0.0034, 0.01468)).toBeCloseTo(0.00139, 4);   // l'écart en z à y fixé vaudrait 0,0103 > borne 0,009
    expect(distToProfile(k, 0.002, 0.01468 + 0.004)).toBeCloseTo(0.004 * 0.1349, 4);
  });
  it('fitNostrils rapproche la narine de la colonne plutôt que de la rétrécir, et ne déplace pas un nez sain', () => {
    const half = (x: number): number => x - 0.045;   // paroi latérale en x = 0,045
    const n: Nostril3d = { side: 1, c: v3(0.04, 0, 0), u: v3(1, 0, 0), w: v3(0, 0, 1), d: v3(0, -1, 0), long: 0.01, short: 0.01, depth: 0.0075 };
    expect(nostrilWall((x, y, z) => half(x) + 0 * (y + z), n)).toBeLessThan(0);
    const [, fit] = fitNostrils((x, y, z) => half(x) + 0 * (y + z), [{ ...n, side: -1, c: v3(-0.01, 0, 0) }, n], (x, z) => v3(x, 0, z), () => 1, () => 0);
    expect(fit.c.x).toBeLessThan(0.04);
    expect(fit.long).toBe(0.01);
    expect(nostrilWall((x, y, z) => half(x) + 0 * (y + z), fit)).toBeGreaterThanOrEqual(WALL);
    const [healthy] = fitNostrils((x, y, z) => half(x) + 0 * (y + z), [{ ...n, side: -1, c: v3(-0.01, 0, 0) }, n], (x, z) => v3(x, 0, z), () => 1, () => 0);
    expect(healthy.c.x).toBe(-0.01);
  });
  it('wide/12 ensellure (ressaut de racine) et wide/11 epate (narine droite grande) : aucune règle bloquante', () => {
    for (const [family, seed] of [['ensellure', 12], ['epate', 11]] as const) {
      const spec = caseSpec({ seed, family, variety: 'wide', nose: settingNose('asym', seed) as never }).spec;
      expect([...noseVolumeGeometry(spec), ...noseVolumeAnatomy(spec)].filter((c) => !c.ok && c.kind === 'hard'), `${family}/${seed}`).toEqual([]);
    }
  }, 60_000);
});

describe('effet visible et rotations', () => {
  for (const id of ['alae.thickness', 'alae.attachment', 'volume.columella.thickness', 'volume.depthSkew']) {
    it(`${id} : lecture réelle en gros plan (> 1 % des pixels)`, () => {
      const p = PARAMS.find((q) => q.id === id)!, shot = (o: Record<string, unknown>) => noseShot(specOf(volumeCase(p.family, o)), p.view, 300, 260);
      expect(visibleDiff(shot(p.lo), shot(p.hi))).toBeGreaterThan(0.01);
    }, 60_000);
  }
  for (const id of ['volume.septum', 'volume.skin', 'nostrils.visibility', 'groove.depth', 'morph.tip.point']) {
    it(`${id} change l'image`, () => {
      const p = PARAMS.find((q) => q.id === id)!, shot = (o: Record<string, unknown>) => noseShot(specOf(volumeCase(p.family, o)), p.view, 300, 260);
      expect(visibleDiff(shot(p.lo), shot(p.hi))).toBeGreaterThan(0.004);
    }, 60_000);
  }
  it('trou du rendu : un îlot enfermé dans le nez est compté, un îlot ouvert ou d\'un pixel ne l\'est pas', () => {
    const W = 9, buf = (nose: (x: number, y: number) => boolean): GBuf => { const id = new Uint8Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (nose(x, y)) id[y * W + x] = PART.nose; return { w: W, h: W, id } as unknown as GBuf; };
    const disc = (x: number, y: number): boolean => x >= 1 && x <= 7 && y >= 1 && y <= 7;
    expect(enclosedHoles(buf((x, y) => disc(x, y) && !(x >= 3 && x <= 4 && y >= 3 && y <= 4)))).toBe(1);   // 4 pixels de tête vus à travers le nez
    expect(enclosedHoles(buf((x, y) => disc(x, y) && !(x >= 3 && x <= 4 && y >= 1 && y <= 4)))).toBe(0);   // la même ouverture rejoint le bord : une échancrure, pas un trou
    expect(enclosedHoles(buf((x, y) => disc(x, y) && !(x === 4 && y === 4)))).toBe(0);                    // un pixel isolé (couture de rastérisation) ne compte pas
    expect(enclosedHoles(buf(() => false))).toBe(0);
  });
  it('aucune miette détachée sur la grille lacet × tangage', () => {
    const spec = specOf(volumeCase('droit'));
    for (const yaw of [-60, -30, 0, 30, 60]) for (const pitch of [-30, 0, 40]) { const v = noseVisibility(spec, yaw, pitch); expect(v.crumbs, `miettes ${yaw}/${pitch}`).toBe(0); expect(v.holes, `trous ${yaw}/${pitch}`).toBe(0); }
  }, 60_000);
  it('déterministe', () => {
    const a = noseVolume(specOf(volumeCase('aquilin'))).mesh, b = noseVolume(specOf(volumeCase('aquilin'))).mesh;
    expect(b.T.length).toBe(a.T.length);
    expect(b.P).toEqual(a.P);
  }, 60_000);
});

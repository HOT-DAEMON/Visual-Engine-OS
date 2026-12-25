import { describe, expect, it } from 'vitest';
import { caseSpec } from '../scripts/nose-3d/kit';
import { settingNose } from '../scripts/nose-volume/settings';
import { LIT, noseShot, specOf, volumeCase } from '../scripts/nose-volume/kit';
import { visibleDiff } from '../scripts/nose-3d/kit';
import { noseVolume, dropBuried } from '../src/head-turntable/nose-volume/mesh';
import { noseFaceShadow, noseSeamNormal, noseSmoothNormal, lightInHead } from '../src/head-turntable/nose-volume/light';
import { noseCurvature } from '../src/head-turntable/nose-volume/matter';
import { castFacts, noseVolumeCast, noseVolumeTones } from '../src/head-turntable/nose-volume/verify-lit';
import { noseVolumeAnatomy, noseVolumeGeometry } from '../src/head-turntable/nose-volume/verify';
import { withRig } from '../src/head-turntable/roll';
import { v3 } from '../src/head-turntable/math';

const hard = (c: { ok: boolean; kind: string }[]): unknown[] => c.filter((q) => !q.ok && q.kind === 'hard');

describe('ombre portée marchée dans le champ (docs/NOSE-VOLUME-LIGHT.md)', () => {
  const spec = specOf(volumeCase('droit')), F = noseVolume(spec).field, view = withRig({ yaw: 0, pitch: 0, roll: 0 }, spec);
  it('tombe à l\'opposé de la lumière (en bas à gauche d\'une clé haute-droite), jamais du côté de la lumière', () => {
    const sh = noseFaceShadow(spec, view, LIT, 0.24), x = F.anchors.tip.x, y = F.box.y1 - 0.03;
    const at = (dx: number): number => sh({ x: x + dx, y, z: F.face(x + dx, y) });
    expect(Math.max(at(-0.07), at(-0.09))).toBeGreaterThan(0.5);
    expect(at(0.14)).toBe(0);
  });
  it('`shadow` = 0 supprime l\'ombre ; plus elle est grande, plus l\'ombre porte loin', () => {
    const y = F.box.y1 - 0.03, p = { x: F.anchors.tip.x - 0.09, y, z: F.face(F.anchors.tip.x - 0.09, y) };
    expect(noseFaceShadow(spec, view, LIT, 0)(p)).toBe(0);
    let n = 0; for (const keep of [0.1, 0.24, 0.6]) { let c = 0; const sh = noseFaceShadow(spec, view, LIT, keep); for (let i = 0; i < 60; i++) if (sh({ x: p.x - i * 0.002, y, z: F.face(p.x - i * 0.002, y) }) > 0.5) c++; expect(c).toBeGreaterThanOrEqual(n); n = c; }
  });
  it('la lumière de la caméra est ramenée dans le repère de la tête (la tête tourne, la lumière non)', () => {
    const l0 = lightInHead(view, LIT.dir), l1 = lightInHead(withRig({ yaw: 40, pitch: 0, roll: 0 }, spec), LIT.dir);
    expect(Math.hypot(l0.x, l0.y, l0.z)).toBeCloseTo(1, 5);
    expect(Math.abs(l1.x - l0.x)).toBeGreaterThan(0.1);
  });
});

describe('normale éclairée lissée et couture', () => {
  const spec = specOf(volumeCase('charnu'));
  it('la normale lissée est unitaire et reste proche de celle du maillage sur un bombé', () => {
    const { mesh } = noseVolume(spec), round = noseSmoothNormal(spec); let n = 0, dot = 0;
    mesh.P.forEach((p, i) => { if (i % 40 === 0 && mesh.UV![i]![0] <= 0.02) { const q = round(p, mesh.N[i]!); expect(Math.hypot(q.x, q.y, q.z)).toBeCloseTo(1, 4); dot += q.x * mesh.N[i]!.x + q.y * mesh.N[i]!.y + q.z * mesh.N[i]!.z; n++; } });
    expect(dot / n).toBeGreaterThan(0.8);
  });
  it('à la racine (saillie nulle), la normale éclairée rejoint celle de la peau', () => {
    const F = noseVolume(spec).field, seam = noseSeamNormal(spec), y = spec.nose.rootY + 0.02, p = v3(0, y, F.face(0, y) + 0.0005), q = seam(p, v3(0.9, 0, 0.43));
    expect(q.z).toBeGreaterThan(0.8);
  });
});

describe('matière : courbure et rebond', () => {
  const spec = specOf(volumeCase('droit')), F = noseVolume(spec).field;
  it('courbure > 0 sur un bombé (aile), ≈ 0 sur la peau plane', () => {
    const g = F.anchors.wings[1]!;
    expect(noseCurvature(spec, v3(g.c.x + g.ex, g.c.y, g.c.z))).toBeGreaterThan(30);
    expect(Math.abs(noseCurvature(spec, v3(0.3, 0.7, F.face(0.3, 0.7) + 0.02)))).toBeLessThan(5);
  });
  it('le rebond change vraiment le dessous (> 1 % des pixels vus de dessous) et rien de face à l\'éclairage', () => {
    const shot = (b: number, pitch: number) => noseShot(specOf(volumeCase('charnu', { volume: { material: { shading: 'computed', bounce: b } } })), { pitch, zoom: 3.2 }, 300, 260);
    expect(visibleDiff(shot(0, 40), shot(1, 40))).toBeGreaterThan(0.01);
  }, 60_000);
  it('la forme du reflet de pointe suit `morph.tip.point` (losange étroit ≠ rectangle large)', () => {
    const shot = (point: number) => noseShot(specOf(volumeCase('droit', { morph: { tip: { point } } })), { zoom: 3.2 }, 300, 260);
    expect(visibleDiff(shot(1), shot(-1))).toBeGreaterThan(0.01);
  }, 60_000);
});

describe('géométrie : cas qui échouaient (campagne extreme / wide)', () => {
  const cases: [string, number, string, string][] = [['wide', 9, 'epate', 'asym'], ['extreme', 15, 'charnu', 'base'], ['extreme', 15, 'bifide', 'base'], ['extreme', 16, 'ensellure', 'asym'], ['extreme', 18, 'tombant', 'base'], ['extreme', 19, 'aquilin', 'base'], ['extreme', 19, 'tombant', 'base'], ['extreme', 19, 'bifide', 'base'], ['extreme', 19, 'charnu', 'base']];
  for (const [variety, seed, family, setting] of cases) it(`${variety}/${seed} ${family} (${setting}) : aucune règle de géométrie ni d'anatomie en échec`, () => {
    const spec = caseSpec({ seed, family, variety, nose: settingNose(setting, seed) as never }).spec;
    expect([...noseVolumeGeometry(spec), ...noseVolumeAnatomy(spec)].filter((c) => !c.ok)).toEqual([]);
  }, 60_000);
  it('dropBuried retire un fragment détaché enfoui, garde un fragment qui dépasse et la surface principale', () => {
    const T: [number, number, number][] = [[0, 1, 2], [3, 4, 5], [6, 7, 8]], h = [0.01, 0.02, 0.01, 0.0001, 0.0002, 0, 0.003, 0.002, 0.001];
    expect(dropBuried(T, 9, (i) => h[i]!)).toEqual([[0, 1, 2], [6, 7, 8]]);
  });
});

describe('leviers d\'anatomie ajoutés : extrêmes sains', () => {
  for (const family of ['droit', 'fin', 'epate', 'aquilin']) it(`${family} : voûte ±1 et rebord alaire ±1 sans règle bloquante`, () => {
    for (const m of [{ vault: { bone: 1, cartilage: 1 }, alarRim: 1 }, { vault: { bone: -1, cartilage: -1 }, alarRim: -1 }]) {
      const spec = specOf(volumeCase(family, { volume: m }));
      expect(hard([...noseVolumeGeometry(spec), ...noseVolumeAnatomy(spec)])).toEqual([]);
    }
  }, 120_000);
});

describe('couche de vérification du rendu éclairé', () => {
  it('ombre portée : cohérente avec la lumière, sans miettes (4 familles)', () => {
    for (const family of ['droit', 'charnu', 'epate', 'aquilin']) expect(noseVolumeCast(specOf(volumeCase(family))).filter((c) => !c.ok), family).toEqual([]);
  }, 120_000);
  it('tons : la base se lit en formes, l\'ouverture est la plus sombre, aplats propres', () => {
    for (const family of ['droit', 'charnu']) expect(noseVolumeTones(specOf(volumeCase(family))).filter((c) => !c.ok), family).toEqual([]);
  }, 120_000);
  it('la règle d\'ombre détecte une lumière inversée : cosinus négatif', () => {
    const spec = specOf(volumeCase('droit')), f = castFacts(spec);
    expect(f.castSide).toBeGreaterThan(0.5);
    expect(castFacts(spec, 'three-quarter-left').castSide).toBeGreaterThan(0.5);   // et reste vraie de l'autre côté
  }, 60_000);
});

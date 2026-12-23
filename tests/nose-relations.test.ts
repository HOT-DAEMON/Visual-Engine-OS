import { describe, expect, it } from 'vitest';
import { countDiff, headSpec, LIGHT } from '../scripts/nose-audit/probe';
import { noseRegistry } from '../scripts/nose-audit/registry';
import { reliefDelta, skinMap } from '../scripts/nose-audit/relief-delta';
import { defaultFrame, renderHead } from '../src/head-turntable';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import { faceFillet, grooveField, noseLinks } from '../src/head-turntable/nose-volume/relations';
import { boxClipped, noseVolumeFrame } from '../src/head-turntable/nose-volume/verify-anatomy';
import { FaceNose } from '../src/schema/face-nose';

/** RELATIONS DU NEZ VOLUMÉTRIQUE (docs/NOSE-RELATIONS.md) : neutre = inchangé, sillons bornés, chaque réglage déplace réellement la peau. */
const neutral = noseLinks(FaceNose.parse({}));

describe('réglage neutre : aucun effet ajouté', () => {
  it('tous les écarts sont nuls, le congé nez-visage vaut 1, aucun sillon', () => {
    const { shine, ...rest } = neutral;
    expect(shine).toBe(1);
    for (const v of Object.values(rest)) expect(Math.abs(v)).toBeLessThan(1e-12);
    for (const y of [0, 0.3, 0.7]) expect(faceFillet(neutral, y, 0.03, 0.3, 0.45)).toBeCloseTo(1, 9);
    expect(grooveField([{ path: [[0, 0], [0.01, 0]], depth: 0, width: 0.005 }])).toBeNull();
  });
});

describe('sillon : déplacement borné et local', () => {
  const g = grooveField([{ path: [[0, 0], [0.02, 0]], depth: 0.002, width: 0.005 }])!;
  it('atteint au plus sa profondeur, nul au-delà de sa demi-largeur, effilé aux bouts', () => {
    expect(g(0.01, 0)).toBeCloseTo(0.002, 6);
    expect(g(0.01, 0.005)).toBe(0);
    expect(g(0, 0)).toBeLessThan(0.0005);
  });
});

describe('chaque réglage de raccord déplace la peau du volume', () => {
  for (const [path, lo, hi] of [['tip.alarBlend', 0, 1], ['junction.glabella', 0, 1], ['junction.orbital', 0, 1], ['junction.nasolabial', 0, 1], ['base.width', -1, 1], ['base.depth', 0, 1], ['bridge', 0, 1]] as const) {
    it(path, () => {
      expect(noseRegistry().some((l) => l.path === path)).toBe(true);
      const d = reliefDelta(skinMap(102, 'droit', { [path]: lo }), skinMap(102, 'droit', { [path]: hi }));
      expect(d.max).toBeGreaterThan(1);    // au moins 1 mU
      expect(d.area).toBeGreaterThan(1);   // et plus de 1 % de la grille
    }, 60_000);
  }
  it('tip.highlight change le rendu éclairé', () => {
    const px = (v: number): Uint8ClampedArray => renderHead({ yaw: 20, pitch: 0 }, headSpec(102, true, { 'tip.highlight': v }), { frame: defaultFrame(600), ss: 1, background: '#ffffff', light: LIGHT }).rgba;
    expect(countDiff(px(0), px(1)).visible).toBeGreaterThan(20);
  }, 60_000);
});

describe('vol.nose.box-clip', () => {
  it('un nez aux raccords extrêmes ne touche pas les parois', () => {
    const spec = headSpec(102, true, { 'junction.orbital': 1, 'junction.glabella': 1, 'base.width': 1, 'tip.alarBlend': 1 }, { noseFamily: 'epate' });
    expect(noseVolumeFrame(spec).find((c) => c.id === 'vol.nose.box-clip')!.value).toBe(0);
  }, 60_000);
  it('défaut injecté : un sommet visible sur une paroi est compté', () => {
    const F = noseVolume(headSpec(102, true, {})).field, y = 0.6, x = F.box.x1 - 0.001;
    expect(boxClipped([{ x, y, z: F.face(x, y) + 0.01 }, { x: 0, y, z: F.face(0, y) + 0.05 }], F)).toBe(1);
  }, 60_000);
});

import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { earShoulderForward, headForwardShiftX } from '../src/body/head-back';
import { bodyVolumes } from '../src/body/volume';
import { ENGINE_FIT } from '../src/head-turntable/engines/engine-fit';
import { EAR_SHOULDER_MAX_H, earShoulderOffset, verifyEarShoulder } from '../src/verify/ear-shoulder';
import { NECK_TOP_RUN_MAX, neckTopExposure, type Raster } from '../src/verify/neck-top';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { T, backFigure } from '../scripts/lib/figure-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const px = (svg: string): Raster => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
const ARCH = Object.keys(ARCHETYPES);
const acrZ = (arch: string, seed: number): number => bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, bodyHost(seed).a, {} as never).landmarks.get('acromion.R')!.z;

describe('itération 17 — alignement oreille / épaule (neckForward)', () => {
  it('earShoulderForward : formule, plancher à 0 (épaule derrière l\'oreille) et plafond', () => {
    expect(earShoulderForward(-51, 0.0335, 430)).toBeCloseTo(0.0851, 3);
    expect(earShoulderForward(-5, 0.0335, 430)).toBe(0);
    expect(earShoulderForward(-400, 0.0335, 430)).toBe(0.2);
  });
  it('headForwardShiftX : nul de face et de dos, vers la gauche à 90°, vers la droite à −90°', () => {
    expect(headForwardShiftX(0, 0.09, 400, 0.27)).toBeCloseTo(0, 9);
    expect(headForwardShiftX(180, 0.09, 400, 0.27)).toBeCloseTo(0, 6);
    expect(headForwardShiftX(90, 0.09, 400, 0.27)).toBeCloseTo(-9.72, 6);
    expect(headForwardShiftX(-90, 0.09, 400, 0.27)).toBeCloseTo(9.72, 6);
  });
  it('défaut inchangé : `neckForward` absent ≡ 0 (volumes identiques) ; la base du cou ne bouge pas, le haut avance de forward × h', () => {
    const a = bodyHost(11).a, mk = (vp: object) => bodyVolumes((ARCHETYPES as Record<string, unknown>).adultMale as BodyInput, a, vp as never).byId.get('neck')!.stations;
    expect(JSON.stringify(mk({ torso: { neckForward: 0 } }))).toBe(JSON.stringify(mk({})));
    const s0 = mk({}), s1 = mk({ torso: { neckForward: 0.09 } });
    expect(s1[s1.length - 1]!.c.z).toBeCloseTo(s0[s0.length - 1]!.c.z, 6);
    expect(s1[0]!.c.z).toBeCloseTo(s0[0]!.c.z - 0.09 * a.h, 6);
  });
  it('13 archétypes × 3 hôtes : écart oreille – acromion = 0 après correction automatique, > 0,05 h avant pour tous sauf baby et toddler (négatif)', () => {
    for (const seed of [3, 11, 42]) for (const arch of ARCH) {
      const a = bodyHost(seed).a, z = acrZ(arch, seed), f = earShoulderForward(z, ENGINE_FIT.zPorion, a.h);
      expect(verifyEarShoulder(earShoulderOffset(z, ENGINE_FIT.zPorion, a.h, f)).ok, `${arch} hôte ${seed}`).toBe(true);
      const before = Math.abs(earShoulderOffset(z, ENGINE_FIT.zPorion, a.h, 0));
      if (arch === 'baby' || arch === 'toddler') expect(before).toBeLessThan(EAR_SHOULDER_MAX_H + 1e-9); else expect(before, `${arch} hôte ${seed}`).toBeGreaterThan(0.045);
    }
  });
  it('rendu de profil (adultMale, hôtes 3 et 11) : avec neckForward auto le bord plat reste sous le seuil', () => {
    for (const seed of [3, 11]) {
      const a = bodyHost(seed).a, chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), rowMax = chinRow + Math.round(0.05 * a.h * T.scale * 3);
      const f = backFigure('adultMale', seed, 90, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true, vol: { torso: { neckLean: 1 } }, neckForward: 'auto' });
      expect(f.neckForward).toBeGreaterThan(0.03); // itération 18 : « auto » ramène l'écart à la bande normale (0,039 h pour adultMale), et non plus à l'aplomb (0,086 h, signe faux)
      expect(neckTopExposure({ both: px(f.compose(true, true)), head: px(f.compose(false, true)), bg, rowMin: 0, rowMax }).maxRun).toBeLessThanOrEqual(NECK_TOP_RUN_MAX);
    }
  }, 240000);
  it('négatifs de la vérification : tête reculée ou non avancée → échec ; et limite connue de neck-top : un décalage de tête de 0,2 h SANS le cou reste sous son seuil (la mesure ne le voit pas)', () => {
    const a = bodyHost(11).a, z = acrZ('adultMale', 11);
    expect(verifyEarShoulder(earShoulderOffset(z, ENGINE_FIT.zPorion, a.h, 0)).ok).toBe(false);
    expect(verifyEarShoulder(earShoulderOffset(z, ENGINE_FIT.zPorion, a.h, -0.1)).ok).toBe(false);
    const chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), rowMax = chinRow + Math.round(0.05 * a.h * T.scale * 3);
    const f = backFigure('adultMale', 11, 90, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true, vol: { torso: { neckLean: 1 } }, headDx: headForwardShiftX(90, 0.2, a.h, T.scale) });
    expect(neckTopExposure({ both: px(f.compose(true, true)), head: px(f.compose(false, true)), bg, rowMin: 0, rowMax }).maxRun).toBeLessThanOrEqual(NECK_TOP_RUN_MAX);
  }, 240000);
});

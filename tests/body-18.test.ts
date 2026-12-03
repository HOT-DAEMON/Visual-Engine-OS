import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { earAcromionGapH, earShoulderShift, headForwardShiftX, headYawFor } from '../src/body/head-back';
import { bodyVolumes } from '../src/body/volume';
import { ENGINE_FIT } from '../src/head-turntable/engines/engine-fit';
import { ASSUMED_HEAD_HEIGHT_CM, EAR_SHOULDER_NORMAL_MAX_H, verifyEarShoulderBand } from '../src/verify/ear-shoulder';
import { frontImageX, verifyFacing } from '../src/verify/facing';
import { NECK_TOP_RUN_MAX, neckTopExposure, type Raster } from '../src/verify/neck-top';
import { SKIN_TINT_DE_MAX, profileWindows, skinTintMeasure } from '../src/verify/skin-tint';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { T, backFigure } from '../scripts/lib/figure-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const rast = (svg: string): Raster => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
const ARCH = Object.keys(ARCHETYPES);
const acr = (arch: string, seed: number, side: 'R' | 'L' = 'R'): number => bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, bodyHost(seed).a, {} as never).landmarks.get(`acromion.${side}`)!.z;

describe('itération 18 — orientation de la tête 3D contre celle du corps', () => {
  it('headYawFor : opposé du lacet, ramené dans ]−180, 180], 0 et 180 inchangés', () => {
    const cases: Array<[number, number]> = [[0, 0], [90, -90], [-90, 90], [45, -45], [135, -135], [180, 180], [-180, 180], [270, 90], [360, 0], [-45, 45]];
    for (const [yaw, want] of cases) expect(headYawFor(yaw), `${yaw}°`).toBe(want);
  });
  it('les deux moteurs tournent en sens OPPOSÉS à lacet égal (cause de l\'incohérence de l\'itération 17), et headYawFor les remet du même côté', () => {
    for (const yaw of [30, 45, 90, 135, -45, -90]) {
      const [b, h] = frontImageX(yaw, yaw);
      expect(b * h, `lacet égal ${yaw}°`).toBeLessThan(0);
      expect(verifyFacing(yaw, yaw).ok, `ancien ${yaw}°`).toBe(false);
      expect(verifyFacing(yaw, headYawFor(yaw)).ok, `corrigé ${yaw}°`).toBe(true);
    }
    expect(frontImageX(90, 90)[0]).toBeCloseTo(1, 9);   // l'avant du corps est à DROITE à +90°
    expect(frontImageX(90, 90)[1]).toBeCloseTo(-1, 9);  // l'avant de la tête 3D est à GAUCHE à +90°
    for (const yaw of [0, 180]) { expect(verifyFacing(yaw, yaw).ok).toBe(true); expect(verifyFacing(yaw, headYawFor(yaw)).ok).toBe(true); }
  });
  it('rendu : la tête corrigée est le MIROIR de l\'ancienne ; de face et de dos le rendu est inchangé ; corps seul identique', () => {
    const o = (yaw: number, headYaw?: number) => backFigure('adultMale', 11, yaw, '40 -10 300 330', 450, 'auto', { noHeadNeck: true, noClip: true, ...(headYaw === undefined ? {} : { headYaw }) });
    const fix = o(90), old = o(90, 90);
    expect(fix.compose(true, true)).not.toBe(old.compose(true, true));
    expect(fix.compose(true, false)).toBe(old.compose(true, false));
    expect(o(180).svg).toBe(o(180, 180).svg);
  }, 240000);
});

describe('itération 18 — écart oreille / acromion au bon signe', () => {
  it('earAcromionGapH : > 0 = oreille devant l\'acromion ; le recul déplace le porion vers l\'arrière', () => {
    expect(earAcromionGapH(-51, 0.0335, 430)).toBeCloseTo((14.405 + 51) / 430, 4);
    expect(earAcromionGapH(-51, 0.0335, 430, 0.1)).toBeCloseTo(earAcromionGapH(-51, 0.0335, 430) - 0.1, 9);
    expect(earAcromionGapH(40, 0.0335, 430)).toBeLessThan(0); // acromion devant l'oreille
  });
  it('earShoulderShift : atteint la cible, ne fait jamais avancer la tête, plafonne', () => {
    const z = -51, g = earAcromionGapH(z, 0.0335, 430);
    expect(earAcromionGapH(z, 0.0335, 430, earShoulderShift(z, 0.0335, 430, 0.05))).toBeCloseTo(0.05, 9);
    expect(earAcromionGapH(z, 0.0335, 430, earShoulderShift(z, 0.0335, 430))).toBeCloseTo(0, 9);
    expect(earShoulderShift(z, 0.0335, 430, g + 0.01)).toBe(0);
    expect(earShoulderShift(-900, 0.0335, 430)).toBe(0.2);
  });
  it('bande : bords inclus, hors bande refusé des deux côtés, hypothèse de h déclarée', () => {
    expect(ASSUMED_HEAD_HEIGHT_CM).toBe(22);
    expect(verifyEarShoulderBand(EAR_SHOULDER_NORMAL_MAX_H).ok).toBe(true);
    expect(verifyEarShoulderBand(EAR_SHOULDER_NORMAL_MAX_H + 0.01).ok).toBe(false);
    expect(verifyEarShoulderBand(-0.02).ok).toBe(true);
    expect(verifyEarShoulderBand(-0.05).ok).toBe(false);
  });
  it('13 archétypes × 3 hôtes : écart identique d\'un hôte à l\'autre, croissant avec l\'âge, ≥ 0 des deux côtés, bande atteinte après `auto` pour les 39 cas', () => {
    const gap = (arch: string, seed: number, side: 'R' | 'L' = 'R') => earAcromionGapH(acr(arch, seed, side), ENGINE_FIT.zPorion, bodyHost(seed).a.h);
    const order = ['baby', 'toddler', 'child', 'teenFemale', 'adultFemale', 'adultMale', 'elderFemale', 'elderMale'];
    for (let i = 1; i < order.length; i++) expect(gap(order[i]!, 11), `${order[i - 1]} < ${order[i]}`).toBeGreaterThan(gap(order[i - 1]!, 11));
    for (const arch of ARCH) {
      const g = [3, 11, 42].map((s) => gap(arch, s));
      expect(Math.max(...g) - Math.min(...g), arch).toBeLessThan(0.002);
      for (const s of [3, 11, 42]) {
        expect(gap(arch, s, 'R'), `${arch} D`).toBeGreaterThan(0); expect(gap(arch, s, 'L'), `${arch} G`).toBeGreaterThan(0);
        const a = bodyHost(s).a, f = earShoulderShift(acr(arch, s), ENGINE_FIT.zPorion, a.h, EAR_SHOULDER_NORMAL_MAX_H);
        expect(verifyEarShoulderBand(earAcromionGapH(acr(arch, s), ENGINE_FIT.zPorion, a.h, f)).ok, `${arch} hôte ${s}`).toBe(true);
      }
    }
    // négatif : sans recul, les adultes et les âgés sont HORS bande (mesure, pas cible) ; baby et toddler dedans
    expect(verifyEarShoulderBand(gap('adultMale', 11)).ok).toBe(false);
    expect(verifyEarShoulderBand(gap('elderMale', 11)).ok).toBe(false);
    expect(verifyEarShoulderBand(gap('baby', 11)).ok).toBe(true);
  });
  it('headForwardShiftX (formule de l\'itération 17) : un recul déplace la tête vers l\'arrière du corps, à gauche de l\'image à +90°', () => {
    expect(headForwardShiftX(90, 0.1, 400, 0.27)).toBeLessThan(0);
    expect(frontImageX(90, headYawFor(90))[0]).toBeGreaterThan(0); // l'avant du corps est à droite, donc le décalage négatif est bien vers son dos
  });
});

describe('itération 18 — vérifications sur images (orientation corrigée par défaut)', () => {
  it('bord plat du haut du cou à 90° (hôtes 3 et 11, adultMale) : sous le seuil sans recul ET avec `auto`', () => {
    for (const seed of [3, 11]) for (const fwd of [0, 'auto'] as const) {
      const a = bodyHost(seed).a, chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), rowMax = chinRow + Math.round(0.05 * a.h * T.scale * 3);
      const f = backFigure('adultMale', seed, 90, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: true, vol: { torso: { neckLean: 1 } }, neckForward: fwd });
      expect(neckTopExposure({ both: rast(f.compose(true, true)), head: rast(f.compose(false, true)), bg, rowMin: 0, rowMax }).maxRun, `hôte ${seed} recul ${fwd}`).toBeLessThanOrEqual(NECK_TOP_RUN_MAX);
    }
  }, 240000);
  it('teinte de profil (90°, adultMale, hôtes 3 et 11) : sous le seuil avec `skinAnchor`, au-dessus sans (négatif) ; fenêtres de joue du côté du visage', () => {
    const w = profileWindows(450, 400, 300, 90, 1), w2 = profileWindows(450, 400, 300, -90, -1);
    expect(w.face.x0).toBeGreaterThan(450); expect(w2.face.x1).toBeLessThan(450);
    for (const seed of [3, 11]) {
      const a = bodyHost(seed).a, de = (anchor: boolean): number => {
        const r = new Resvg(backFigure('adultMale', seed, 90, '40 -10 300 330', 900, 'auto', { noHeadNeck: true, noClip: true, ...(anchor ? { skinAnchor: true } : {}) }).svg).render();
        const ww = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3, 90, 1);
        return skinTintMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, ...ww }).dE;
      };
      expect(de(true), `hôte ${seed} ancré`).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
      expect(de(false), `hôte ${seed} non ancré`).toBeGreaterThan(SKIN_TINT_DE_MAX);
    }
  }, 240000);
});

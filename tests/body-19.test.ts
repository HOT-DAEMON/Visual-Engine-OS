import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { nearAcromionSide, neckRaiseFor } from '../src/body/head-back';
import { bodyVolumes } from '../src/body/volume';
import { gbufferOf } from '../src/body/volume/pixel';
import { FACING_IMAGE_MIN_H, facingImageMeasure, verifyFacingImage } from '../src/verify/facing-image';
import { HEAD_NECK_ALIGN_MAX_H, HEAD_NECK_ALIGN_MIN_H, headNeckAlignMeasure, verifyHeadNeckAlignment } from '../src/verify/head-neck-alignment';
import { NECK_INTERIOR_MAX_ROWS, neckInterior } from '../src/verify/neck-interior';
import type { Raster } from '../src/verify/neck-top';
import { SKIN_TINT_DE_MAX, profileWindows, skinTintMeasureMasked } from '../src/verify/skin-tint';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { T, backFigure } from '../scripts/lib/figure-back';
import { skinPick } from '../scripts/lib/skin-pick';
import { backTint } from '../scripts/lib/tint-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number], VB = '40 -10 300 330';
const rast = (svg: string): Raster => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
const ARCH = Object.keys(ARCHETYPES);
const input = (a: string): BodyInput => (ARCHETYPES as Record<string, unknown>)[a] as BodyInput;
const rgbOf = (skin: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(skin.slice(i, i + 2), 16)) as [number, number, number];
const T1 = 150_000;

describe('itération 19 — acromion proche et cause de l\'asymétrie', () => {
  it('nearAcromionSide : R pour ]0°, 180°] (et 0°), L pour ]180°, 360°[', () => {
    const cases: Array<[number, 'R' | 'L']> = [[90, 'R'], [45, 'R'], [135, 'R'], [180, 'R'], [0, 'R'], [270, 'L'], [-90, 'L'], [225, 'L'], [315, 'L']];
    for (const [yaw, want] of cases) expect(nearAcromionSide(yaw), `${yaw}°`).toBe(want);
  });
  it('13 archétypes : l\'acromion gauche est en arrière du droit (0,003 à 0,02 h) ; avec contrapposto.amount = 0 l\'écart est nul : la cause est la torsion de pose', () => {
    const h = bodyHost(11).a.h, dz = (a: string, vp: object): number => { const s = bodyVolumes(input(a), bodyHost(11).a, vp as never); return (s.landmarks.get('acromion.L')!.z - s.landmarks.get('acromion.R')!.z) / h; };
    for (const a of ARCH) {
      expect(dz(a, {}), `${a} par défaut`).toBeLessThan(-0.003);
      expect(dz(a, {}), `${a} par défaut`).toBeGreaterThan(-0.02);
      expect(Math.abs(dz(a, { contrapposto: { amount: 0, side: 1, twist: 0.2 } })), `${a} sans torsion`).toBeLessThan(1e-9);
      expect(Math.abs(dz(a, { contrapposto: { amount: 0.3, side: 1, twist: 0 } })), `${a} twist 0`).toBeLessThan(1e-9);
    }
  });
});

describe('itération 19 — cou : neckAdvance, neckTopFlat', () => {
  const a = bodyHost(11).a, mk = (vp: object) => bodyVolumes(input('adultMale'), a, vp as never).byId.get('neck')!.stations;
  it('défaut inchangé : neckAdvance = 0 et neckTopFlat = 0 ≡ absents (stations identiques)', () => {
    expect(JSON.stringify(mk({ torso: { neckAdvance: 0, neckTopFlat: 0 } }))).toBe(JSON.stringify(mk({})));
  });
  it('neckAdvance avance le haut du cou de advance × h (sens opposé à neckForward) et ne bouge pas la base ; l\'avance nette est neckForward − neckAdvance', () => {
    const s0 = mk({}), s1 = mk({ torso: { neckAdvance: 0.09 } }), s2 = mk({ torso: { neckForward: 0.05, neckAdvance: 0.14 } });
    expect(s1[s1.length - 1]!.c.z).toBeCloseTo(s0[s0.length - 1]!.c.z, 6);
    expect(s1[0]!.c.z).toBeCloseTo(s0[0]!.c.z + 0.09 * a.h, 6);
    expect(s2[0]!.c.z).toBeCloseTo(s0[0]!.c.z + 0.09 * a.h, 6);
  });
  it('neckTopFlat = 1 ramène l\'anneau du haut à l\'horizontale (|t.z| = 0,066 avant, soit 3,8°) et laisse intacts les anneaux au-delà de 30 % du cou', () => {
    const s0 = mk({ torso: { neckLean: 1 } }), s1 = mk({ torso: { neckLean: 1, neckTopFlat: 1 } }), n = s0.length;
    expect(Math.abs(s0[0]!.t.z), 'avant').toBeGreaterThan(0.05);
    expect(Math.abs(s1[0]!.t.z), 'après').toBeLessThan(1e-9);
    expect(Math.abs(s1[0]!.t.x)).toBeLessThan(1e-9);
    expect(s1[0]!.u.x).toBeCloseTo(-1, 9);
    expect(JSON.stringify(s1[n - 1])).toBe(JSON.stringify(s0[n - 1]));
    expect(JSON.stringify(s1[Math.floor(n * 0.5)])).toBe(JSON.stringify(s0[Math.floor(n * 0.5)]));
  });
});

describe('itération 19 — géométrie : intérieur du cou visible', () => {
  const ni = (arch: string, seed: number, yaw: number, flat: number) => {
    const H = bodyHost(seed), aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes(input(arch), aB, { torso: { neckLean: 1, neckTopFlat: flat } } as never);
    return neckInterior(gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'ni' } as never));
  };
  it('de dos (180°) et à 135° : sans neckTopFlat on voit l\'intérieur du tube (> 20 rangées), avec neckTopFlat = 1 aucun pixel d\'intérieur', () => {
    for (const [arch, seed, yaw] of [['adultMale', 3, 180], ['child', 11, 135], ['elderMale', 11, 180]] as Array<[string, number, number]>) {
      const bad = ni(arch, seed, yaw, 0), good = ni(arch, seed, yaw, 1);
      expect(bad.ok, `${arch} ${yaw}° sans`).toBe(false);
      expect(bad.maxRows, `${arch} ${yaw}° sans`).toBeGreaterThan(20);
      expect(good.interior, `${arch} ${yaw}° avec`).toBe(0);
      expect(good.maxRows).toBeLessThanOrEqual(NECK_INTERIOR_MAX_ROWS);
    }
  }, T1);
  it('de profil (90°) il n\'y a rien à corriger : zéro pixel d\'intérieur avec et sans', () => {
    expect(ni('adultMale', 3, 90, 0).interior).toBe(0);
    expect(ni('adultMale', 3, 90, 1).interior).toBe(0);
  }, T1);
});

describe('itération 19 — teinte : gain de couture (skinAnchor "seam")', () => {
  const OPT = { noHeadNeck: true, noClip: true, neckTopFlat: 1, neckForward: 'auto' as const, vol: { torso: { neckLean: 1 } } };
  const meas = (yaw: number, anchor: true | 'seam') => {
    const f = backFigure('adultMale', 3, yaw, VB, 900, 'auto', { ...OPT, skinAnchor: anchor }), img = rast(f.svg), a = bodyHost(3).a, w = profileWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3, Math.max(yaw, 20), 1), pick = skinPick(f, VB, 900), cr = w.body.x1 - w.body.x0;
    const held = { x0: w.body.x0 - Math.round(cr * 0.6), x1: w.body.x1 + Math.round(cr * 0.6), y0: w.body.y0 + Math.round(0.04 * a.h * T.scale * 3), y1: w.body.y1 + Math.round(0.08 * a.h * T.scale * 3) };
    return { m: skinTintMeasureMasked({ img, ...w, bodyPick: pick }), h: skinTintMeasureMasked({ img, face: w.face, body: held, bodyPick: pick }) };
  };
  it('45° (adultMale, hôte 3) : mesure ≤ seuil, et fenêtre de contrôle (non utilisée pour le réglage) meilleure qu\'avec l\'ancrage de face seul', () => {
    const base = meas(45, true), seam = meas(45, 'seam');
    expect(seam.m.n).toBeGreaterThan(200);
    expect(seam.m.dE).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
    expect(seam.h.dE).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
    expect(seam.h.dE).toBeLessThan(base.h.dE);
  }, T1);
  it('de dos (180°, adultMale, hôte 11) : nuque de la tête contre cou du corps sous le seuil avec "seam", au-dessus sans (négatif)', () => {
    const run = (anchor: true | 'seam') => backTint(backFigure('adultMale', 11, 180, VB, 900, 'auto', { skinAnchor: anchor, neckTopFlat: 1, neckForward: 'auto', vol: { torso: { neckLean: 1 } } }), 11);
    const seam = run('seam'), base = run(true);
    expect(seam.dE76).not.toBeNull();
    expect(seam.dE76!).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
    expect(seam.heldOutDE76!).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
    expect(base.dE76!).toBeGreaterThan(SKIN_TINT_DE_MAX);
  }, T1);
  it('135° (adultMale, hôte 11) sous le seuil ; hôte 3 `baby` : nuque cachée par les cheveux, NON CONCLUANTE (null) sans la référence chauve (itération 22 : concluante avec, voir body-22)', () => {
    const ok = backTint(backFigure('adultMale', 11, 135, VB, 900, 'auto', { skinAnchor: 'seam', neckTopFlat: 1, neckForward: 'auto', vol: { torso: { neckLean: 1 } } }), 11);
    expect(ok.dE76!).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
    // Itération 22 : l'ancien repli (couleur de base de l'hôte) reste le témoin : `napeFromBald: false` → mesure non concluante, pas un faux succès.
    const hidden = backTint(backFigure('baby', 3, 135, VB, 900, 'auto', { skinAnchor: 'seam', neckTopFlat: 1, neckForward: 'auto', napeFromBald: false, vol: { torso: { neckLean: 1 } } }), 3);
    expect(hidden.headSkinPx).toBeLessThan(100);
    expect(hidden.dE76).toBeNull();
  }, T1);
});

describe('itération 19 — orientation de la tête sur l\'image', () => {
  const run = (seed: number, yaw: number, old: boolean) => {
    const H = bodyHost(seed), f = backFigure('adultMale', seed, yaw, VB, 900, 'auto', { noHeadNeck: true, noClip: true, ...(old ? { headYaw: yaw } : {}) });
    return verifyFacingImage(facingImageMeasure(rast(f.compose(false, true)), bg, rgbOf(H.skin), H.a.h * T.scale * 3, yaw), yaw);
  };
  it('hôte 3 à 45°, 90°, 135° : orientation corrigée → ok ; ancienne (même lacet pour la tête) → échec', () => {
    for (const yaw of [45, 90, 135]) {
      expect(run(3, yaw, false).status, `corrigée ${yaw}°`).toBe('ok');
      expect(run(3, yaw, true).status, `ancienne ${yaw}°`).toBe('fail');
    }
  }, T1);
  it('hôte 42 (peau claire) : concluant par la sclérotique à 45° et 90°, NON CONCLUANT à 135° (ni peau ni sclérotique ne discriminent)', () => {
    for (const yaw of [45, 90]) { expect(run(42, yaw, false).status, `corrigée ${yaw}°`).toBe('ok'); expect(run(42, yaw, true).status, `ancienne ${yaw}°`).toBe('fail'); }
    expect(run(42, 135, false).status).toBe('inconclusive');
  }, T1);
  it('de face et de dos le contrôle ne dit rien et passe ; le seuil est dans la plage mesurée', () => {
    expect(verifyFacingImage({ skinPx: 0, skinOffsetH: null, scleraPx: 0, scleraOffsetH: null }, 0).status).toBe('ok');
    expect(verifyFacingImage({ skinPx: 0, skinOffsetH: null, scleraPx: 0, scleraOffsetH: null }, 180).status).toBe('ok');
    expect(FACING_IMAGE_MIN_H).toBeLessThan(0.092);
  });
});

describe('itération 19 — alignement tête / cou de profil', () => {
  const chk = (opt: Record<string, unknown>, yaw = 90) => {
    const H = bodyHost(3), f = backFigure('adultMale', 3, yaw, VB, 900, 'auto', { noHeadNeck: true, noClip: true, skinAnchor: 'seam', neckTopFlat: 1, vol: { torso: { neckLean: 1 } }, ...opt } as never), m = headNeckAlignMeasure(rast(f.compose(false, true)), rast(f.compose(true, false)), bg, H.a.h * T.scale * 3, yaw);
    return { m, c: verifyHeadNeckAlignment(m, yaw) };
  };
  it('recul auto et avance de tête marquée (écart 0,25 h) → ok ; tête collée à la gorge, reculée ou avancée de 0,25 h → échec', () => {
    const auto = chk({ neckForward: 'auto' }), fwd = chk({ neckForward: { gapH: 0.25 } });
    expect(auto.c.status).toBe('ok');
    expect(fwd.c.status).toBe('ok');
    expect(fwd.m.offsetH!).toBeGreaterThan(auto.m.offsetH!);
    for (const [name, o] of [['plumb', { neckForward: 'plumb' }], ['reculée', { neckForward: 'auto', headDx: -29 }], ['avancée', { neckForward: 'auto', headDx: 29 }]] as Array<[string, Record<string, unknown>]>) {
      const r = chk(o);
      expect(r.c.status, name).toBe('fail');
      expect(r.m.offsetH! < HEAD_NECK_ALIGN_MIN_H || r.m.offsetH! > HEAD_NECK_ALIGN_MAX_H, name).toBe(true);
    }
  }, T1);
  it('hors profil (45°) : non concluant', () => {
    expect(verifyHeadNeckAlignment({ chinRow: 300, offsetH: 0.1 }, 45).status).toBe('inconclusive');
  });
});

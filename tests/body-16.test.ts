import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { neckRaiseFor } from '../src/body/head-back';
import { bodyVolumes, renderVolumesPixel } from '../src/body/volume';
import { paletteOf } from '../src/body/volume/shade';
import { anchoredAlbedo, frontalColor } from '../src/body/volume/skin-anchor';
import { lightModelOf } from '../src/relief/model';
import { NECK_TOP_RUN_MAX, neckTopExposure, type Raster } from '../src/verify/neck-top';
import { SKIN_TINT_DE_MAX, frontWindows, skinTintMeasure } from '../src/verify/skin-tint';
import { parseHex, mix } from '../src/core/color';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { T, backFigure } from '../scripts/lib/figure-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const px = (svg: string): Raster => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
const M = lightModelOf({}, { style: 'soft' });

describe('itération 16 — ancrage de la peau (skin-anchor)', () => {
  it('une surface de face rend la couleur de base : erreur < 1/255 par canal après ancrage, plusieurs unités avant (5 teintes, claires et sombres)', () => {
    let worstBefore = 0;
    for (const skin of ['#a86758', '#b09f80', '#68604d', '#d9d6cc', '#c3a19a']) {
      const p = paletteOf(skin), sk = parseHex(skin), li = parseHex(p.light), alb0 = sk.map((v, i) => v + (li[i]! - v) * 0.38);
      const before = frontalColor(M, alb0), after = frontalColor(M, anchoredAlbedo(M, alb0, sk));
      for (let c = 0; c < 3; c++) { expect(Math.abs(after[c]! - sk[c]!), `${skin} ch${c}`).toBeLessThan(1); worstBefore = Math.max(worstBefore, Math.abs(before[c]! - sk[c]!)); }
    }
    expect(worstBefore).toBeGreaterThan(8); // négatif réel : sans ancrage le corps de face s'écarte de la couleur de base de plus de 8/255
  });
  it('option `skinAnchor` : absente ≡ `false` (rendu identique), `true` change le rendu', () => {
    const H = bodyHost(11), set = bodyVolumes((ARCHETYPES as Record<string, unknown>).adultMale as BodyInput, H.a, {} as never);
    const o = { skin: H.skin, heightPx: 260, camera: { yaw: 0, pitch: 0, pivot: { x: 0, y: 0, z: 0 } } };
    const dflt = renderVolumesPixel(set, { ...o, uid: 'sa0' }), off = renderVolumesPixel(set, { ...o, uid: 'sa0', skinAnchor: false }), on = renderVolumesPixel(set, { ...o, uid: 'sa1', skinAnchor: true });
    expect(Buffer.from(off.pixels.rgba).equals(Buffer.from(dflt.pixels.rgba))).toBe(true);
    expect(Buffer.from(on.pixels.rgba).equals(Buffer.from(dflt.pixels.rgba))).toBe(false);
    void mix;
  }, 120000);
});

describe('itération 16 — remontée du cou selon l\'angle (neckRaiseFor)', () => {
  it('0,12 de face et de dos, 0,20 de 45° à 135°, monotone entre les deux, symétrique', () => {
    expect(neckRaiseFor(0)).toBeCloseTo(0.12, 6); expect(neckRaiseFor(180)).toBeCloseTo(0.12, 6);
    for (const y of [45, 90, 135, -90, 270]) expect(neckRaiseFor(y), `${y}`).toBeCloseTo(0.2, 6);
    for (let y = 20; y < 40; y += 2) expect(neckRaiseFor(y + 2)).toBeGreaterThanOrEqual(neckRaiseFor(y));
    expect(neckRaiseFor(-45)).toBeCloseTo(neckRaiseFor(45), 9);
    expect(neckRaiseFor(360 + 90)).toBeCloseTo(neckRaiseFor(90), 9);
  });
});

describe('itération 16 — mesure du haut du cou exposé (neck-top), synthétique', () => {
  const W = 60, H = 40, mk = (f: (x: number, y: number) => boolean): Raster => { const a = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, on = f(x, y); a[i] = on ? 200 : bg[0]; a[i + 1] = on ? 150 : bg[1]; a[i + 2] = on ? 120 : bg[2]; a[i + 3] = 255; } return { w: W, h: H, rgba: a }; };
  const none = mk(() => false);
  it('un bord plat de 30 px est détecté, une pente à 45° ne l\'est pas, et la partie couverte par la tête ne compte pas', () => {
    const flat = mk((x, y) => y >= 15 && x >= 10 && x < 40), slope = mk((x, y) => y >= 10 + x / 1 && x < 30 && y > 9);
    expect(neckTopExposure({ both: flat, head: none, bg, rowMin: 0, rowMax: 39 }).maxRun).toBeGreaterThanOrEqual(30);
    expect(neckTopExposure({ both: slope, head: none, bg, rowMin: 0, rowMax: 39 }).maxRun).toBeLessThanOrEqual(NECK_TOP_RUN_MAX);
    const headCovers = mk((x, y) => y >= 8 && x >= 5 && x < 45); // la tête recouvre tout le haut du cou : rien n'est exposé
    const both = mk((x, y) => (y >= 15 && x >= 10 && x < 40) || (y >= 8 && x >= 5 && x < 45));
    expect(neckTopExposure({ both, head: headCovers, bg, rowMin: 0, rowMax: 39 }).maxRun).toBe(0);
  });
});

describe('itération 16 — mesure de teinte (skin-tint), synthétique', () => {
  it('ΔE76 nul pour deux fenêtres identiques, connu pour blanc / noir (100), et la médiane ignore un pixel d\'encre', () => {
    const w = 20, h = 20, a = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { a[i * 4] = 168; a[i * 4 + 1] = 103; a[i * 4 + 2] = 88; a[i * 4 + 3] = 255; }
    a[0] = 0; a[1] = 0; a[2] = 0; // un pixel d'encre
    const img = { w, h, rgba: a }, m = skinTintMeasure({ img, face: { x0: 0, y0: 0, x1: 10, y1: 20 }, body: { x0: 10, y0: 0, x1: 20, y1: 20 } });
    expect(m.dE).toBeLessThan(0.01); expect(m.face).toEqual([168, 103, 88]);
    const bw = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const v = (i % w) < 10 ? 255 : 0; bw[i * 4] = v; bw[i * 4 + 1] = v; bw[i * 4 + 2] = v; bw[i * 4 + 3] = 255; }
    expect(skinTintMeasure({ img: { w, h, rgba: bw }, face: { x0: 0, y0: 0, x1: 10, y1: 20 }, body: { x0: 10, y0: 0, x1: 20, y1: 20 } }).dE).toBeCloseTo(100, 0);
    expect(frontWindows(450, 377, 322).face.y1).toBeLessThan(377);
  });
});

describe('itération 16 — rendus réels (hôte 3), avec négatifs réels', () => {
  it('teinte de face : ΔE76 visage / corps > 10 sans ancrage, ≤ 3 avec', () => {
    const a = bodyHost(3).a, w = frontWindows(450, Math.round((T.y + T.scale * a.chinY + 10) * 3), a.h * T.scale * 3);
    const dE = (anchor: boolean): number => skinTintMeasure({ img: px(backFigure('adultMale', 3, 0, '40 -10 300 330', 900, 0.12, { noHeadNeck: true, noClip: true, ...(anchor ? { skinAnchor: true } : {}) }).svg), ...w }).dE;
    expect(dE(false)).toBeGreaterThan(10);
    expect(dE(true)).toBeLessThanOrEqual(SKIN_TINT_DE_MAX);
  }, 240000);
  // itération 18 : cas témoin changé (adultMale hôte 3 → toddler hôte 11). Avec la tête bien orientée (headYawFor), le crâne couvre le haut du cou de adultMale hôte 3 (2 px) ; le défaut reste mesuré à 23 px sur toddler hôte 11 (10 archétypes sur 13 de l'hôte 11 > 8 px, docs/BODY-JUNCTIONS-18.md §6).
  it('haut du cou de profil (toddler, hôte 11) : bord plat (suite > seuil) à 0,12, absent avec la remontée automatique', () => {
    const a = bodyHost(11).a, chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), rowMax = chinRow + Math.round(0.05 * a.h * T.scale * 3);
    const run = (raise: number | 'auto'): number => { const f = backFigure('toddler', 11, 90, '40 -10 300 330', 900, raise, { noHeadNeck: true, noClip: true, skinAnchor: true }); return neckTopExposure({ both: px(f.compose(true, true)), head: px(f.compose(false, true)), bg, rowMin: 0, rowMax }).maxRun; };
    expect(run(0.12)).toBeGreaterThan(NECK_TOP_RUN_MAX);
    expect(run('auto')).toBeLessThanOrEqual(NECK_TOP_RUN_MAX);
  }, 240000);
});

describe('itération 16 — axe du cou sous la tête (torso.neckLean)', () => {
  const axis = (seed: number, arch: string, lean: number): { off: number; slope: number } => {
    const a = bodyHost(seed).a, st = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, a, { torso: { neckLean: lean } } as never).byId.get('neck')!.stations;
    return { off: st[0]!.c.z / a.h, slope: (st[0]!.c.z - st[st.length - 1]!.c.z) / a.h };
  };
  it('13 archétypes × hôtes 3 et 11 : sans correction le haut du cou est ≥ 0,08 h derrière le pivot de la tête et penche vers l\'arrière ; avec neckLean = 1 il est sous le pivot (< 0,005 h) et ne penche plus vers l\'arrière', () => {
    for (const seed of [3, 11]) for (const arch of Object.keys(ARCHETYPES)) {
      const b = axis(seed, arch, 0), a = axis(seed, arch, 1);
      expect(b.off, `${arch}/${seed} avant`).toBeGreaterThanOrEqual(0.08); expect(b.slope, `${arch}/${seed} pente avant`).toBeGreaterThan(0.02);
      expect(Math.abs(a.off), `${arch}/${seed} après`).toBeLessThan(0.005); expect(a.slope, `${arch}/${seed} pente après`).toBeLessThanOrEqual(0.001);
    }
  }, 120000);
  it('défaut inchangé : `neckLean` absent ≡ 0 (volumes identiques), et la base du cou ne bouge pas avec neckLean = 1', () => {
    const a = bodyHost(11).a, mk = (vp: object) => bodyVolumes((ARCHETYPES as Record<string, unknown>).adultMale as BodyInput, a, vp as never).byId.get('neck')!.stations;
    expect(JSON.stringify(mk({ torso: { neckLean: 0 } }))).toBe(JSON.stringify(mk({})));
    const s0 = mk({}), s1 = mk({ torso: { neckLean: 1 } });
    expect(s1[s1.length - 1]!.c.z).toBeCloseTo(s0[s0.length - 1]!.c.z, 6);
    expect(s1[0]!.c.z).not.toBeCloseTo(s0[0]!.c.z, 1);
  });
  // itération 18 : cas témoin changé (adultMale hôte 3 → toddler hôte 11). Avec la tête bien orientée (headYawFor), le crâne couvre le haut du cou de adultMale hôte 3 (2 px) ; le défaut reste mesuré à 23 px sur toddler hôte 11 (10 archétypes sur 13 de l'hôte 11 > 8 px, docs/BODY-JUNCTIONS-18.md §6).
  it('rendu de profil (toddler, hôte 11) : à raise 0,12 le bord plat dépasse sans correction, plus avec neckLean = 1', () => {
    const a = bodyHost(11).a, chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), rowMax = chinRow + Math.round(0.05 * a.h * T.scale * 3);
    const run = (lean: number): number => { const f = backFigure('toddler', 11, 90, '40 -10 300 330', 900, 0.12, { noHeadNeck: true, noClip: true, skinAnchor: true, neckTopFlat: 0, ...(lean ? { vol: { torso: { neckLean: lean } } } : {}) }); return neckTopExposure({ both: px(f.compose(true, true)), head: px(f.compose(false, true)), bg, rowMin: 0, rowMax }).maxRun; };
    expect(run(0)).toBeGreaterThan(NECK_TOP_RUN_MAX);
    expect(run(1)).toBeLessThanOrEqual(NECK_TOP_RUN_MAX);
  }, 240000);
});

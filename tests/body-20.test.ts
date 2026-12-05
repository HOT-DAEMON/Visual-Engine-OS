import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { NAPE_CUT_FROM_BACK_DEG, headCutFor, neckRaiseFor, neckTopFlatFor, yawFromFront } from '../src/body/head-back';
import { HEAD_BG, HEAD_DARK, HEAD_SKIN, baldNapeMask, classifyHead, maskRects, napeMask, open, spurMask } from '../src/body/head-mask';
import { bodyVolumes } from '../src/body/volume';
import { gbufferOf } from '../src/body/volume/pixel';
import { HEAD_CUT_MAX_H, headCutMeasure } from '../src/verify/head-cut';
import { NAPE_WIDTH_RATIO, neckAnchorProportions } from '../src/verify/neck-proportions';
import { neckInterior } from '../src/verify/neck-interior';
import type { Raster } from '../src/verify/neck-top';
import { STYLE_GAP_MAX, layerStyle, styleCoherence } from '../src/verify/style-coherence';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number], VB = '40 -10 300 330', T1 = 280_000;
const rast = (svg: string): Raster => { const r = new Resvg(svg).render(); return { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }; };
const mk = (w: number, h: number, fn: (x: number, y: number) => [number, number, number] | null): Raster => { const rgba = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y) ?? bg, i = (y * w + x) * 4; rgba[i] = c[0]; rgba[i + 1] = c[1]; rgba[i + 2] = c[2]; rgba[i + 3] = 255; } return { w, h, rgba }; };
const fill = (w: number, h: number, fn: (x: number, y: number) => number): Uint8Array => { const a = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = fn(x, y); return a; };
const input = (a: string): BodyInput => (ARCHETYPES as Record<string, unknown>)[a] as BodyInput;
const figure = (seed: number, yaw: number, extra: object = {}) => backFigure('adultMale', seed, yaw, VB, 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } }, neckForward: 'auto', ...extra } as never);

describe('itération 20 — politique de coupe et neckTopFlat automatique', () => {
  it('yawFromFront : 0 de face, 90 de profil, 180 de dos, symétrique', () => {
    for (const [yaw, want] of [[0, 0], [45, 45], [90, 90], [135, 135], [180, 180], [-90, 90], [225, 135], [270, 90], [360, 0]] as Array<[number, number]>) expect(yawFromFront(yaw), `${yaw}°`).toBe(want);
  });
  it('headCutFor : tête entière jusqu\'à 150° exclu, masque de nuque de 150° à 210°, symétrique', () => {
    expect(NAPE_CUT_FROM_BACK_DEG).toBe(30);
    for (const yaw of [0, 45, 90, 135, 149, -135, 225]) expect(headCutFor(yaw), `${yaw}°`).toBe('none');
    for (const yaw of [150, 165, 180, 195, 210, -150]) expect(headCutFor(yaw), `${yaw}°`).toBe('nape');
  });
  it('neckTopFlatFor : 0 jusqu\'à 75°, 1 à partir de 90°, croissant et sans saut entre les deux (intérieur du cou mesuré visible dès 92°)', () => {
    expect(neckTopFlatFor(0)).toBe(0); expect(neckTopFlatFor(75)).toBe(0); expect(neckTopFlatFor(90)).toBe(1); expect(neckTopFlatFor(135)).toBe(1); expect(neckTopFlatFor(180)).toBe(1); expect(neckTopFlatFor(-135)).toBe(1);
    let prev = 0; for (let y = 75; y <= 90; y += 0.5) { const v = neckTopFlatFor(y); expect(v).toBeGreaterThanOrEqual(prev); expect(v - prev).toBeLessThan(0.12); prev = v; }
  });
});

describe('itération 20 — head-mask : classification, morphologie, masques (données synthétiques)', () => {
  it('classifyHead : avec la peau de l\'hôte, des cheveux CHÂTAINS sont « sombres » (cheveux), pas de la peau ; sans la peau, la règle d\'origine les classe en peau (le défaut de l\'hôte 7)', () => {
    const skin: [number, number, number] = [225, 205, 195], chestnut: [number, number, number] = [130, 80, 40];
    const img = mk(3, 1, (x) => (x === 0 ? bg : x === 1 ? skin : chestnut));
    const px = { data: img.rgba, width: img.w, height: img.h }, withSkin = classifyHead(px, bg, 12, 90, skin), without = classifyHead(px, bg);
    expect(Array.from(withSkin)).toEqual([HEAD_BG, HEAD_SKIN, HEAD_DARK]);
    expect(Array.from(without)).toEqual([HEAD_BG, HEAD_SKIN, HEAD_SKIN]);
  });
  it('open : retire un trait de 3 px, garde un bloc de 20 px', () => {
    const m = fill(60, 60, (x, y) => ((x >= 5 && x < 25 && y >= 5 && y < 25) || (y === 40 && x >= 5 && x < 55) || (y >= 39 && y <= 41 && x >= 30 && x < 55) ? 1 : 0));
    const o = open(m, 60, 60, 3);
    expect(o[15 * 60 + 15]).toBe(1); expect(o[40 * 60 + 10]).toBe(0); expect(o[40 * 60 + 45]).toBe(0);
  });
  it('maskRects : la somme des aires des rectangles est le nombre de pixels du masque, sans chevauchement', () => {
    const m = fill(40, 30, (x, y) => ((x - 20) ** 2 + (y - 15) ** 2 < 100 || (x > 2 && x < 8 && y > 20) ? 1 : 0));
    const rs = maskRects(m, 40, 30, 5); let area = 0, ones = 0; const cover = new Uint8Array(40 * 30);
    for (const [x, y, w, h] of rs) { area += w * h; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) cover[j * 40 + i] = cover[j * 40 + i]! + 1; }
    for (let y = 5; y < 30; y++) for (let x = 0; x < 40; x++) ones += m[y * 40 + x]!;
    expect(area).toBe(ones); expect(Math.max(...cover)).toBe(1);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 40; x++) expect(cover[y * 40 + x]).toBe(0);
  });
  it('napeMask (cheveux) : garde la queue de cheveux sous la ligne de coupe, retire les triangles de peau latéraux, garde la nuque dans la colonne du cou et retire la peau sous la ligne', () => {
    const w = 100, h = 100, cls = fill(w, h, (x, y) => {
      if (y < 60 && x >= 20 && x < 80) return HEAD_DARK;               // dôme de cheveux
      if (y >= 60 && y < 90 && x >= 22 && x < 35) return HEAD_DARK;    // queue de cheveux (13 px de large)
      if (y >= 55 && y < 70 && ((x >= 10 && x < 20) || (x >= 80 && x < 90))) return HEAD_SKIN; // triangles de mâchoire
      if (y >= 60 && y < 80 && x >= 40 && x < 60) return HEAD_SKIN;     // nuque et peau sous la ligne
      if (y === 65 && x >= 10 && x < 20) return HEAD_DARK;             // fin contour sur les triangles
      return HEAD_BG;
    });
    const nm = napeMask(cls, w, h, { clipRow: 70, cx: 50, neckHalf: 12 });
    const k = (x: number, y: number) => nm.keep[y * w + x];
    expect(nm.bald).toBe(false);
    expect(k(28, 85), 'queue de cheveux sous la ligne de coupe').toBe(1);
    expect(k(50, 30), 'dôme').toBe(1);
    expect(k(15, 58), 'triangle de peau').toBe(0); expect(k(85, 62)).toBe(0);
    expect(k(15, 65), 'contour fin sur le triangle').toBe(0);
    expect(k(50, 66), 'nuque dans la colonne du cou').toBe(1);
    expect(k(50, 75), 'peau sous la ligne de coupe').toBe(0);
  });
  it('baldNapeMask (crâne nu) : repère = oreille intérieure ; la peau latérale est coupée en courbe en S, la nuque est gardée, un trait de raccord est produit', () => {
    const w = 100, h = 100, cls = fill(w, h, (x, y) => ((x >= 14 && x < 17 && y >= 30 && y < 45) ? HEAD_DARK : (y < 80 && x >= 10 && x < 90 ? HEAD_SKIN : HEAD_BG)));
    const nm = napeMask(cls, w, h, { clipRow: 70, cx: 50, neckHalf: 12 });
    expect(nm.bald).toBe(true);
    expect(nm.yBand, 'bas de l\'oreille (rangée 44) + 2').toBe(46);
    expect(nm.keep[60 * w + 50], 'colonne du cou').toBe(1);
    expect(nm.keep[60 * w + 12], 'peau latérale loin du cou').toBe(0);
    const mid = nm.keep[58 * w + 66]; // d = 16 − 12 = 4 sur un empan de 12 : la courbe est entre les deux extrêmes
    expect([0, 1]).toContain(mid);
    expect(nm.edges.length).toBeGreaterThan(0);
    const direct = baldNapeMask(cls, w, h, { clipRow: 70, cx: 50, neckHalf: 12 });
    expect(Array.from(direct.keep)).toEqual(Array.from(nm.keep));
  });
  it('spurMask : retire la pointe de contour qui pend sous la peau, garde un bloc de cheveux épais ; null quand rien ne dépasse', () => {
    const w = 100, h = 100, cls = fill(w, h, (x, y) => {
      if (y >= 10 && y < 50 && x >= 10 && x < 90) return HEAD_SKIN;
      if (y >= 52 && y < 70 && x >= 10 && x < 40) return HEAD_DARK;   // cheveux épais
      if (y >= 50 && y < 70 && x >= 48 && x < 51) return HEAD_DARK;   // pointe de 3 px
      return HEAD_BG;
    });
    const sp = spurMask(cls, w, h, { tol: 5 })!;
    expect(sp).not.toBeNull(); expect(sp.removed).toBeGreaterThan(0);
    expect(sp.keep[65 * w + 49], 'pointe').toBe(0); expect(sp.keep[60 * w + 25], 'cheveux épais').toBe(1); expect(sp.keep[30 * w + 50], 'peau').toBe(1);
    const clean = fill(w, h, (x, y) => (y >= 10 && y < 50 && x >= 10 && x < 90 ? HEAD_SKIN : HEAD_BG));
    expect(spurMask(clean, w, h, { tol: 5 })).toBeNull();
  });
});

describe('itération 20 — couches de vérification (données synthétiques)', () => {
  it('headCutMeasure : un bord horizontal exposé est détecté, un bord posé sur le corps ou courbe ne l\'est pas', () => {
    const slab = (x: number, y: number) => (x >= 20 && x < 80 && y >= 10 && y < 50 ? ([180, 110, 90] as [number, number, number]) : null);
    const empty = mk(100, 100, () => null), under = mk(100, 100, (x, y) => (x >= 20 && x < 80 && y >= 50 ? ([160, 90, 80] as [number, number, number]) : null));
    const cut = headCutMeasure(mk(100, 100, slab), empty, bg, 300);
    expect(cut.longestRun).toBe(60); expect(cut.runH).toBeCloseTo(0.2, 6); expect(cut.ok).toBe(false);
    expect(headCutMeasure(mk(100, 100, slab), under, bg, 300).longestRun, 'posé sur le cou').toBe(0);
    const ellipse = mk(100, 100, (x, y) => (((x - 50) / 30) ** 2 + ((y - 30) / 20) ** 2 < 1 ? ([180, 110, 90] as [number, number, number]) : null));
    const m = headCutMeasure(ellipse, empty, bg, 300); expect(m.runH).toBeLessThan(HEAD_CUT_MAX_H); expect(m.ok).toBe(true);
  });
  it('layerStyle / styleCoherence : un contour sombre de 4 px est vu (fraction > 0,9, épaisseur 3 à 5), son absence donne 0 ; l\'écart tête / corps dépasse le seuil sans contour', () => {
    const ink: [number, number, number] = [46, 26, 21], skin: [number, number, number] = [180, 110, 90];
    const inBox = (x: number, y: number) => x >= 15 && x < 45 && y >= 15 && y < 45, border = (x: number, y: number) => inBox(x, y) && (x < 19 || x >= 41 || y < 19 || y >= 41);
    const outlined = layerStyle(mk(60, 60, (x, y) => (inBox(x, y) ? (border(x, y) ? ink : skin) : null)), bg), bare = layerStyle(mk(60, 60, (x, y) => (inBox(x, y) ? skin : null)), bg);
    expect(outlined.outlineFraction).toBeGreaterThan(0.9); expect(outlined.outlineWidth).toBeGreaterThanOrEqual(3); expect(outlined.outlineWidth).toBeLessThanOrEqual(5);
    expect(bare.outlineFraction).toBe(0);
    expect(styleCoherence(outlined, bare).ok).toBe(false); expect(styleCoherence(outlined, bare).styleGap).toBeGreaterThan(STYLE_GAP_MAX);
    expect(styleCoherence(outlined, outlined).ok).toBe(true);
  });
  it('un ombrage rouge sombre du corps n\'est pas pris pour un contour (chroma)', () => {
    const red: [number, number, number] = [85, 20, 20], skin: [number, number, number] = [180, 110, 90];
    const inBox = (x: number, y: number) => x >= 15 && x < 45 && y >= 15 && y < 45;
    expect(layerStyle(mk(60, 60, (x, y) => (inBox(x, y) ? ((x < 19 || x >= 41 || y < 19 || y >= 41) ? red : skin) : null)), bg).outlineFraction).toBe(0);
  });
  it('neckAnchorProportions : les 5 hôtes mesurés sont dans les bandes ; un cou écrasé, étiré, trop fin ou trop large est refusé (témoins négatifs)', () => {
    for (const s of [1, 3, 7, 13, 42]) expect(neckAnchorProportions(bodyHost(s).a).ok, `hôte ${s}`).toBe(true);
    const a = bodyHost(3).a;
    expect(neckAnchorProportions({ ...a, baseY: a.chinY + 0.04 * a.h }).ok, 'cou écrasé').toBe(false);
    expect(neckAnchorProportions({ ...a, baseY: a.chinY + 0.6 * a.h }).ok, 'cou étiré').toBe(false);
    expect(neckAnchorProportions({ ...a, baseHalf: 0.05 * a.h }).ok, 'cou trop fin').toBe(false);
    expect(neckAnchorProportions({ ...a, baseHalf: 0.45 * a.h }).ok, 'cou trop large').toBe(false);
    expect(NAPE_WIDTH_RATIO.min).toBeLessThan(NAPE_WIDTH_RATIO.max);
  });
});

describe('itération 20 — sur images : tête entière, nuque propre, style cohérent', () => {
  const hPxOf = (seed: number): number => bodyHost(seed).a.h * 0.27 * (900 / 300);
  const cutOf = (f: ReturnType<typeof figure>, seed: number) => headCutMeasure(rast(f.compose(false, true)), rast(f.compose(true, false)), bg, hPxOf(seed));
  it('90° (adultMale, hôte 3) : par défaut la tête est entière (suite exposée ≤ seuil) ; avec l\'ancienne coupe plate elle est tranchée (> seuil, témoin négatif)', () => {
    const good = figure(3, 90), old = figure(3, 90, { headCut: 'flat', bodyOutline: 0 });
    expect(good.cut).toBe('none'); expect(old.cut).toBe('flat');
    expect(cutOf(good, 3).ok).toBe(true); expect(cutOf(old, 3).runH).toBeGreaterThan(HEAD_CUT_MAX_H);
  }, T1);
  it('180° : masque de nuque par défaut sur 3 hôtes (cheveux sombres, cheveux châtains, crâne nu) ; la tête chauve produit le trait de raccord, pas les autres', () => {
    for (const [seed, bald] of [[3, false], [7, false], [42, true]] as Array<[number, boolean]>) {
      const f = figure(seed, 180);
      expect(f.cut, `hôte ${seed}`).toBe('nape');
      expect(cutOf(f, seed).ok, `hôte ${seed}`).toBe(true);
      expect(f.compose(false, true).includes('<polyline'), `trait de raccord hôte ${seed}`).toBe(bald);
    }
  }, T1);
  it('style : l\'écart tête / corps est sous le seuil par défaut à 90° et 180° ; sans contour de corps il le dépasse (témoin négatif)', () => {
    for (const yaw of [90, 180]) {
      const f = figure(3, yaw), g = figure(3, yaw, { bodyOutline: 0 }), head = layerStyle(rast(f.compose(false, true)), bg);
      expect(styleCoherence(head, layerStyle(rast(f.compose(true, false)), bg)).ok, `${yaw}° défaut`).toBe(true);
      expect(styleCoherence(head, layerStyle(rast(g.compose(true, false)), bg)).ok, `${yaw}° sans contour`).toBe(false);
    }
  }, T1);
  it('intérieur du cou : zéro pixel avec neckTopFlat automatique à 80°, 100°, 120° et 135° ; > 0 sans l\'option à partir de 100° (témoin négatif)', () => {
    const ni = (yaw: number, flat: number) => { const H = bodyHost(3), aB = { ...H.a, chinY: H.a.chinY - neckRaiseFor(yaw) * H.a.h }, set = bodyVolumes(input('adultMale'), aB, { torso: { neckLean: 1, neckTopFlat: flat } } as never); return neckInterior(gbufferOf(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'ni' } as never)); };
    for (const yaw of [80, 100, 120, 135]) { expect(ni(yaw, neckTopFlatFor(yaw)).interior, `${yaw}° auto`).toBe(0); if (yaw >= 100) expect(ni(yaw, 0).interior, `${yaw}° sans`).toBeGreaterThan(0); }
  }, T1);
});

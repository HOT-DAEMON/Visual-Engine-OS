import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES } from '../src/body';
import { COLLAR_PINCH_MAX, COLLAR_STEP_MAX, collarChecks, collarMeasure, neckOnsetU } from '../src/verify/body-12';
import type { BackFigureProbe } from '../src/verify/body-11-head';
import { BG } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const cache = new Map<string, BackFigureProbe>();
const probe = (n: string): BackFigureProbe => { let p = cache.get(n); if (!p) { const f = backFigure(n, 11, 180, '40 -10 300 330', 900, 0.12), r = new Resvg(f.svg).render(); p = { img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 190 }; cache.set(n, p); } return p; };
/** Silhouette synthétique : largeur(y) en px, centrée ; sujet blanc sur fond noir. */
const synth = (width: (y: number) => number): BackFigureProbe => { const w = 400, h = 400, rgba = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) { const half = Math.round(width(y) / 2); for (let x = 0; x < w; x++) { const i = 4 * (y * w + x), on = Math.abs(x - 200) < half; rgba[i] = rgba[i + 1] = rgba[i + 2] = on ? 255 : 0; rgba[i + 3] = 255; } } return { img: { w, h, rgba }, bg: [0, 0, 0], pxPerUnit: 3, originY: 0, clipY: 10, cx: 200 }; };

describe('itération 12 — raccord cou/épaules de dos (silhouette)', () => {
  it.each(Object.keys(ARCHETYPES))('%s : ni pincement ni marche entre le cou et l\'épaule', (n) => {
    const bad = collarChecks(probe(n)).filter((c) => !c.ok);
    expect(bad.map((c) => `${c.id}: ${c.detail}`)).toEqual([]);
  }, 60000);
  it('négatif synthétique : une silhouette qui se resserre sous le cou échoue neck.geo.shoulder-no-pinch', () => {
    const m = collarMeasure(synth((y) => (y < 100 ? 100 : y < 130 ? 80 : 80 + (y - 130))));
    expect(m.pinch).toBeGreaterThan(COLLAR_PINCH_MAX);
    expect(collarChecks(synth((y) => (y < 100 ? 100 : 80))).find((c) => c.id === 'neck.geo.shoulder-no-pinch')!.ok).toBe(false);
  });
  it('négatif synthétique : un saut de largeur d\'une ligne à l\'autre (col carré) échoue neck.sty.no-collar-step', () => {
    const c = collarChecks(synth((y) => (y < 120 ? 100 : 135))).find((x) => x.id === 'neck.sty.no-collar-step')!;
    expect(c.ok).toBe(false);
    expect(collarMeasure(synth((y) => (y < 120 ? 100 : 135))).step).toBeGreaterThan(COLLAR_STEP_MAX);
  });
  it('positif synthétique : un cou qui s\'évase d\'un pixel par ligne passe les deux contrôles', () => {
    expect(collarChecks(synth((y) => (y < 100 ? 100 : 100 + (y - 100)))).every((c) => c.ok)).toBe(true);
  });
  it('le cou de dos est celui de l\'hôte : début d\'élargissement (+25 %) identique (≤ 1 u d\'écart) pour les 13 archétypes', () => {
    const v = Object.keys(ARCHETYPES).map((n) => neckOnsetU(probe(n), 0.25));
    expect(Math.max(...v) - Math.min(...v)).toBeLessThanOrEqual(1);
  }, 60000);
});

/** Itération 14 : pincement et marche (critère de l'itération 12) pour une liste de cas. Usage : tsx collar-numbers.ts  (écrit une ligne JSON par cas) */
import { Resvg } from '@resvg/resvg-js';
import { COLLAR_PINCH_MAX, COLLAR_STEP_MAX, collarMeasure } from '../../src/verify/body-12';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const cases: Array<[string, number, Record<string, unknown>, string]> = JSON.parse(process.argv[2] ?? '[]');
for (const [arch, seed, neg, label] of cases) {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 0.12, neg as never), r = new Resvg(f.svg).render();
  const m = collarMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 0 });
  console.log(JSON.stringify({ label, arch, seed, neckW_u: +(m.neckW / 3).toFixed(1), pinch_pct: +(100 * m.pinch).toFixed(1), step_pct: +(100 * m.step).toFixed(1), okPinch: m.pinch <= COLLAR_PINCH_MAX, okStep: m.step <= COLLAR_STEP_MAX }));
}

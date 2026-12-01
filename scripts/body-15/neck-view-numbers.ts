/** Itération 15 : mesures du cou sur les vues non dorsales pour une liste de cas. Usage : tsx neck-view-numbers.ts '[["arch",seed,yaw,"label",{neg}],…]' (une ligne JSON par cas ; `neg` = options de backFigure ; raise via neg.raise) */
import { Resvg } from '@resvg/resvg-js';
import { BG, bodyHost } from '../lib/body-host';
import { T, backFigure } from '../lib/figure-back';
import { NECK_ROW_STEP_MAX, neckViewMeasure } from '../../src/verify/neck-view';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const cases: Array<[string, number, number, string, Record<string, unknown> & { raise?: number }]> = JSON.parse(process.argv[2] ?? '[]');
for (const [arch, seed, yaw, label, neg] of cases) {
  const { raise = 0, ...o } = neg, f = backFigure(arch, seed, yaw, '40 -10 300 330', 900, raise, o as never), r = new Resvg(f.svg).render(), a = bodyHost(seed).a;
  const chinRow = Math.round((T.y + T.scale * a.chinY + 10) * 3), zoneRows = Math.round(0.10 * a.h * T.scale * 3);
  const m = neckViewMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, chinRow, zoneRows, bandHalf: 60 });
  console.log(JSON.stringify({ label, arch, seed, yaw, chinRow, zoneRows, rowStep: +m.rowStep.toFixed(1), chinWidthPx: m.chinWidth, okStep: m.rowStep <= NECK_ROW_STEP_MAX }));
}

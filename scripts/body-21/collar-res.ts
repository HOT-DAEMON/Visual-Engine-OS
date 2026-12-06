/** Itération 21 : marge du critère de marche du col (itération 14) à 2 résolutions. Usage : tsx collar-res.ts '[archétypes]' hôte [sans neckFlare 0|1]. Sortie : une ligne JSON par archétype et résolution (1400 px / 900 px de large = 3 px/unité ; 2800 px / 1800 px = 6 px/unité). */
import { Resvg } from '@resvg/resvg-js';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
import { COLLAR_PINCH_MAX, COLLAR_STEP_MAX, collarMeasure } from '../../src/verify/body-12';
const archs: string[] = JSON.parse(process.argv[2] ?? '["adultMale"]'), seed = Number(process.argv[3] ?? '7'), hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
for (const arch of archs) for (const [hp, w] of [[1400, 900], [2800, 1800]] as const) {
  const t0 = Date.now(), f = backFigure(arch, seed, 180, '40 -10 300 330', w, 0.12, { heightPx: hp }), r = new Resvg(f.svg).render(), m = collarMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: w / 300, originY: -10, clipY: f.clipY, cx: 0 });
  console.log(JSON.stringify({ arch, seed, heightPx: hp, ppu: w / 300, stepPct: +(100 * m.step).toFixed(2), pinchPct: +(100 * m.pinch).toFixed(2), neckW: m.neckW, stepOk: m.step <= COLLAR_STEP_MAX, pinchOk: m.pinch <= COLLAR_PINCH_MAX, ms: Date.now() - t0 }));
}

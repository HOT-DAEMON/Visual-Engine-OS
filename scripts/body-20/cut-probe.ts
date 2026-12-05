/** Itération 20 : mesure `headCutMeasure` (plus longue suite horizontale de bord exposé, en h). Usage : tsx cut-probe.ts <headCut auto|flat|none> <arch> <graine> <lacet…> — une ligne JSON par cas. */
import { Resvg } from '@resvg/resvg-js';
import { backFigure, T } from '../lib/figure-back';
import { BG, bodyHost } from '../lib/body-host';
import { headCutMeasure } from '../../src/verify/head-cut';
const [cut = 'auto', arch = 'adultMale', seedS = '3', ...yaws] = process.argv.slice(2);
const bg = [1, 3, 5].map((q) => parseInt(BG.slice(q, q + 2), 16)) as [number, number, number], VB = '40 -10 300 330', hPx = bodyHost(Number(seedS)).a.h * T.scale * (900 / 300);
const rd = (svg: string) => { const q = new Resvg(svg).render(); return { w: q.width, h: q.height, rgba: q.pixels as unknown as Uint8ClampedArray }; };
for (const y of (yaws.length ? yaws : ['45', '90', '135', '180']).map(Number)) {
  const f = backFigure(arch, Number(seedS), y, VB, 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } }, neckForward: 'auto', headCut: cut as never });
  const m = headCutMeasure(rd(f.compose(false, true)), rd(f.compose(true, false)), bg, hPx);
  console.log(JSON.stringify({ cut, arch, seed: Number(seedS), yaw: y, resolved: f.cut, runH: +m.runH.toFixed(3), row: m.row, ok: m.ok }));
}

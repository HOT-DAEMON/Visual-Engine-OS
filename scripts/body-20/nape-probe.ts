/** Itération 20 : rapport largeur du cou / largeur de la tête de dos (`napeWidthRatio`) et proportions d'ancre. Usage : tsx nape-probe.ts <arch> <lacet> <graine…> */
import { Resvg } from '@resvg/resvg-js';
import { backFigure, T } from '../lib/figure-back';
import { BG, bodyHost } from '../lib/body-host';
import { napeWidthRatio, neckAnchorProportions } from '../../src/verify/neck-proportions';
const [arch = 'adultMale', yawS = '180', ...seeds] = process.argv.slice(2), yaw = Number(yawS), kx = 900 / 300;
const bg = [1, 3, 5].map((q) => parseInt(BG.slice(q, q + 2), 16)) as [number, number, number];
const rd = (svg: string) => { const q = new Resvg(svg).render(); return { w: q.width, h: q.height, rgba: q.pixels as unknown as Uint8ClampedArray }; };
for (const s of seeds.map(Number)) {
  const H = bodyHost(s), f = backFigure(arch, s, yaw, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } }, neckForward: 'auto' });
  const row = Math.round((f.seamY + 10) * kx) + 4, cx = Math.round((T.x - 40) * kx), n = napeWidthRatio(rd(f.compose(false, true)), rd(f.compose(true, false)), bg, row, cx), p = neckAnchorProportions(H.a);
  console.log(JSON.stringify({ seed: s, yaw, ratio: +n.ratio.toFixed(3), neckPx: n.neckPx, headPx: n.headPx, nOk: n.ok, lengthH: +p.lengthH.toFixed(3), widthH: +p.widthH.toFixed(3), pOk: p.ok }));
}

/** Itération 20 : écart de style tête / corps (fraction de silhouette à contour sombre). Usage : tsx style-probe.ts <arch> <graine> <lacet…> */
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
import { BG } from '../lib/body-host';
import { layerStyle, styleCoherence } from '../../src/verify/style-coherence';
const [arch = 'adultMale', seedS = '3', ...yaws] = process.argv.slice(2);
const bg = [1, 3, 5].map((q) => parseInt(BG.slice(q, q + 2), 16)) as [number, number, number];
for (const y of (yaws.length ? yaws : ['90', '180']).map(Number)) {
  const f = backFigure(arch, Number(seedS), y, '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } }, neckForward: 'auto', ...(process.env.BO === '0' ? { bodyOutline: 0 } : {}) });
  const rd = (svg: string) => { const q = new Resvg(svg).render(); return { w: q.width, h: q.height, rgba: q.pixels as unknown as Uint8ClampedArray }; };
  const c = styleCoherence(layerStyle(rd(f.compose(false, true)), bg), layerStyle(rd(f.compose(true, false)), bg));
  console.log(JSON.stringify({ bodyOutline: process.env.BO === '0' ? 0 : 'défaut', arch, yaw: y, headFrac: +c.head.outlineFraction.toFixed(3), headW: c.head.outlineWidth, bodyFrac: +c.body.outlineFraction.toFixed(3), bodyW: c.body.outlineWidth, gap: +c.styleGap.toFixed(3), ok: c.ok }));
}

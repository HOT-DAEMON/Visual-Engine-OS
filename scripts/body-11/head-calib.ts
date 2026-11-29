import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES } from '../../src/body';
import { headBackChecks } from '../../src/verify/body-11-head';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
const only = process.argv.slice(2), hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
for (const n of (only.length ? only : Object.keys(ARCHETYPES))) {
  const f = backFigure(n, 11, 180, '40 -10 300 330', 900), r = new Resvg(f.svg).render(), img = { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray };
  for (const c of headBackChecks({ img, bg, pxPerUnit: 900 / 300, originY: -10, clipY: f.clipY, cx: 190 })) console.log(n.padEnd(13), c.ok ? 'OK' : 'KO', c.id.padEnd(30), c.detail.slice(0, 100));
}

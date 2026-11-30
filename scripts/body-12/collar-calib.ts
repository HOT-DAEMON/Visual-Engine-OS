/** Calibrage des mesures de raccord cou/épaule vu de dos : pincement (la largeur diminue en descendant) et marche (saut de largeur sur 2 unités), pour les 13 archétypes. */
import { Resvg } from '@resvg/resvg-js';
import { ARCHETYPES } from '../../src/body';
import { BG } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
import { collarMeasure } from '../../src/verify/body-12';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
for (const n of Object.keys(ARCHETYPES)) {
  const f = backFigure(n, 11, 180, '40 -10 300 330', 900, 0.12), r = new Resvg(f.svg).render(), ppu = 3;
  const m = collarMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: ppu, originY: -10, clipY: f.clipY, cx: 0 });
  console.log(n.padEnd(13), 'cou', m.neckW, 'px · pincement', (100 * m.pinch).toFixed(1), '% · marche', (100 * m.step).toFixed(1), '% · épaule atteinte à', m.reachU.toFixed(0), 'u sous la coupe');
}

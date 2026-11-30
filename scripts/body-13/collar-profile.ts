import { Resvg } from '@resvg/resvg-js';
import { BG, bodyHost } from '../lib/body-host';
import { backFigure } from '../lib/figure-back';
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const sd of [11, 7, 3]) {
  const H = bodyHost(sd), f = backFigure('adultMale', sd, 180, '40 -10 300 330', 900, 0.12), r = new Resvg(f.svg).render(), d = r.pixels, W = r.width;
  const fg = (x: number, y: number): boolean => { const i = 4 * (y * W + x); return Math.abs(d[i]! - bg[0]!) + Math.abs(d[i + 1]! - bg[1]!) + Math.abs(d[i + 2]! - bg[2]!) > 30; };
  const w = (y: number): number => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (fg(x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : b - a + 1; };
  const rc = Math.round((f.clipY + 10) * 3), hpx = H.a.h * 0.27 * 3, row: number[] = [];
  for (let u = 6; u <= 60; u += 3) row.push(w(rc + u * 3));
  console.log('seed', sd, 'h_px', hpx.toFixed(0), 'cou', row[0], 'px =', (row[0]! / hpx).toFixed(3), 'h ; largeurs/h tous les 3 u :', row.map((v) => (v / hpx).toFixed(2)).join(' '));
}

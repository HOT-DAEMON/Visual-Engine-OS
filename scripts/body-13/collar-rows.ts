/** Itération 13 : largeur de silhouette ligne par ligne autour du raccord du col, avec les rangées des clés du tronc (yt0, yt, base, yk). Usage : tsx collar-rows.ts <graine> <archétype> */
import { Resvg } from '@resvg/resvg-js';
import { BG, bodyHost } from '../lib/body-host';
import { backFigure, T } from '../lib/figure-back';
const [sdS = '7', n = 'baby'] = process.argv.slice(2), sd = Number(sdS), H = bodyHost(sd), hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const f = backFigure(n, sd, 180, '40 -10 300 330', 900, 0.12), r = new Resvg(f.svg).render(), d = r.pixels, W = r.width, h = H.a.h;
const fg = (x: number, y: number): boolean => { const i = 4 * (y * W + x); return Math.abs(d[i]! - bg[0]!) + Math.abs(d[i + 1]! - bg[1]!) + Math.abs(d[i + 2]! - bg[2]!) > 30; };
const w = (y: number): number => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (fg(x, y)) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : b - a + 1; };
const row = (by: number): number => Math.round((T.y + T.scale * by + 10) * 3), rc = row(f.clipY / T.scale * 0 + 0) * 0 + Math.round((f.clipY + 10) * 3);
const keys: Record<string, number> = { yt0: H.a.baseY - 0.11 * h, yt: H.a.baseY - 0.06 * h, base: H.a.baseY };
console.log('graine', sd, n, 'clip row', rc, 'clés (rangée image) :', Object.entries(keys).map(([k, v]) => `${k}=${row(v)}`).join(' '));
let prev = 0; const out: string[] = [];
for (let y = rc + 18; y < rc + 150; y++) { const v = w(y); out.push(`${y}:${v}${v - prev >= 6 ? '*' : ''}`); prev = v; }
console.log(out.join(' '));

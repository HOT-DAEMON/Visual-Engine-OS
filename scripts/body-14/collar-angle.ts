/** Itération 14 : profil d'angle du bord du col (alpha sous-pixel, fond transparent). Usage : tsx collar-angle.ts <archétype> <graine> [baseHalfScale] [yaw] */
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
import { BG } from '../lib/body-host';
const [arch = 'adultMale', seed = '11', bhs = '1', yaw = '180', flare = '1', dump = ''] = process.argv.slice(2);
const f = backFigure(arch, Number(seed), Number(yaw), '40 -10 300 330', 900, 0.12, { ...(bhs === '1' ? {} : { baseHalfScale: Number(bhs) }), ...(flare === '1' ? {} : { vol: { torso: { neckFlare: Number(flare) } } }) });
const svg = f.svg.replace(new RegExp(`<rect[^>]*fill="${BG}"[^>]*/>`), ''), r = new Resvg(svg).render(), ppu = 3, originY = -10, rgba = r.pixels;
const wSub = (y: number): number => { let s = 0; for (let x = 0; x < r.width; x++) s += rgba[(y * r.width + x) * 4 + 3]! / 255; return s; };
const rc = Math.round((f.clipY - originY) * ppu), y0 = rc + Math.round(6 * ppu), y1 = Math.min(r.height - 4, rc + Math.round(60 * ppu)), K = 3;
const W: number[] = []; for (let y = y0; y <= y1; y++) W.push(wSub(y));
import('node:fs').then((fs) => { if (dump) fs.writeFileSync(dump, JSON.stringify({ W, ppu })); });
const neckW = W[0]!; const ang: number[] = [];
for (let i = 0; i + K < W.length; i++) { const dx = (W[i + K]! - W[i]!) / 2, dy = K / ppu; ang.push((Math.atan2(dy, Math.max(1e-6, dx / ppu)) * 180) / Math.PI); }
const jump = ang.slice(1).map((a, i) => Math.abs(a - ang[i]!));
console.log(`${arch} graine ${seed} cou×${bhs} yaw ${yaw} : largeur cou ${(neckW / ppu).toFixed(1)} u ; angle du bord min ${Math.min(...ang).toFixed(1)}° (rang ${ang.indexOf(Math.min(...ang))}) ; plus grand saut d'angle entre fenêtres voisines ${Math.max(...jump).toFixed(1)}°`);
console.log('largeurs (u):', W.filter((_, i) => i % 6 === 0).map((v) => (v / ppu).toFixed(0)).join(' '));
console.log('angles (°)  :', ang.filter((_, i) => i % 6 === 0).map((v) => v.toFixed(0)).join(' '));

/** Itération 20 : calibre la classification des pixels de la couche tête (fond / cheveux / contour / peau). Usage : tsx calib-head-colors.ts <arch> <graine> <lacet> */
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
import { BG } from '../lib/body-host';
const [arch = 'adultMale', seedS = '3', yawS = '180'] = process.argv.slice(2);
const f = backFigure(arch, Number(seedS), Number(yawS), '40 -10 300 330', 1200, 'auto', { noHeadNeck: true, noClip: true, neckTopFlat: 1, skinAnchor: 'seam', vol: { torso: { neckLean: 1 } } } as never);
const r = new Resvg(f.compose(false, true)).render(), p = r.pixels as unknown as Uint8Array, W = r.width, Hh = r.height;
const bg = [1, 3, 5].map((q) => parseInt(BG.slice(q, q + 2), 16));
const hist = new Map<string, number>();
for (let i = 0; i < W * Hh; i++) { const a = [p[i * 4]!, p[i * 4 + 1]!, p[i * 4 + 2]!]; if (Math.abs(a[0]! - bg[0]!) + Math.abs(a[1]! - bg[1]!) + Math.abs(a[2]! - bg[2]!) < 12) continue; const k = a.map((v) => Math.round(v / 24) * 24).join(','); hist.set(k, (hist.get(k) ?? 0) + 1); }
console.log('size', W, Hh, 'bg', bg.join(','));
console.log([...hist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, v]) => `${k}: ${v}`).join('\n'));

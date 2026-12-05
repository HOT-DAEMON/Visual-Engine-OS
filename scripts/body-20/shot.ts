/** Itération 20 : image de la figure (tête + corps) avec les RÉGLAGES PAR DÉFAUT de `backFigure` (découpe et `neckTopFlat` automatiques). Usage : tsx shot.ts <arch> <graine> <lacet> <sortie.png> [viewBox] [headCut auto|flat|none|nape] [neckTopFlat auto|0..1] [bodyOutline 0|1.2…] */
import { writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '3', yawS = '135', out = '/tmp/s.png', vb = '40 -10 300 330', cut = 'auto', flat = 'auto', ol = 'auto'] = process.argv.slice(2);
const t0 = Date.now();
const f = backFigure(arch, Number(seed), Number(yawS), vb, 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } }, neckForward: 'auto', headCut: cut as never, neckTopFlat: flat === 'auto' ? 'auto' : Number(flat), bodyOutline: ol === 'auto' ? undefined : Number(ol), ...(process.env.KEEP_SPURS ? { keepSpurs: true } : {}) });
writeFileSync(out, backPng(f)); console.log(JSON.stringify({ arch, seed, yaw: Number(yawS), cut: f.cut, neckTopFlat: f.neckTopFlat, ms: Date.now() - t0 }));

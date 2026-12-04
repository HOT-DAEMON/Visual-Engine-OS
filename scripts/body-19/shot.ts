/** Itération 19 : image de la figure (tête + corps). Usage : tsx shot.ts <arch> <graine> <lacet> <sortie.png> [viewBox] [skinAnchor 0|1|seam] [noHeadNeck 0|1] [neckForward nombre|auto|plumb|gap:<h>] [neckTopFlat 0..1] */
import { writeFileSync } from 'node:fs';
import { backPng, backFigure } from '../lib/figure-back';
const [arch = 'adultMale', seed = '3', yawS = '135', out = '/tmp/s.png', vb = '40 -10 300 330', anc = 'seam', nhn = '0', fwd = '0', flat = '1'] = process.argv.slice(2);
const f = backFigure(arch, Number(seed), Number(yawS), vb, 900, 'auto', { skinAnchor: anc === 'seam' ? 'seam' : anc === '1', vol: { torso: { neckLean: 1 } }, ...(nhn === '1' ? { noHeadNeck: true, noClip: true } : {}), neckTopFlat: Number(flat), neckForward: fwd === 'auto' || fwd === 'plumb' ? fwd : fwd.startsWith('gap:') ? { gapH: Number(fwd.slice(4)) } : Number(fwd) });
writeFileSync(out, backPng(f)); console.log(JSON.stringify({ arch, seed, yaw: Number(yawS), neckForward: +f.neckForward.toFixed(3), clipY: +f.clipY.toFixed(1) }));

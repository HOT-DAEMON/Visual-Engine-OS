/** Itération 20 : écrit les couches tête seule et corps seul (réglages par défaut). Usage : tsx layers-dump.ts <arch> <graine> <lacet> <préfixe> [neckTopFlat auto|0..1] */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
const [arch = 'adultMale', seed = '3', yawS = '90', pre = '/tmp/l', flat = 'auto'] = process.argv.slice(2);
const f = backFigure(arch, Number(seed), Number(yawS), '40 -10 300 330', 900, 'auto', { skinAnchor: 'seam', vol: { torso: { neckLean: 1 } }, neckForward: 'auto', neckTopFlat: flat === 'auto' ? 'auto' : Number(flat) });
writeFileSync(`${pre}-head.png`, new Resvg(f.compose(false, true)).render().asPng());
writeFileSync(`${pre}-body.png`, new Resvg(f.compose(true, false)).render().asPng());

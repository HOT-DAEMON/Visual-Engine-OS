/** Itération 16 : figure sous un angle donné, tête sans bloc de cou. Usage : tsx shot.ts <arch> <graine> <lacet> <raise> <sortie.png> <anchor 0|1> [viewBox] */
import { writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', yaw = '0', raise = '0.12', out = '/tmp/s16.png', anchor = '1', vb = '40 -10 300 330', lean = '0'] = process.argv.slice(2);
writeFileSync(out, backPng(backFigure(arch, Number(seed), Number(yaw), vb, 900, (raise === 'auto' ? 'auto' : Number(raise)), { noHeadNeck: true, noClip: true, ...(Number(lean) > 0 ? { vol: { torso: { neckLean: Number(lean) } } } : {}), ...(anchor === '1' ? { skinAnchor: true } : {}) })));
console.log('->', out);

/** Itération 15 : figure sous un angle donné, tête SANS bloc de cou, cou du corps remonté sous la tête. Usage : tsx noneck-shot.ts <arch> <graine> <yaw> <raise> <sortie.png> [viewBox] [clip|none] */
import { writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', yaw = '0', raise = '0.12', out = '/tmp/nn.png', vb = '40 -10 300 330', clip = 'none'] = process.argv.slice(2);
writeFileSync(out, backPng(backFigure(arch, Number(seed), Number(yaw), vb, 900, Number(raise), { noHeadNeck: true, ...(clip === 'none' ? { noClip: true } : { viewClip: Number(clip) }) })));
console.log('->', out);

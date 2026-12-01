/** Itération 14 : figure sous un angle donné sans coupe nucale. Usage : tsx view-shot.ts <arch> <graine> <yaw> <raise> <sortie.png> [viewBox] */
import { writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', yaw = '0', raise = '0', out = '/tmp/view.png', vb = '40 -10 300 330', clip = ''] = process.argv.slice(2);
writeFileSync(out, backPng(backFigure(arch, Number(seed), Number(yaw), vb, 900, Number(raise), clip === '' ? { noClip: true } : { viewClip: Number(clip) })));
console.log('->', out);

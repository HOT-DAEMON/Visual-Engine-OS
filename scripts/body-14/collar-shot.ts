/** Itération 14 : image du col de dos pour (archétype, graine, params volume) → PNG. Usage : tsx collar-shot.ts <arch> <graine> <sortie.png> [neckFlare] [yaw] [viewBox] */
import { writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '7', out = '/tmp/collar.png', flare = '1', yaw = '180', vb = '40 -10 300 330'] = process.argv.slice(2);
writeFileSync(out, backPng(backFigure(arch, Number(seed), Number(yaw), vb, 900, 0.12, flare === '1' ? {} : { vol: { torso: { neckFlare: Number(flare) } } })));
console.log('->', out);

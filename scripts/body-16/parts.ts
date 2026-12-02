/** Itération 16 : rend séparément le corps seul, la tête seule et la composition. Usage : tsx parts.ts <arch> <graine> <lacet> <raise> <préfixe> <anchor 0|1> [viewBox] */
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
const [arch = 'adultMale', seed = '3', yaw = '90', raise = '0.12', pre = '/tmp/p', anchor = '1', vb = '40 -10 300 330'] = process.argv.slice(2);
const f = backFigure(arch, Number(seed), Number(yaw), vb, 900, (raise === 'auto' ? 'auto' : Number(raise)), { noHeadNeck: true, noClip: true, ...(anchor === '1' ? { skinAnchor: true } : {}) });
for (const [k, b, h] of [['body', true, false], ['head', false, true], ['both', true, true]] as const) writeFileSync(`${pre}-${k}.png`, new Resvg(f.compose(b, h)).render().asPng());
console.log('->', pre);

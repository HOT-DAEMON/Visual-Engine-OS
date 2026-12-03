/** Itération 18 : figure entière (tête + corps) avec l'orientation corrigée. Usage : tsx fullfigure.ts <arch> <graine> <lacet> <sortie.png> [neckForward 0|auto|plumb|nombre] [tête fix|old] */
import { writeFileSync } from 'node:fs';
import { headYawFor } from '../../src/body/head-back';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', yawS = '90', out = '/tmp/ff.png', fwdS = '0', headS = 'fix'] = process.argv.slice(2), yaw = Number(yawS);
const f = backFigure(arch, Number(seed), yaw, '0 -10 380 760', 760, 'auto', { skinAnchor: true, vol: { torso: { neckLean: 1 } }, neckForward: fwdS === 'auto' || fwdS === 'plumb' ? fwdS : Number(fwdS), headYaw: headS === 'old' ? yaw : headYawFor(yaw) });
writeFileSync(out, backPng(f));
console.log(JSON.stringify({ arch, seed: Number(seed), yaw, headYaw: headS === 'old' ? yaw : headYawFor(yaw), neckForward: +f.neckForward.toFixed(3) }));

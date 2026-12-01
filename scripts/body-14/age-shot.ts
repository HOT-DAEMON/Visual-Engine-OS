/** Itération 14 : figure d'un archétype avec ou sans cou d'âge. Usage : tsx age-shot.ts <archétype> <on|off> <yaw> <sortie.png> [graine] — écrit aussi (baseY−chinY)/h sur la sortie standard. */
import { writeFileSync } from 'node:fs';
import { ARCHETYPES } from '../../src/body';
import { bodyHost } from '../lib/body-host';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'baby', mode = 'on', yawS = '180', out = '/tmp/age.png', seedS = '11'] = process.argv.slice(2);
const seed = Number(seedS), yaw = Number(yawS), age = (ARCHETYPES as Record<string, { age: number }>)[arch]!.age, ageNeck = mode === 'on' ? age : undefined;
const a = bodyHost(seed, ageNeck).a, back = yaw === 180;
writeFileSync(out, backPng(backFigure(arch, seed, yaw, '40 -10 300 330', 900, back ? 0.12 : 0, { ageNeck, ...(back ? {} : { viewClip: 0.01 }) })));
console.log(JSON.stringify({ arch, mode, yaw, ageYears: age, neckOverHead: +((a.baseY - a.chinY) / a.h).toFixed(3) }));

import { writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const [arch = 'adultMale', seed = '11', file = '/tmp/b11/fig-back.png', vb = '0 -10 380 760', w = '760'] = process.argv.slice(2);
const f = backFigure(arch, Number(seed), 180, vb, Number(w)); writeFileSync(file, backPng(f)); console.log('ok', file, 'clipY', f.clipY.toFixed(1), JSON.stringify(f.placement));

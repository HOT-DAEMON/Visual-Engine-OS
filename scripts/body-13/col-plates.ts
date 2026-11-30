/** Itération 13 : rendus de dos du col — hôte 11 (cou 0,40 h), hôte 7 (cou 0,31 h), cou-crayon sur l'hôte 11 (demi-largeur de base × 0,6, vraie géométrie). Usage : tsx col-plates.ts <dossier> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { backFigure, backPng } from '../lib/figure-back';
const out = process.argv[2] ?? '/tmp/b13/art'; mkdirSync(out, { recursive: true });
const shot = (name: string, sd: number, neg = {}): void => { writeFileSync(`${out}/${name}.png`, backPng(backFigure('adultMale', sd, 180, '40 -10 300 330', 700, 0.12, neg))); console.log('ok', name); };
shot('col-h11', 11); shot('col-h7', 7); shot('col-h11-crayon', 11, { baseHalfScale: 0.6 });

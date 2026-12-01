import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import type { RibbonProfile } from '../../src/hair-grammar/ribbon';
import { ribbonScene } from '../../src/hair-grammar/ribbon-scene';

/**
 * Rend un profil de rubans seul (scène de référence : papier blanc, gris mesurés) en PNG, à l'échelle de la cellule.
 * Usage : npx tsx scripts/hair-grammar/render-profile.ts <profil.json> <cellule.json> <sortie.png> [auto|bands|ribbons] [pixels-par-pixel-de-cellule=4]
 */
const [PROF, CELL, OUT, layers = 'ribbons', pxS = '4'] = process.argv.slice(2);
if (!PROF || !CELL || !OUT) throw new Error('usage : render-profile.ts <profil> <cellule> <sortie.png> [couches] [px]');
const P = JSON.parse(readFileSync(PROF, 'utf8')) as RibbonProfile;
const c = (JSON.parse(readFileSync(CELL, 'utf8')) as { crop: number[] }).crop as [number, number, number, number];
const w = c[2] - c[0]; const h = c[3] - c[1]; const px = Number(pxS);
const svg = ribbonScene(P, { w, h, px }, undefined, undefined, layers as 'auto' | 'bands' | 'ribbons');
writeFileSync(OUT, new Resvg(svg, { fitTo: { mode: 'width', value: w * px } }).render().asPng());
console.log(OUT, w * px, 'x', h * px);

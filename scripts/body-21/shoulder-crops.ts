/** Itération 21 : recadrages 5× des deux jonctions épaule / bras de dos, avec et sans contour du corps. Usage : tsx shoulder-crops.ts '[archétypes]' hôte '[contours]' dossier. Fichier : <dossier>/sh-<arch>-<hôte>-o<contour>.png (gauche | droite). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { backFigure } from '../lib/figure-back';
const archs: string[] = JSON.parse(process.argv[2] ?? '["child"]'), seed = Number(process.argv[3] ?? '7'), ols: number[] = JSON.parse(process.argv[4] ?? '[1.2,0]'), out = process.argv[5] ?? '/tmp/w/sh';
mkdirSync(out, { recursive: true });
for (const arch of archs) for (const ol of ols) {
  const f = backFigure(arch, seed, 180, '40 -10 300 330', 900, 'auto', { bodyOutline: ol, skinAnchor: 'seam', neckForward: 'auto', vol: { torso: { neckLean: 1 } } }), r = new Resvg(f.svg, { fitTo: { mode: 'width', value: 900 } }).render();
  writeFileSync(`${out}/full-${arch}-${seed}-o${ol}.png`, r.asPng());
}
console.log('ok');

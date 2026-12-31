import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { NOSE_FAMILY_NAMES } from '../../src/face/nose/grammar';
import { noseShot, sheet, specOf, volumeCase, type Img } from './kit';

/**
 * Différenciation DE FACE des familles : planche des 14 nez et mesure par paire (part des pixels du cadrage dont la luminance diffère de plus de 24/255).
 * N'utilise que l'API antérieure à la Priorité 3 : le même fichier tourne sur l'ancienne version pour la mesure « avant ».
 * Usage : `npx tsx scripts/nose-volume/artefacts-p3-face.ts <sortie.png>`.
 */
const out = process.argv[2] ?? 'artefacts/nez-p3/02-face-apres.png';
const cells: Img[] = NOSE_FAMILY_NAMES.map((f) => noseShot(specOf(volumeCase(f)), { res: 700, zoom: 2.4 }, 240, 340));
mkdirSync(out.slice(0, out.lastIndexOf('/')), { recursive: true });
const s = sheet([cells.slice(0, 7), cells.slice(7)]);
writeFileSync(out, encodePngRgba(s.w, s.h, s.rgba));

const lum = (c: Img, k: number): number => 0.299 * c.rgba[4 * k]! + 0.587 * c.rgba[4 * k + 1]! + 0.114 * c.rgba[4 * k + 2]!;
const pairs: { a: string; b: string; d: number }[] = [];
for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
  let n = 0;
  for (let k = 0; k < cells[i]!.w * cells[i]!.h; k++) if (Math.abs(lum(cells[i]!, k) - lum(cells[j]!, k)) > 24) n++;
  pairs.push({ a: NOSE_FAMILY_NAMES[i]!, b: NOSE_FAMILY_NAMES[j]!, d: (100 * n) / (cells[i]!.w * cells[i]!.h) });
}
pairs.sort((x, y) => x.d - y.d);
console.log(`paires ${pairs.length} ; moyenne ${(pairs.reduce((t, p) => t + p.d, 0) / pairs.length).toFixed(2)} % ; médiane ${pairs[pairs.length >> 1]!.d.toFixed(2)} %`);
console.log(`8 paires les plus proches : ${pairs.slice(0, 8).map((p) => `${p.a}/${p.b} ${p.d.toFixed(2)}`).join(' ; ')}`);

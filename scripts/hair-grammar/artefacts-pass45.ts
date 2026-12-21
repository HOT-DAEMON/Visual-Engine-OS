import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src/compile';
import type { GenFamily } from '../../src/hair-grammar/puff/generated';
import { genScene } from '../../src/verify/hair-depth-scene';

/**
 * Artefacts de la passe 45 : têtes entières + gros plans de la frange et d'un rideau, pour sleek (frange en panneaux de la réf. 04, rideaux à lames), bob (coupe franche de la 60 conservée, rideaux à lames) et wavybob (hors périmètre, doit rester identique).
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass45.ts <dossier>   puis `python3 scripts/hair-grammar/crop-pass45.py <dossier>` pour les gros plans (lancé sur la passe 44 puis sur la passe 45 pour la comparaison avant / après)
 */
const [dir] = process.argv.slice(2); if (!dir) throw new Error('usage : artefacts-pass45.ts <dossier>');
mkdirSync(dir, { recursive: true });
const png = (svg: string, crop: number[] | null, w: number): Buffer => new Resvg(crop ? svg.replace(/viewBox="[^"]*"/, `viewBox="${crop.join(' ')}"`).replace(/ width="[^"]*" height="[^"]*"/, '') : svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
const JOBS: [GenFamily, number[]][] = [['sleek', [1, 4, 7, 12]], ['bob', [1, 2]], ['wavybob', [1]]];
for (const [fam, seeds] of JOBS) for (const seed of seeds) {
  const sc = compileScene(genScene(fam, seed) as never); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  writeFileSync(`${dir}/${fam}-${seed}-grand.png`, png(sc.svg, null, 2580));   // 3 × ; recoupé en gros plans par crop-pass45.py (resvg plante sur un viewBox réduit à cause des filtres en userSpaceOnUse)
}
console.log('ok', dir);

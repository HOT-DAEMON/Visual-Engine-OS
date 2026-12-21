import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src/compile';
import type { GenFamily } from '../../src/hair-grammar/puff/generated';
import { genScene } from '../../src/verify/hair-depth-scene';

/**
 * Artefacts de la passe 46 : têtes ENTIÈRES des trois familles qui portent l'ourlet de nuque en lobes (carré, carré ondulé, long ondulé), une image par (famille, graine).
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass46.ts <dossier>
 * Lancé deux fois — sur le code de la passe 45 (git worktree de HEAD, pour « avant ») puis sur celui-ci (« après ») — puis `python3 scripts/hair-grammar/compare-pass46.py <avant> <après> <sortie>` assemble les planches et les gros plans de nuque.
 */
const [dir] = process.argv.slice(2); if (!dir) throw new Error('usage : artefacts-pass46.ts <dossier>');
mkdirSync(dir, { recursive: true });
const JOBS: [GenFamily, number[]][] = [['wavylong', [1, 2, 3, 5, 8]], ['wavybob', [1, 2, 4]], ['bob', [1, 2, 5]]];
for (const [fam, seeds] of JOBS) for (const seed of seeds) {
  const sc = compileScene(genScene(fam, seed) as never); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  writeFileSync(`${dir}/${fam}-${seed}.png`, new Resvg(sc.svg, { fitTo: { mode: 'width', value: 2580 } }).render().asPng());   // 3 × : le gros plan de nuque est recoupé dans l'image, resvg ne supporte pas un viewBox réduit avec ces filtres
}
console.log('ok', dir);

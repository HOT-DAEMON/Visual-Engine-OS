import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src/compile';
import type { GenFamily } from '../../src/hair-grammar/puff/generated';
import { checkHairDepth } from '../../src/verify/hair-depth';
import { genScene } from '../../src/verify/hair-depth-scene';

/**
 * Artefacts de la passe 44 : têtes entières et gros plans (frange / cou) des 9 familles générées.
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass44.ts <dossier> [report=1]   (lancé avant puis après la passe pour la comparaison ; `report=1` écrit aussi le rapport de profondeur)
 */
const [dir, rep] = process.argv.slice(2); if (!dir) throw new Error('usage : artefacts-pass44.ts <dossier> [report]');
mkdirSync(dir, { recursive: true });
const FAM: GenFamily[] = ['puff', 'twin', 'braid', 'buns', 'hime', 'sleek', 'bob', 'wavybob', 'wavylong'];
const png = (svg: string, crop: number[] | null, w: number): Buffer => new Resvg(crop ? svg.replace(/viewBox="[^"]*"/, `viewBox="${crop.join(' ')}"`).replace(/ width="[^"]*" height="[^"]*"/, '') : svg, { fitTo: { mode: 'width', value: w } }).render().asPng() as Buffer;
const lines: string[] = ['| famille | graine | hair-over-brow-lid | neck-front-visible | eye-core G | eye-core D |', '|---|---|---|---|---|---|'];
for (const fam of FAM) for (const seed of [1, 2]) {
  const scene = genScene(fam, seed); const sc = compileScene(scene as never); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  writeFileSync(`${dir}/${fam}-${seed}-tete.png`, png(sc.svg, null, 600));
  writeFileSync(`${dir}/${fam}-${seed}-visage.png`, png(sc.svg, [250, 250, 360, 460], 540));
  writeFileSync(`${dir}/${fam}-${seed}-cou.png`, png(sc.svg, [230, 560, 400, 420], 540));
  if (rep) { const c = checkHairDepth(scene as never); lines.push(`| ${fam} | ${seed} | ${c.map((x) => x.value.toFixed(3)).join(' | ')} |`); }
}
if (rep) writeFileSync(`${dir}/rapport-profondeur.md`, lines.join('\n') + '\n');
console.log('ok', dir);

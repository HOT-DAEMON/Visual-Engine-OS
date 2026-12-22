import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../../src/compile';
import { genScene } from '../../src/verify/hair-depth-scene';
import { sampleSweepHair } from '../../src/hair-grammar/sweep/spec';
import { verifySweep } from '../../src/hair-grammar/sweep/verify';

/** Artefacts de la passe 47 (famille « nappe balayée ») : têtes ENTIÈRES (8 graines, 4 teintes, 2 visages) et rapport de vérification. Usage : npx tsx scripts/hair-grammar/artefacts-pass47.ts [dossier] puis python3 scripts/hair-grammar/sheet-pass47.py [dossier]. */
const dir = process.argv[2] ?? 'artefacts/hair-pass47'; mkdirSync(dir, { recursive: true });
const render = (name: string, seed: number, color: string, face = 321): void => {
  const sc = compileScene(genScene('sweep', seed, color, face) as never); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  writeFileSync(`${dir}/${name}.png`, new Resvg(sc.svg, { fitTo: { mode: 'width', value: 1290 } }).render().asPng());
};
for (let s = 1; s <= 8; s++) render(`tete-graine-${s}`, s, '#bc4a1e');
for (const [n, c] of [['noir', '#2a1d18'], ['blond', '#c9a25e'], ['chatain', '#6b4226'], ['roux', '#bc4a1e']] as const) render(`teinte-${n}`, 1, c);
render('visage-900-graine-4', 4, '#bc4a1e', 900); render('visage-900-graine-8', 8, '#bc4a1e', 900);
const report = Array.from({ length: 200 }, (_, s) => verifySweep(sampleSweepHair(s)).map((i) => ({ graine: s, ...i }))).flat();
writeFileSync(`${dir}/verification-g-a-s.json`, JSON.stringify({ graines: 200, defauts: report }, null, 1));
console.log('ok', dir, report.length);

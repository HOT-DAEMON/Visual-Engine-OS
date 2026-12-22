import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { resolveAppearance } from '../../src/appearance';
import { compileScene } from '../../src/compile';
import { Appearance } from '../../src/schema';
import { genScene } from '../../src/verify/hair-depth-scene';
import { lacquerPalette, LQ } from '../../src/hair-grammar/repr/palette-lacquer';
import { sampleSweepHair } from '../../src/hair-grammar/sweep/spec';
import { verifySweep } from '../../src/hair-grammar/sweep/verify';
import { issuesOf, measure, renderShot } from './lib-render-verify';

/**
 * Artefacts de la passe 48 : têtes ENTIÈRES, teintes, visages, dégradé racine → pointe, rendus pour la confrontation à la réf. 05, rapport géométrie / anatomie / style / pixels.
 * Deux retouches d'ARTEFACT (pas du moteur) sur les visages tirés au sort : sourcils accordés à la teinte des cheveux (le module visage les tire au hasard, parfois roses ou gris) et pattes retirées (idem).
 * Usage : npx tsx scripts/hair-grammar/artefacts-pass48.ts [dossier] puis python3 scripts/hair-grammar/sheet-pass48.py [dossier].
 */
const dir = process.argv[2] ?? 'artefacts/hair-pass48'; mkdirSync(dir, { recursive: true });
const save = (name: string, png: Uint8Array): void => writeFileSync(`${dir}/${name}.png`, png);
const render = (name: string, seed: number, color: string, face = 321, tip?: string): void => {
  const s = genScene('sweep', seed, color, face) as unknown as { objects: { kind: string; face?: { hair: object; facialHair?: object }; eyebrow?: { material: object } }[] };
  const brow = lacquerPalette(resolveAppearance(color, Appearance.parse({}), { model: 'hair' })).gray(LQ.deep);
  for (const o of s.objects) if (o.eyebrow) o.eyebrow = { ...o.eyebrow, material: { preset: 'matte', color: brow } };
  const h = s.objects[0]!.face!; h.facialHair = { ...h.facialHair, sideburns: 'none' };
  h.hair = { ...h.hair, look: tip ? { tipColor: tip, tipReach: 0.7 } : {}, appearance: {} };
  const sc = compileScene(s as never); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  save(name, new Resvg(sc.svg, { fitTo: { mode: 'width', value: 1290 } }).render().asPng());
};
const REF_COLOR = '#ee3b01';
for (let s = 1; s <= 8; s++) render(`tete-graine-${s}`, s, REF_COLOR);
for (const [n, c] of [['noir', '#1c1512'], ['chatain', '#6b3f26'], ['blond', '#d9b36c'], ['bleu', '#2f5fd0'], ['platine', '#f2ead8'], ['blanc', '#ffffff']] as const) render(`teinte-${n}`, 2, c);
render('teinte-degrade', 9, REF_COLOR, 321, '#f4c04a');
render('visage-900-graine-4', 4, REF_COLOR, 900); render('visage-7-graine-3', 3, REF_COLOR, 7); render('visage-12-graine-6', 6, REF_COLOR, 12);
const o = { faceSeed: 321, width: 1000, color: '#f03d03' };
save('comparaison-rendu', renderShot('sweep', 2, false, o).png); save('comparaison-chauve', renderShot('sweep', 2, true, o).png);
const geometry = Array.from({ length: 300 }, (_, s) => verifySweep(sampleSweepHair(s)).map((i) => ({ graine: s, ...i }))).flat();
const pixels: { visage: number; graine: number; trous: number; trousHauts: number; asymetrie: number; emprise: number; blanc: number; pieces: number; defauts: string[] }[] = [];
for (const faceSeed of [321, 900]) for (let seed = 1; seed <= 24; seed++) {
  const q = { faceSeed, width: 700, color: '#2a1d18' };
  const m = measure(renderShot('sweep', seed, false, q), renderShot('sweep', seed, true, q), renderShot('sweep', seed, false, { ...q, plain: true }));
  const r = (x: number): number => Math.round(x * 1e4) / 1e4;
  pixels.push({ visage: faceSeed, graine: seed, trous: m.holes, trousHauts: m.highHoles, asymetrie: r(m.asym), emprise: r(m.widthRatio), blanc: r(m.white), pieces: r(m.accShare), defauts: issuesOf(m, 'sweep') });
}
writeFileSync(`${dir}/verification-g-a-s.json`, JSON.stringify({ geometrie_anatomie_style: { graines: 300, defauts: geometry }, pixels }, null, 1));
console.log('ok', dir, 'géométrie', geometry.length, 'pixels', pixels.flatMap((p) => p.defauts).length);

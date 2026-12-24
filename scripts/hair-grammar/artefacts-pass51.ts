import { mkdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { resolveAppearance } from '../../src/appearance';
import { compileScene } from '../../src/compile';
import { Appearance } from '../../src/schema';
import { genScene } from '../../src/verify/hair-depth-scene';
import { lacquerPalette, LQ } from '../../src/hair-grammar/repr/palette-lacquer';

/**
 * Artefacts PROPRES à la passe 51 : les variantes (lisse / ondulé, avec / sans mèche de visage) et les nouveaux éléments sous d'autres teintes. Mêmes retouches d'artefact que `artefacts-pass48.ts`
 * (sourcils accordés, pattes retirées). Usage : npx tsx scripts/hair-grammar/artefacts-pass51.ts [dossier] puis python3 scripts/hair-grammar/sheet-pass51.py.
 */
const dir = process.argv[2] ?? 'artefacts/hair-pass51'; mkdirSync(dir, { recursive: true });
const render = (name: string, seed: number, color: string): void => {
  const s = genScene('sweep', seed, color, 321) as unknown as { objects: { face?: { hair: object; facialHair?: object }; eyebrow?: { material: object } }[] };
  const brow = lacquerPalette(resolveAppearance(color, Appearance.parse({}), { model: 'hair' })).gray(LQ.deep);
  for (const o of s.objects) if (o.eyebrow) o.eyebrow = { ...o.eyebrow, material: { preset: 'matte', color: brow } };
  const h = s.objects[0]!.face!; h.facialHair = { ...h.facialHair, sideburns: 'none' };
  h.hair = { ...h.hair, look: {}, appearance: {} };
  const sc = compileScene(s as never); if (!sc.ok) throw new Error(sc.issues.join('\n'));
  writeFileSync(`${dir}/${name}.png`, new Resvg(sc.svg, { fitTo: { mode: 'width', value: 1290 } }).render().asPng());
};
for (const [n, s] of [['lisse', 4], ['lisse-meche', 2], ['ondule', 34], ['ondule-meche', 3]] as const) render(`variante-${n}`, s, '#ee3b01');
for (const [n, c] of [['noir', '#1c1512'], ['blond', '#d9b36c'], ['chatain', '#6b3f26'], ['platine', '#f2ead8']] as const) render(`ondule-${n}`, 20, c);
console.log('ok', dir);

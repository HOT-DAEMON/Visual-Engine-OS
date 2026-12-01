/** Itération 14 : écrit les pixels RGBA du corps de chacun des 7 cas de référence (dans le dossier donné) pour comparer deux états du code. Usage : tsx fingerprint-dump.ts <dossier> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { renderVolumesPixel } from '../../src/body/volume/pixel';
import { lightModelOf, litFigure } from '../../src/relief';
import { bodyHost } from '../lib/body-host';
import { FIGURE_CASES } from '../../tests/helpers/figure-cases';
const out = process.argv[2] ?? '/tmp/fp'; mkdirSync(out, { recursive: true });
const BH = bodyHost();
for (const c of FIGURE_CASES) {
  const set = bodyVolumes(ARCHETYPES[c.arch] as BodyInput, BH.a, {});
  const px = c.bodyOnly ? renderVolumesPixel(set, { skin: BH.skin, ...c.o } as never).pixels : litFigure(BH.svg, BH.o, BH.skin, set, lightModelOf(c.light, { style: c.style }), c.o as never).body.pixels;
  writeFileSync(`${out}/${c.id}.rgba`, Buffer.from(px.rgba.buffer, px.rgba.byteOffset, px.rgba.byteLength)); writeFileSync(`${out}/${c.id}.json`, JSON.stringify({ w: px.w, h: px.h }));
  console.log(c.id, px.w, px.h);
}

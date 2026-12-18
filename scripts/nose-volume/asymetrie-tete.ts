import { appendFileSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { silhouetteDiff, visibleDiff } from '../nose-3d/kit';
import { headShot, sheet, specOf, volumeCase, type Img } from './kit';

/** Tête ENTIÈRE : nez neutre puis nez asymétrique au maximum (`alarRim`, `morph.alae.asymmetry`, `depthSkew` à +1), même graine, trois quarts légèrement dessous (docs/NOSE-VOLUME-ASYMMETRY.md). */
const dir = 'artefacts/nez-volume-asymetrie', view = { yaw: 25, pitch: 12 }, rows: Img[][] = [];
for (const family of ['droit', 'retrousse', 'bouton', 'aquilin']) {
  const a = headShot(specOf(volumeCase(family)), view, 420), b = headShot(specOf(volumeCase(family, { volume: { alarRim: 1, depthSkew: 1 }, morph: { alae: { asymmetry: 1 } } })), view, 420);
  rows.push([a, b]);
  const line = `tete entière | ${family} | ${(100 * visibleDiff(a, b)).toFixed(2)} % | silhouette ${(100 * silhouetteDiff(a, b)).toFixed(2)} %\n`;
  appendFileSync(`${dir}/mesures.txt`, line); process.stdout.write(line);
}
const s = sheet(rows); writeFileSync(`${dir}/tete-entiere.png`, encodePngRgba(s.w, s.h, s.rgba));

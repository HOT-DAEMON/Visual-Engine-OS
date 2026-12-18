import { appendFileSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { silhouetteDiff, visibleDiff } from '../nose-3d/kit';
import { noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

/**
 * Preuve visuelle d'un levier d'ASYMÉTRIE sur plusieurs familles (docs/NOSE-VOLUME-ASYMMETRY.md) : par famille, le nez au réglage −1 puis +1 (même graine, même vue),
 * et la part de pixels changés dans le cadre du nez. Usage : tsx scripts/nose-volume/asymetrie.ts <alarRim|asymmetry|depthSkew> <famille,famille,…> <nom-de-planche>
 */
const LEVERS: Record<string, { readonly nose: (v: number) => Record<string, unknown>; readonly view: Shot }> = {
  alarRim: { nose: (v) => ({ volume: { alarRim: v } }), view: { pitch: 25 } },
  asymmetry: { nose: (v) => ({ volume: {}, morph: { alae: { asymmetry: v } } }), view: { pitch: 25 } },
  depthSkew: { nose: (v) => ({ volume: { depthSkew: v } }), view: { pitch: 55, lit: false, zoom: 3 } },
};
const [lever = 'alarRim', list = '', name = 'planche'] = process.argv.slice(2), L = LEVERS[lever];
if (!L) throw new Error(`levier inconnu : ${lever}`);
const dir = 'artefacts/nez-volume-asymetrie', rows: Img[][] = [];
for (const family of list.split(',')) {
  const lo = noseShot(specOf(volumeCase(family, L.nose(-1))), L.view, 300, 260), hi = noseShot(specOf(volumeCase(family, L.nose(1))), L.view, 300, 260);
  rows.push([lo, hi]);
  const line = `${lever} | ${family} | ${(100 * visibleDiff(lo, hi)).toFixed(2)} % | silhouette ${(100 * silhouetteDiff(lo, hi)).toFixed(2)} %\n`;
  appendFileSync(`${dir}/mesures.txt`, line); process.stdout.write(line);
}
const s = sheet(rows);
writeFileSync(`${dir}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba));

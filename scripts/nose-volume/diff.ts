import { writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { silhouetteDiff, visibleDiff } from '../nose-3d/kit';
import { noseShot, sheet, specOf, volumeCase, type Img } from './kit';
import { PARAMS } from './params';

/** Planche bas / haut de chaque paramètre et part de pixels changés (cadre du nez). Usage : tsx scripts/nose-volume/diff.ts <sortie> [début fin] */
const [dir = 'artefacts/nose-volume', a = '0', b = String(PARAMS.length)] = process.argv.slice(2);
const rows: Img[][] = [];
for (const p of PARAMS.slice(+a, +b)) {
  const lo = noseShot(specOf(volumeCase(p.family, p.lo)), p.view, 300, 260), hi = noseShot(specOf(volumeCase(p.family, p.hi)), p.view, 300, 260);
  rows.push([lo, hi]);
  console.log(`${p.id} | ${p.family} | lacet ${p.view.yaw ?? 0} tangage ${p.view.pitch ?? 0} | ${(100 * visibleDiff(lo, hi)).toFixed(2)} % | silhouette ${(100 * silhouetteDiff(lo, hi)).toFixed(2)} %`);
}
const s = sheet(rows);
writeFileSync(`${dir}/parametres-${a}.png`, encodePngRgba(s.w, s.h, s.rgba));

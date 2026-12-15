import { readFileSync } from 'node:fs';
import { PHOTO2_IRIS_FAMILIES, PHOTO2_IRIS_MEASURES } from '../../src/generation/eye-iris-families-photo2';
import { famEye } from './calibrate-atoms-lib';
import { atomMetrics } from '../lib/eye-iris-atoms';
import { irisRadialLum, irisTone } from '../lib/eye-iris-tone';

/** `npx tsx scripts/eye-refs/calibrate-atoms.ts` : métriques atomiques du moteur (5 familles photo 2) face aux références. Sert au calibrage ; les valeurs retenues sont reportées dans les familles. */
const ref = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes as Record<string, any>;
const tone = Object.fromEntries((JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes as any[]).map((e) => [e.id, e.tone]));
const only = process.argv[2];
const refPhotos = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes as any[];
/** Surcharge de calibrage (passe 42) : `PATCH='{"iris":{"detail":{"constellation":{"size":0.12}}}}'` fusionné en profondeur dans l'œil de la famille, sans toucher aux recettes. */
const deep = (a: any, b: any): any => (b && typeof b === 'object' && !Array.isArray(b) ? Object.fromEntries([...new Set([...Object.keys(a ?? {}), ...Object.keys(b)])].map((k) => [k, k in b ? deep(a?.[k], b[k]) : a[k]])) : b);
const patch = process.env.PATCH ? JSON.parse(process.env.PATCH) : null;
for (const f of PHOTO2_IRIS_FAMILIES) {
  if (only && f !== only) continue;
  const id = PHOTO2_IRIS_MEASURES[f].ref; const e = patch ? deep(famEye(f), patch) : famEye(f); const m = atomMetrics(e); const t = irisTone(e as never); const R = ref[id]; const T = tone[id];
  console.log(`\n== ${f} (réf. ${id})`);
  console.log(` darkShare   moteur ${t.darkShare}  réf ${T.darkShare} | lum ${t.lumMean} / ${T.lumMean} | pics ${t.satPeaks} / ${T.satPeaks}`);
  console.log(` fentes      moteur ${m.slits.persistentCount} (${m.slits.meanWidthDeg}°, prof. ${m.slits.meanDepth}, dérive ${(m.slits as any).meanDriftPerRho ?? '-'}°/ρ)  réf ${R.slits?.persistentCount ?? '-'} (${R.slits?.meanWidthDeg ?? '-'}°, prof. ${R.slits?.meanDepth ?? '-'}, dérive ${R.slits?.meanDriftPerRho ?? '-'}°/ρ)`);
  console.log(` cellules    moteur n=${m.cells.count} méd ${m.cells.areaMedian} CV ${m.cells.areaCV} élong ${m.cells.elongationMedian} solid ${m.cells.solidityMedian}  réf n=${R.cells?.count} méd ${R.cells?.areaMedian} CV ${R.cells?.areaCV} élong ${R.cells?.elongationMedian} solid ${R.cells?.solidityMedian}`);
  console.log(` étoiles     moteur n=${m.stars.count} top6 moy ${m.stars.feretTop6Mean} [${m.stars.top.slice(0, 6).map((t) => t.feretOverR).join(' ')}]  réf n=${R.stars?.count} top6 moy ${R.stars?.feretTop6Mean} [${R.stars?.top?.slice(0, 6).map((t: any) => t.feretOverR).join(' ')}]`);
  console.log(` secteurs    moteur cv ${m.sectors.cv} (min/max ${m.sectors.minOverMax})  réf cv ${R.sectors?.cv ?? '-'} (min/max ${R.sectors?.minOverMax ?? '-'})  [EYE-04O, passe 35]`);
  console.log(` anneau      moteur rho ${m.ring.ringRho} larg ${m.ring.ringWidthRho} tirets ${m.ring.angularDashes}  réf ${R.ring ? `rho ${R.ring.ringRho} larg ${R.ring.ringWidthRho} tirets ${R.ring.angularDashes}` : '-'}`);
  const bands = m.darkByBand.map((b: any, i: number) => `${b.rho.join('–')}: ${b.darkShare}/${b.lum}  (réf ${R.darkByBand[i].darkShare}/${R.darkByBand[i].lum})`).join('\n             ');
  console.log(` bandes      part sombre/lum moteur (réf)\n             ${bands}`);
  const rr = refPhotos.find((x) => x.id === id).radial.map((x: any) => Math.round(x.lum)); const re = irisRadialLum(e as never).map((x) => (x == null ? null : Math.round(x)));
  console.log(` profil rad. réf ${rr.join(' ')}\n             moteur ${re.join(' ')}`);
}

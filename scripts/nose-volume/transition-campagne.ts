/**
 * Campagne des trois règles de transition (`docs/NOSE-VOLUME-BREAK.md` §5), sur le champ seul (< 10 s) : 14 familles × graines × (aucun levier, 0,5 / 0,8, 1 / 1).
 *   tsx scripts/nose-volume/transition-campagne.ts 102,7,31,55,200,13
 */
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { specOf, volumeCase } from './kit';
import { noseField, SILL_R, sillOffset } from '../../src/head-turntable/nose-volume/sdf';
import { alaCheekGap, breakDepth, columellaShow, sillLip, transitionChecks } from '../../src/head-turntable/nose-volume/verify-transition';
const seeds = (process.argv[2] ?? '102').split(',').map(Number); let fails = 0, n = 0;
for (const seed of seeds) for (const family of Object.keys(NOSE_FAMILIES)) for (const [i, s] of [[0, 0], [0.5, 0.8], [1, 1]] as const) {
  const spec = specOf(volumeCase(family, { volume: { infratip: i, sill: s } }, seed)), r = spec.nose.regions!, D = r.volume!, F = noseField(spec, r, D), F0 = noseField(spec, r, { ...D, v: { ...D.v, sill: 0 } });
  const f = { show: columellaShow(F), cheekGap: alaCheekGap(F), depth: breakDepth(F), commanded: F.anchors.bowl.depth, lobeHeight: F.anchors.tipRy, lip: s > 0 ? sillLip(F, F0, sillOffset(D.rim, SILL_R * s)) : 0, infratip: i, sill: s };
  for (const c of transitionChecks(f)) { n++; if (!c.ok) { fails++; console.log('ÉCHEC', seed, family, i, s, c.id, c.value, `[${c.min}, ${c.max}]`); } }
}
console.log(`graines ${seeds.join(',')} : ${n} règles évaluées, ${fails} échecs`);

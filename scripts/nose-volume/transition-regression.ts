/**
 * Règles de géométrie et d'anatomie du volume (560 règles : 14 familles × ancien rendu / leviers 0,5 et 0,8), sans rendu.
 *   tsx scripts/nose-volume/transition-regression.ts 102 [familles séparées par des virgules]
 */
import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { specOf, volumeCase } from './kit';
import { noseVolumeAnatomy, noseVolumeGeometry } from '../../src/head-turntable/nose-volume/verify';
const seed = Number(process.argv[2] ?? 102), fams = process.argv[3] ? process.argv[3].split(',') : Object.keys(NOSE_FAMILIES); let bad = 0, n = 0;
for (const family of fams) for (const [label, vol] of [['ancien', { infratip: 0, sill: 0 }], ['nouveau', { infratip: 0.5, sill: 0.8 }]] as const) {
  const s = specOf(volumeCase(family, { volume: vol }, seed)), c = [...noseVolumeGeometry(s), ...noseVolumeAnatomy(s)].filter((q) => q.kind === 'hard'); n += c.length;
  const f = c.filter((q) => !q.ok); bad += f.length; if (f.length || label === 'nouveau') console.log(family.padEnd(9), label.padEnd(8), f.length ? 'ÉCHECS ' + f.map((q) => `${q.id}=${q.value}`).join(' ') : 'ok', '| wall', c.find((q) => q.id === 'vol.nose.nostril-wall')!.value, 'tip', c.find((q) => q.id === 'vol.nose.tip')!.value, 'profile', c.find((q) => q.id === 'vol.nose.profile')!.value);
}
console.log(`graine ${seed} : ${n} règles, ${bad} échecs`);

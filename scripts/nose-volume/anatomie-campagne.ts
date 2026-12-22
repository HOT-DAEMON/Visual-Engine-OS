import { NOSE_FAMILIES } from '../../src/face/nose/grammar';
import { noseVolumeAnatomy, noseVolumeGeometry } from '../../src/head-turntable/nose-volume/verify';
import { specOf, volumeCase } from './kit';

/**
 * CAMPAGNE DE LA CHARPENTE (`docs/NOSE-ANATOMY.md`) : règles de géométrie et d'anatomie sur les familles × chaque levier de charpente à ses extrêmes, puis extrêmes combinés.
 * Usage : tsx scripts/nose-volume/anatomie-campagne.ts [début] [fin] [graine] [filtre des réglages]   (indices de familles ; en tranches, un appel complet dépasse cinq minutes)
 */
export const LEVERS: readonly (readonly [string, Record<string, unknown>])[] = [
  ['défaut', {}],
  ['skin.dorsum-1', { skinRegions: { dorsum: -1 } }], ['skin.dorsum+1', { skinRegions: { dorsum: 1 } }],
  ['skin.tip-1', { skinRegions: { tip: -1 } }], ['skin.tip+1', { skinRegions: { tip: 1 } }],
  ['skin.alae-1', { skinRegions: { alae: -1 } }], ['skin.alae+1', { skinRegions: { alae: 1 } }],
  ['crus.width0', { lateralCrus: { width: 0 } }], ['crus.width1', { lateralCrus: { width: 1 } }],
  ['crus.ceph-1', { lateralCrus: { cephalic: -1 } }], ['crus.ceph+1', { lateralCrus: { cephalic: 1 } }],
  ['crus.asym-1', { lateralCrus: { asymmetry: -1 } }], ['crus.asym+1', { lateralCrus: { asymmetry: 1 } }],
  ['supratip-1', { fat: { supratip: -1 } }], ['supratip+1', { fat: { supratip: 1 } }],
  ['lobule-1', { fat: { alarLobule: -1 } }], ['lobule+1', { fat: { alarLobule: 1 } }],
  ['septal-1', { septalDorsum: -1 }], ['septal+1', { septalDorsum: 1 }],
  ['dome-1', { domeSkew: -1 }], ['dome+1', { domeSkew: 1 }],
  ['colu.0', { columella: { relief: 0, crura: 0 } }], ['colu.1', { columella: { relief: 1, crura: 1 } }],
  ['tout-bas', { skinRegions: { dorsum: -1, tip: -1, alae: -1 }, lateralCrus: { width: 0, cephalic: -1 }, fat: { supratip: -1, alarLobule: -1 }, septalDorsum: -1, domeSkew: -1, columella: { relief: 0, crura: 0 } }],
  ['tout-haut', { skinRegions: { dorsum: 1, tip: 1, alae: 1 }, lateralCrus: { width: 1, cephalic: 1, asymmetry: 1 }, fat: { supratip: 1, alarLobule: 1 }, septalDorsum: 1, domeSkew: 1, columella: { relief: 1, crura: 1 } }],
];

if (process.argv[1]?.endsWith('anatomie-campagne.ts')) {
const [from = '0', to = '14', seed = '102', only = ''] = process.argv.slice(2);
let total = 0, fails = 0;
for (const family of Object.keys(NOSE_FAMILIES).slice(Number(from), Number(to))) {
  const bad: string[] = [];
  for (const [name, volume] of LEVERS.filter(([n]) => !only || new RegExp(only).test(n))) {
    const s = specOf(volumeCase(family, { volume }, Number(seed))), checks = [...noseVolumeGeometry(s), ...noseVolumeAnatomy(s)];
    total += checks.length;
    for (const c of checks) if (!c.ok) { fails++; bad.push(`${name}:${c.id}=${c.value.toFixed(4)}`); }
  }
  console.log(family, bad.join(' ') || 'aucun échec');
}
console.log(`graine ${seed} : ${total} règles, ${fails} échec(s)`);
}

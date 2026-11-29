import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes, type VolumeSet } from '../../src/body/volume';
import { crescentMeasure } from '../../src/verify/body-11';
import { bodyHost } from '../lib/body-host';
const H = bodyHost(), lift = Number(process.argv[2] ?? 0.2);
/** Négatif : remonte les stations des enveloppes de `lift` × leur demi-axe b le long de leur normale de section sortante (recrée une enveloppe posée sur la masse, comme à l'itération 09). */
export function liftWraps(set: VolumeSet, k: number): VolumeSet {
  const vs = set.volumes.map((v) => /^deltoid-wrap/.test(v.id) ? { ...v, stations: v.stations.map((s) => { const n = s.w, sgn = n.x * (v.side === 'L' ? 1 : -1) >= 0 ? 1 : -1; return { ...s, c: { x: s.c.x + sgn * k * s.b * n.x, y: s.c.y + sgn * k * s.b * n.y, z: s.c.z + sgn * k * s.b * n.z } }; }) } : v);
  return { ...set, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) };
}
if (process.argv[1]?.endsWith('neg-lift.ts')) for (const n of ['teenFemale', 'adultMale', 'muscular']) { const raw = ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput, s = bodyVolumes(raw, H.a, {}), r = crescentMeasure(liftWraps(s, lift), H.a), r0 = crescentMeasure(s, H.a); console.log(n.padEnd(12), 'normal', (100 * r0.delta).toFixed(2), '% · remonté', (100 * r.delta).toFixed(2), '%'); }

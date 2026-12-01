/** Défaut injecté (itération 14) : la peau de la jambe gauche (`leg.env.L`) est coupée en deux à mi-hauteur de son enveloppe (au genou), avec une fente de `gapUnits` unités de scène entre les deux moitiés. */
import type { VolumeSet } from '../../src/body/volume';
export function crackLegEnvelope(set: VolumeSet, gapUnits: number): VolumeSet {
  const env = set.byId.get('leg.env.L'); if (!env) throw new Error('leg.env.L absent');
  const st = env.stations, m = Math.floor(st.length / 2), s = st[m]!;
  const lower = { ...env, id: `${env.id}.b`, name: `${env.name}.b`, stations: [{ ...s, c: { x: s.c.x + s.t.x * gapUnits, y: s.c.y + s.t.y * gapUnits, z: s.c.z + s.t.z * gapUnits } }, ...st.slice(m + 1)] };
  const vs = [...set.volumes.filter((v) => v.id !== env.id), { ...env, stations: st.slice(0, m + 1) }, lower];
  return { ...set, volumes: vs, byId: new Map(vs.map((v) => [v.id, v])) };
}

/** Itération 16 : écart de l'axe du haut du cou au pivot de la tête 3D (z = 0), en hauteurs de tête, sans rendu. Usage : tsx axis-numbers.ts [lean=1] [graines=3,11,42] */
import { ARCHETYPES, type BodyInput } from '../../src/body';
import { bodyVolumes } from '../../src/body/volume';
import { bodyHost } from '../lib/body-host';
const lean = Number(process.argv[2] ?? 1), seeds = (process.argv[3] ?? '3,11,42').split(',').map(Number);
for (const seed of seeds) {
  const a = bodyHost(seed).a;
  for (const arch of Object.keys(ARCHETYPES)) {
    const row = [0, lean].map((l) => { const st = (bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, a, { torso: { neckLean: l } } as never).byId.get('neck')!.stations), top = st[0]!.c, base = st[st.length - 1]!.c; return { offTop: +(top.z / a.h).toFixed(3), lean: +((top.z - base.z) / a.h).toFixed(3) }; });
    console.log(JSON.stringify({ seed, arch, lean0: row[0], leanK: row[1] }));
  }
}

import type { Mouth3D } from './schema';
import type { VisPart } from './schema-style';

/** Canaux résolus d'un composant : `geo` multiplie le relief (intensity 0,5 = neutre), `ink` le trait, `light` le modelé. Relief absent ⇒ rien. */
export function vis(q: Mouth3D, part: VisPart): { geo: number; ink: number; light: number } {
  const o = q.vis[part];
  if (!o) return { geo: 1, ink: 1, light: 1 };
  const geo = o.geo ?? 1, amp = (o.intensity ?? 0.5) * 2;
  return geo <= 0 ? { geo: 0, ink: 0, light: 0 } : { geo: geo * amp, ink: o.ink ?? 1, light: (o.light ?? 1) * geo };
}

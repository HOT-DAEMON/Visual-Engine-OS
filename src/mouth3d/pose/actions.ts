import { clamp } from '../math';
import type { Mouth3D } from '../schema';

/** Actions musculaires résolues par côté (indice 0 = gauche de l'image, 1 = droite). */
export interface Actions {
  readonly smile: [number, number]; readonly frown: [number, number]; readonly sneer: [number, number];
  readonly smileAvg: number; readonly frownAvg: number; readonly sneerMax: number;
  readonly m: Mouth3D['muscles'];
}
export function resolveActions(m: Mouth3D['muscles']): Actions {
  const u = (x: number): number => clamp(x, 0, 1);
  const smile: [number, number] = [u(m.smile + m.smileL), u(m.smile + m.smileR)];
  const frown: [number, number] = [u(m.frown + m.frownL), u(m.frown + m.frownR)];
  const sneer: [number, number] = [m.sneerL, m.sneerR];
  return { smile, frown, sneer, smileAvg: (smile[0] + smile[1]) / 2, frownAvg: (frown[0] + frown[1]) / 2, sneerMax: Math.max(...sneer), m };
}

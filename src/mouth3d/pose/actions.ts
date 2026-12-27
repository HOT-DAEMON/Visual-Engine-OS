import { clamp } from '../math';
import type { Mouth3D } from '../schema';

/** Actions musculaires résolues par côté (indice 0 = gauche de l'image, 1 = droite). */
export interface Actions {
  readonly smile: [number, number]; readonly frown: [number, number]; readonly sneer: [number, number]; readonly raise: [number, number]; readonly depress: [number, number];
  readonly smileAvg: number; readonly frownAvg: number; readonly sneerMax: number;
  readonly m: Mouth3D['muscles'];
}
/** `chin` < 0 (menton fuyant) : sceller les lèvres fait forcer le mentonnier (incompétence labiale) — peau du menton capitonnée. */
export function resolveActions(m0: Mouth3D['muscles'], chin = 0): Actions {
  const m = chin < 0 ? { ...m0, mentalis: Math.min(1, m0.mentalis + -chin * 0.7 * Math.max(m0.seal, m0.press)) } : m0;
  const u = (x: number): number => clamp(x, 0, 1);
  const smile: [number, number] = [u(m.smile + m.smileL), u(m.smile + m.smileR)];
  const frown: [number, number] = [u(m.frown + m.frownL), u(m.frown + m.frownR)];
  const sneer: [number, number] = [m.sneerL, m.sneerR];
  const raise: [number, number] = [u(m.upperRaise + m.upperRaiseL), u(m.upperRaise + m.upperRaiseR)], depress: [number, number] = [u(m.lowerDepress + m.lowerDepressL), u(m.lowerDepress + m.lowerDepressR)];
  return { smile, frown, sneer, raise, depress, smileAvg: (smile[0] + smile[1]) / 2, frownAvg: (frown[0] + frown[1]) / 2, sneerMax: Math.max(...sneer), m };
}

import type { P2 } from '../puff/kit';
import { bangLocks, crownLocks, curtainLocks, sleekJoint, sleekOpening, sleekRing, sideBacking, type Lock } from './outline';
import type { SleekSpec } from './spec';
import type { JointModel } from '../puff/verify';

/**
 * ASSEMBLAGE d'une graine de la famille « longs lisses à mèches fuselées » : toutes les pièces géométriques sont calculées UNE fois (mèches de frange, de couronne, rideaux, ouverture, anneau, jonction) et partagées par le profil, le rendu de matière et
 * la vérification. Avant, chaque module recalculait l'ouverture (qui dépend de toutes les mèches de frange) : coût multiplié par le nombre d'appelants. Cache faible par objet de spécification (pas de fuite : la spécification est la clé).
 */
export interface SleekBuild {
  readonly S: SleekSpec; readonly bang: readonly Lock[]; readonly crown: readonly Lock[]; readonly curt: readonly (Lock & { k: number })[];
  readonly op: readonly P2[]; readonly ring: P2[]; readonly joint: JointModel; readonly side: { sg: 1 | -1; ring: P2[] }[];
}
const CACHE = new WeakMap<SleekSpec, SleekBuild>();
export function buildSleek(S: SleekSpec): SleekBuild {
  const hit = CACHE.get(S); if (hit) return hit;
  const bang = bangLocks(S); const crown = crownLocks(S); const curt = curtainLocks(S); const op = sleekOpening(S, bang);
  const b: SleekBuild = { S, bang, crown, curt, op, ring: sleekRing(S, 1, 0, op), joint: sleekJoint(S, op), side: sideBacking(S, curt) };
  CACHE.set(S, b); return b;
}

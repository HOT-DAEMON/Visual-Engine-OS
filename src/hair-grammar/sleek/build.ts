import { crossings, type P2 } from '../puff/kit';
import { at, slice } from '../hime/clump';
import { bangLocks, crownLocks, curtainLocks, sleekJoint, sleekOpening, sleekRing, sideBacking, type Lock } from './outline';
import { forkLocks } from './fall';
import type { SleekSpec } from './spec';
import type { JointModel } from '../puff/verify';
import { containLocks } from './contain';
import { bladeLocks } from './blade45';
import { panelKids, type Kid, type Mother } from './panel45';

/**
 * ASSEMBLAGE d'une graine de la famille « longs lisses à mèches fuselées » : toutes les pièces géométriques sont calculées UNE fois (mèches de frange, de couronne, rideaux, ouverture, anneau, jonction) et partagées par le profil, le rendu de matière et
 * la vérification. Avant, chaque module recalculait l'ouverture (qui dépend de toutes les mèches de frange) : coût multiplié par le nombre d'appelants. Cache faible par objet de spécification (pas de fuite : la spécification est la clé).
 */
export interface SleekBuild {
  readonly S: SleekSpec; readonly bang: readonly Lock[]; readonly crown: readonly Lock[]; readonly curt: readonly (Lock & { k: number })[];
  readonly kids: readonly Kid[];   // passe 45 : sous-mèches nées sur les panneaux de frange (vide sans `S.panel45`)
  readonly fork: readonly Lock[];   // passe 38 : sous-mèches de la retombée fourchue (vide sans `S.fall`)
  readonly op: readonly P2[]; readonly ring: P2[]; readonly joint: JointModel; readonly side: { sg: 1 | -1; ring: P2[] }[];
}
/**
 * PAROI LATÉRALE RÉDUITE AUX MÈCHES (passe 38). L'anneau de la calotte descend le long du crâne jusqu'à la hauteur de la mâchoire à pleine largeur (graine 9 : 0,44 H de large de t = 0,29 à 0,47). Quand un rideau est plus court ou plus rentré que cette paroi (racine accrochée au crâne, `rootFit`),
 * la paroi dépasse des mèches : bloc NOIR à bord plat derrière l'oreille, constaté au rendu. Avec `finish.smooth`, les sommets de la paroi extérieure (|s| ≥ rD − 0,03, sous l'équateur du crâne) sont ramenés à l'enveloppe réelle des rideaux de leur côté (+ 0,012 H) ;
 * sous la pointe du rideau le plus bas ils sont ramenés à la hauteur de cette pointe (+ 0,015 H). Les sommets de l'ouverture (visage) ne bougent pas. Sans `finish.smooth` : octet pour octet (passe 37).
 */
export function trimWall(S: SleekSpec, ring: P2[], curt: readonly (Lock & { k: number })[], k = 1): P2[] {   // `k` : échelle de l'anneau (les masses de ton sont des copies réduites)
  if (!S.finish?.smooth || !curt.length) return ring;
  const rings = curt.map((c) => ({ sg: c.sg, r: slice(c.clump, 0, 1, 1, 0, 0), end: (at(c.clump, 1) as P2)[1] }));
  const ext = (sg: number, t: number): number => { let m = 0; for (const q of rings) if (q.sg === sg) for (const x of crossings(q.r, t)) m = Math.max(m, Math.abs(x)); return m; };
  const tEnd = (sg: number): number => Math.max(...rings.filter((q) => q.sg === sg).map((q) => q.end), -1);
  const out: P2[] = [];
  for (const p of ring) {
    let q: P2 = p;
    if (Math.abs(p[0]) >= S.rD * k - 0.03 && p[1] >= S.tSide - 0.02) {
      const sg = p[0] < 0 ? -1 : 1; const te = tEnd(sg);
      if (te > 0) { const t = Math.min(p[1], te + 0.015); const m = ext(sg, Math.min(t, te - 0.01)); if (m > 0) q = [sg * Math.min(Math.abs(p[0]), m + 0.012), t]; }
    }
    const last = out[out.length - 1]; if (last && Math.hypot(last[0] - q[0], last[1] - q[1]) < 1e-6) continue; out.push(q);
  }
  return out;
}
const CACHE = new WeakMap<SleekSpec, SleekBuild>();
export function buildSleek(S: SleekSpec): SleekBuild {
  const hit = CACHE.get(S); if (hit) return hit;
  const bang = [...containLocks(S, bangLocks(S))]; const crown = [...containLocks(S, crownLocks(S), true)]; const curt = bladeLocks(S, curtainLocks(S), 4507, false, 0.45); const fork = bladeLocks(S, forkLocks(S, curt), 4801, false, 0.7); const kids = S.panel45 ? panelKids(S, bang as Mother[]) : []; const op = sleekOpening(S, kids.length ? [...bang, ...kids] : bang);   // passe 43 : `containLocks` rend les mêmes mèches sans `S.contain`
  const b: SleekBuild = { S, bang, crown, curt, kids, fork, op, ring: trimWall(S, sleekRing(S, 1, 0, op), curt), joint: sleekJoint(S, op), side: sideBacking(S, curt) };
  CACHE.set(S, b); return b;
}

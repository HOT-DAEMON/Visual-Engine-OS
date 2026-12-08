import { AXIS_U, MIN_LOBE, faceHalfAt, horseshoe, jawBackingOf, lobeThickness, openingRing, type PuffSpec } from './puff';

/**
 * COUCHE DE VÉRIFICATION « JOINTURE VISAGE / MASSE » (passe 24). Trois invariants que géométrie, anatomie et style ne portaient pas, parce que les défauts qu'ils attrapent ne sont PAS dans le profil mais dans le polygone de fond
 * sous le visage (`jawBacking`) et dans son rapport au visage rendu : la « cale en biais » de la graine 7 (passe 23) et la bande plate sous la joue retrouvée au rendu sur les graines 103-106 (passe 24) passaient toutes les vérifications vertes.
 *  1. LOBES    : à la mâchoire, chaque lobe garde ≥ MIN_LOBE de masse (sinon c'est une lame, pas un lobe).
 *  2. FOND     : le fond ne dépasse l'ouverture que du liseré prévu (0,02 H) et ne passe jamais sous le bas de l'ouverture : il est contenu dans le trou de la masse, donc invisible hors du visage.
 *  3. OUVERTURE: l'ouverture reste derrière n'importe quel visage rendu (`faceHalf` = demi-largeur du visage à t) : un fond plus large qu'un visage étroit devient une bande plate visible entre la joue et le lobe.
 */
export interface JointIssue { readonly check: 'lobes' | 'backing' | 'opening'; readonly detail: string }

/** Données minimales d'une famille à jonction visage/masse : son anneau, le bas de ses lobes, son ouverture et son fond (en (u, v)). Couronne et touffes jumelles en fournissent une. */
export interface JointModel { readonly ring: readonly (readonly [number, number])[]; readonly jawT: number; readonly opening: readonly (readonly [number, number])[]; readonly backing: readonly (readonly [number, number])[] }

export function verifyJointModel(m: JointModel, faceHalf: (t: number) => number = faceHalfAt, tol = 0.02): JointIssue[] {
  const out: JointIssue[] = []; const th = lobeThickness(m.ring, m.jawT - 0.04);
  if (!th) out.push({ check: 'lobes', detail: `la droite t=${(m.jawT - 0.04).toFixed(2)} ne coupe pas la masse quatre fois` });
  else if (Math.min(th[0], th[1]) < MIN_LOBE) out.push({ check: 'lobes', detail: `lobe ${th[0] < th[1] ? 'gauche' : 'droit'} ${Math.min(th[0], th[1]).toFixed(3)} < ${MIN_LOBE}` });
  const backing = m.backing.map((p) => [p[0] - AXIS_U, p[1] + 0.5] as const); const tMax = Math.max(...m.opening.map((p) => p[1]));   // retour au repère (s, t) de la famille
  m.opening.forEach((p) => { if (p[1] > 0.4 && Math.abs(p[0]) > faceHalf(p[1]) + tol) out.push({ check: 'opening', detail: `ouverture ${Math.abs(p[0]).toFixed(3)} > visage ${faceHalf(p[1]).toFixed(3)} à t=${p[1].toFixed(2)}` }); });
  backing.forEach((p, i) => { const o = m.opening[i] as readonly [number, number]; if (Math.abs(Math.abs(p[0]) - Math.abs(o[0])) > 0.02 + 1e-6 || p[1] > tMax + 1e-6) out.push({ check: 'backing', detail: `fond écarté de l'ouverture au point ${i}` }); });
  return out;
}
export const verifyJoint = (S: PuffSpec, faceHalf: (t: number) => number = faceHalfAt, tol = 0.02): JointIssue[] => verifyJointModel({ ring: horseshoe(S), jawT: S.jawT, opening: openingRing(S), backing: jawBackingOf(S) }, faceHalf, tol);

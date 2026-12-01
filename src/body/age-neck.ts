/**
 * LONGUEUR DU COU SELON L'ÂGE (itération 14). Le corps lit le cou de l'hôte (`anchorFromFace`) ; la longueur menton → base du cou vient de `face.neck.length` du visage, identique pour tous les archétypes tant qu'on pose le même visage
 * adulte sur eux : un bébé avait le cou d'un adulte (docs/BODY-JUNCTIONS-12-REMAINING.md). `withAgeNeck` met l'âge sur CE paramètre : la tête, le cou dessiné et l'ancre du corps restent cohérents (mesuré : `face.neck.length × s` raccourcit
 * (baseY − chinY) de la même proportion, `baseHalf` ne bouge pas).
 *
 * ⚠ CANON ARTISTIQUE, NON MESURÉ : le dépôt ne contient aucune référence mesurée de cou d'enfant. Les facteurs ci-dessous sont des valeurs de départ monotones (plus jeune = plus court, adulte = 1 : les adultes sont inchangés),
 * choisies pour que l'effet soit lisible, pas déduites d'une anthropométrie. À remplacer par des valeurs mesurées dès qu'une référence existe.
 */
export const AGE_NECK_NODES: ReadonlyArray<readonly [number, number]> = [[0.5, 0.55], [3, 0.7], [8, 0.85], [15, 0.95], [18, 1]];
/** Facteur sur la longueur du cou pour un âge en années (interpolation linéaire entre les nœuds, constant au-delà). */
export function ageNeckScale(age: number): number {
  const N = AGE_NECK_NODES;
  if (age <= N[0]![0]) return N[0]![1];
  for (let i = 1; i < N.length; i++) { const [a1, s1] = N[i]!, [a0, s0] = N[i - 1]!; if (age <= a1) return s0 + ((s1 - s0) * (age - a0)) / (a1 - a0); }
  return 1;
}
/** Même visage, avec `neck.length` multiplié par le facteur d'âge (un adulte, facteur 1, est rendu à l'identique). */
export function withAgeNeck<F extends { readonly neck: { readonly length: number } }>(face: F, age: number): F {
  const s = ageNeckScale(age); return s === 1 ? face : { ...face, neck: { ...face.neck, length: face.neck.length * s } };
}

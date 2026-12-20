import type { MouthSurface } from '../../../schema/face-mouth-ext2';

/** `true` si la surface demande quelque chose (grain, sécheresse ou microrelief) : sinon le rendu des lèvres n'est pas touché. */
export const surfaceActive = (s: MouthSurface): boolean => s.grain > 0 || s.dryness > 0 || s.micro > 0;

/** Poids de la sécheresse à l'abscisse relative `u` ∈ [−1, 1] : `zone` −1 = bords externes, 0 = uniforme, +1 = centre. Vaut 1 partout si `zone` = 0. */
export function dryWeight(u: number, zone: number): number {
  const centre = 1 - Math.min(1, Math.abs(u));
  return zone >= 0 ? 1 - zone + zone * centre : 1 + zone + -zone * (1 - centre);
}

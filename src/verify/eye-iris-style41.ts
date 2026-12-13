import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 41 — vérification de l'atome `iris.detail.constellation` (étoiles d'ice-star, réf. 10b) : géométrie, anatomie, style.
 * Les bornes viennent de la mesure « étoiles seules » (scripts/eye-refs/extract_iris_atoms.py, `star_extents`) : la recette de la passe 40 (size 0,19 × radial 2,2 = demi-longueur 0,42 R)
 * donnait 0,70 R de longueur mesurée pour 0,34 R en référence (2,06 ×) ; la recette calée (0,134 × 1,41 = 0,19) donne 0,38 R.
 */
export const STAR_HALF_LENGTH_MAX = 0.26;   // demi-longueur radiale en R (calée : 0,19 ; refusée : 0,42)
export const STAR_TANGENTIAL_MAX = 0.18;    // demi-largeur tangentielle en R

export function checkIrisConstellation(eye: EyeSpec): Check[] {
  const c = (eye.iris?.detail as { constellation?: { count: number; ringRho: number; size: number; radial: number; points: number; glow: number; petals: number } | null } | undefined)?.constellation;
  if (!c || c.count <= 0) return [];
  const half = c.size * c.radial;
  return [
    check('geometry', 'constellation-finite', '==', Number([c.count, c.ringRho, c.size, c.radial, c.glow, c.petals].every(Number.isFinite)), 1, 'un paramètre de la constellation n’est pas fini'),
    check('anatomy', 'constellation-tips-within-limbus', '<=', c.ringRho * 1.1 + half, 1.04, 'les pointes radiales des étoiles dépassent le limbe : elles sortent de l’iris'),
    check('style', 'constellation-star-length', '<=', half, STAR_HALF_LENGTH_MAX, 'étoiles beaucoup trop longues (≈ 2 × la référence : la recette de la passe 40 mesurait 0,70 R pour 0,34 R)', 'warn'),
    check('style', 'constellation-star-width', '<=', c.size, STAR_TANGENTIAL_MAX, 'étoiles trop larges : blobs au lieu d’éclats', 'warn'),
  ];
}

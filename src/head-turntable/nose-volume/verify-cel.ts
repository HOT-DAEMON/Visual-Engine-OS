import type { HeadTurnSpec } from '../types';
import { check, type Check } from '../verify-types';
import { viewFacts } from './verify-views';

/**
 * PROPRETÉ DE L'OMBRE DESSINÉE (`docs/NOSE-CEL-SHADOW.md`) : l'ombre doit se lire en quelques FORMES. La mesure est la longueur des bords de ton
 * à l'intérieur du nez, rapportée à la racine de sa surface (`edge` de `viewFacts`), en moyenne sur trois vues : des taches et des tons empilés
 * l'allongent. Seuil de style calibré sur `droit`, `epate`, `fin`, `aquilin` (dessiné 4,0 à 6,4 ; calculé 6,1 à 10,1), pas une norme.
 */
export const CEL_VIEWS = [0, 35, -35] as const;
export const CEL_EDGE_MAX = 7;

export function noseCelCheck(s: HeadTurnSpec): Check {
  const value = CEL_VIEWS.reduce<number>((sum, yaw) => sum + viewFacts(s, yaw, 0).edge, 0) / CEL_VIEWS.length;
  return check('style', 'vol.nose.cel-edges', 'Ombre dessinée : bords de ton à l’intérieur du nez (moyenne de trois vues ; des taches les allongent)', value, 0, CEL_EDGE_MAX);
}

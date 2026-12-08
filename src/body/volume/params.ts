import { z } from 'zod';
import { LegParams } from '../lower/types';

const Signed = z.number().min(-1).max(1);
const Unit = z.number().min(0).max(1);
/**
 * PARAMÈTRES 3D (en plus de `BodyParams`, dont ils ne dupliquent RIEN : âge, sexe, adiposité, musculature, charpente, poses des bras restent là-bas).
 * Chaque axe est indépendant. Les angles de courbure sont des ÉCARTS au canon (±1 ≈ ±30 % de la flèche) ; ils ne sont pas couplés entre eux.
 */
export const VolumeParams = z.object({
  /** Courbures vertébrales : cervicale (lordose), dorsale (cyphose), lombaire (lordose). */
  spine: z.object({ cervical: Signed.default(0), thoracic: Signed.default(0), lumbar: Signed.default(0) }).strict().default({}),
  /** Contrapposto : 0 = symétrique ; 1 = marqué. `side` = jambe porteuse (+1 gauche du corps, −1 droite). Épaules et bassin basculent en sens opposés. */
  contrapposto: z.object({ amount: Unit.default(0.3), side: Signed.default(1), twist: Signed.default(0.2) }).strict().default({}),
  /** `torso.pelvisShift` : décalage antéro-postérieur du bassin sous le thorax (0,3 = canon calé sur ref-04 ≈ 0,12 h vers l'avant à la crête ; ± = 0,4 h) ; `ribDepth` : profondeur du thorax inférieur (± 0,1 autour du canon 0,9). Saillie du ventre (0 plat … 1 ventre marqué), additive à l'effet de l'adiposité ; profondeur du thorax (±) ; projection des seins vient de `BodyParams.breast`. */
  torso: z.object({ belly: Unit.default(0), thoraxDepth: Signed.default(0), glute: Signed.default(0), ribDepth: Signed.default(0), pelvisShift: Signed.default(0.3), neckFlare: Unit.default(1), /** Itération 21 : portée latérale du bout externe de la clavicule des enfants (< 14 ans), fraction de acromion − articulation (adulte : 0,38, inchangé) ; 0,38 redonne l'éclat blanc de l'os à la jonction trapèze / bras. */ clavicleTipChild: Unit.default(0.15), /** Itération 22 : portée latérale du bout externe de la clavicule des 14 ans et plus (défaut 0,38 = valeur d'avant, rendu inchangé). Les bouts de clavicule dépassent du contour à l'épaule de `thin`, `obese`, `elderMale`, `elderFemale` (60 à 181 px de clavicule visible de dos, hôte 7). */ clavicleTipAdult: Unit.default(0.38), /** Itération 23 : borne le bout externe de la clavicule (14 ans et plus) à la fin du trapèze supérieur (0 = ancien rendu, 1 = bout au plus latéral au centre de la dernière section du trapèze + `clavicleTipMargin` × H). Cause mesurée : le bout dépassait la fin du trapèze de 14 à 22 unités dans l'encoche trapèze / enveloppe du bras, sans rien devant lui de dos. */ clavicleTipFit: Unit.default(0), /** Itération 23 : enfonce la clavicule dans la coque du tronc (0 = posée sur la surface, ancien rendu ; 1 = décalage de surface réduit de 60 %). Les parties médiales dépassent du contour du tronc aux trois quarts arrière (far side). */ clavicleSink: Unit.default(0), /** Marge (fraction de H) accordée au-delà du centre de la dernière section du trapèze quand `clavicleTipFit` > 0. */ clavicleTipMargin: z.number().min(-0.02).max(0.03).default(0), neckLean: Unit.default(0), neckForward: z.number().min(0).max(0.2).default(0), neckTopFlat: Unit.default(0), neckAdvance: z.number().min(0).max(0.3).default(0) }).strict().default({}),
  /** Balancement des bras (°, + = vers l'avant) : un par côté ; indépendants (marche = signes opposés). */
  swing: z.object({ left: z.number().min(-35).max(45).default(6), right: z.number().min(-35).max(45).default(-4) }).strict().default({}),
  /** Doigts relâchés : 0 = identiques, 1 = longueurs/orientations/flexions très variées (déterministe par `seed`). */
  /** Jambes (proportions et poses) : MÊME schéma que le module 2D du bas du corps — `legGeometry` en dérive les cotes, la 3D n'en recalcule aucune. */
  legs: LegParams.default({}),
  fingerRelax: Unit.default(0.6),
  seed: z.number().int().default(7),
}).strict();
export type VolumeParams = z.infer<typeof VolumeParams>;
export type VolumeInput = z.input<typeof VolumeParams>;

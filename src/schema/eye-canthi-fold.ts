import { z } from 'zod';
import { Hex, Unit } from './primitives';

/**
 * EYE-02D — plica semilunaris : petit repli en croissant, LATÉRAL à la caroncule (convexe vers le globe, concave vers la caroncule). `null` = absent (rendu historique).
 * Tous les champs sont consommés par `geometry/eye/canthi-fold.ts` (`plicaOf`) et dessinés dans `render/eye/globe-inner.ts`.
 */
export const Plica = z
  .object({
    /** Présence / visibilité : épaisseur du croissant et opacité de sa teinte. */
    amount: Unit.default(0.5),
    /** Courbure du croissant (0 = presque droit, 1 = très arqué). */
    curvature: Unit.default(0.5),
    /** Extension : longueur du croissant, en fraction de la hauteur de l'ouverture au canthus (0 = court, 1 = long). */
    reach: Unit.default(0.5),
  })
  .strict();

/** Borne haute de `canthi.inner.caruncle` : au-delà de 1 (ancien plafond), jusqu'à la taille que demande la plus grosse caroncule mesurée (10b : 1,40) avec une marge. Source UNIQUE (schéma, géométrie, recalage, vérification). */
export const CARUNCLE_MAX = 1.5;

export const Canthi = z
  .object({
    inner: z
      .object({
        /** Taille de la caroncule lacrymale (petit relief rose du canthus interne). 0 à 1 : plage historique (inchangée) ; 1 à `CARUNCLE_MAX` : caroncule proéminente (passe 33), prolongement LINÉAIRE du même rayon — la référence 10b (ice) en demande 1,40. */
        caruncle: z.number().min(0).max(CARUNCLE_MAX).default(0.5),
        color: Hex.default('#e79a96'),
        /** 0 = angle aigu, 1 = angle arrondi. */
        roundness: Unit.default(0.4),
        /** EYE-02D : plica semilunaris (`null` = absent). */
        plica: Plica.nullable().default(null),
        /** EYE-02C (passe 28, opt-in, 0 = dégradé radial historique : octet pour octet) : relief de la caroncule — reflet humide côté lumière, ombre de modelé côté opposé, liseré sombre à sa base. Sans effet si `caruncle` = 0. */
        relief: Unit.default(0),
        /** EYE-02A (passe 47) : INCLINAISON de la caroncule, en degrés autour du canthus : > 0, le bout libre s'abaisse vers la paupière inférieure (la caroncule d'un vrai œil est un monticule oblique dans le lac lacrymal, pas un bouchon horizontal) ; < 0, il se relève. 0 = historique, octet pour octet. */
        tilt: z.number().min(-35).max(35).default(0),
        /** EYE-02A (passe 29) : POSITION de l'ancrage de la caroncule et de la plica le long des bords (−1 = au fond du canthus, +1 = vers le globe) ; 0 = historique (t = 0,07). */
        position: z.number().min(-1).max(1).default(0),
        /** EYE-02A (passe 29) : PROFONDEUR du canthus interne — ombre du lac lacrymal sous la caroncule, dans l'ouverture (0 = aucune, historique). */
        depth: Unit.default(0),
        /** EYE-02A (passe 30) : VISIBILITÉ propre du canthus interne (caroncule + plica), de 0 (enfouis) à 1 ; `null` = historique. Couplée au pli épicanthique : l'effective vaut `visibility × (1 − 0,5 × epicanthicFold.amount)` (le pli recouvre le canthus). */
        visibility: Unit.nullable().default(null),
      })
      .strict()
      .default({}),
    outer: z
      .object({
        roundness: Unit.default(0.2),
        /** EYE-02B (passe 29) : VISIBILITÉ du canthus externe — ombre de la commissure latérale dans l'ouverture (0 = aucune, historique). */
        visibility: Unit.default(0),
        /** EYE-02B (passe 29) : TENSION — le tendon canthal latéral tire le coin : l'arrondi effectif devient `roundness × (1 − 0,6 × tension)` (coin plus aigu). 0 = historique. */
        tension: Unit.default(0),
      })
      .strict()
      .default({}),
  })
  .strict();

/** Pli épicanthique : repli de peau qui recouvre le canthus interne. amount = 0 : absent. */
export const EpicanthicFold = z
  .object({
    amount: Unit.default(0),
    /** Étendue vers l'intérieur de la fente (0 = pli étroit, 1 = large). */
    reach: Unit.default(0.6),
    /** EYE-02 épicanthus (passe 29) : COURBURE de l'arête côté nez (0 = presque droite, 0,5 = historique, 1 = très arquée). */
    curvature: Unit.default(0.5),
  })
  .strict();

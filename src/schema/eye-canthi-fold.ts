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

export const Canthi = z
  .object({
    inner: z
      .object({
        /** Taille de la caroncule lacrymale (petit relief rose du canthus interne). */
        caruncle: Unit.default(0.5),
        color: Hex.default('#e79a96'),
        /** 0 = angle aigu, 1 = angle arrondi. */
        roundness: Unit.default(0.4),
        /** EYE-02D : plica semilunaris (`null` = absent). */
        plica: Plica.nullable().default(null),
        /** EYE-02C (passe 28, opt-in, 0 = dégradé radial historique : octet pour octet) : relief de la caroncule — reflet humide côté lumière, ombre de modelé côté opposé, liseré sombre à sa base. Sans effet si `caruncle` = 0. */
        relief: Unit.default(0),
      })
      .strict()
      .default({}),
    outer: z.object({ roundness: Unit.default(0.2) }).strict().default({}),
  })
  .strict();

/** Pli épicanthique : repli de peau qui recouvre le canthus interne. amount = 0 : absent. */
export const EpicanthicFold = z
  .object({
    amount: Unit.default(0),
    /** Étendue vers l'intérieur de la fente (0 = pli étroit, 1 = large). */
    reach: Unit.default(0.6),
  })
  .strict();

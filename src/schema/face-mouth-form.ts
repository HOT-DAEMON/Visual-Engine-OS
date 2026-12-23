import { z } from 'zod';
import { Unit } from './primitives';

/**
 * SILHOUETTE des lèvres et VOLUMES voisins (5e passe). Contrairement aux extensions de rendu, `shape` modifie la géométrie de `mouthGeometry`
 * (tout ce qui en dérive suit : modelé, reflets, dents, vérification). Tout est neutre par défaut : rendu identique à l'octet près.
 *
 * `preset` : sept silhouettes mesurées à l'œil sur `references/levres/04.jpg`, renommées en termes anatomiques neutres (les légendes de l'image ne sont pas reprises).
 * `amount` : mélange continu entre la forme historique (0) et la silhouette (1). Les surcharges (`null` = valeur du preset) rendent la famille continue.
 */
const Opt = Unit.nullable().default(null);
export const MouthShape = z
  .object({
    preset: z.enum(['off', 'plumpRound', 'sharpBow', 'softRound', 'fullLower', 'rosebud', 'thinUpper', 'flatBow']).default('off'),
    amount: Unit.default(1),
    /** Épaisseurs (0,5 = 1×), 0 → 0,4×, 1 → 1,6×. */
    upperFull: Opt, lowerFull: Opt,
    /** Profondeur de l'arc de Cupidon et netteté de ses pics. */
    bow: Opt, sharp: Opt,
    /** Fermeture en « M » : le tubercule descend, les flancs remontent. */
    keel: Opt,
    /** Rondeur de la lèvre inférieure (0 = fuselée, 1 = carrée-pleine). */
    round: Opt,
    /** Moue : la bouche se resserre, les lèvres épaississent (volume conservé). Indépendant du preset. */
    pucker: Unit.default(0),
  })
  .strict();
export type MouthShape = z.infer<typeof MouthShape>;

/** Volumes de joue et de menton liés à la bouche. Les plis nasogéniens existent déjà (moteur de nez, `folds.ts`) et ne sont PAS dupliqués ici. */
export const MouthCheek = z
  .object({
    mode: z.enum(['off', 'on']).default('off'),
    /** Pommette qui se bombe quand les commissures montent. */
    apple: Unit.default(0.6),
    /** Fossettes à côté des commissures. */
    dimple: Unit.default(0),
    /** Fronce du mentonnier (« menton en peau d'orange ») : moue, pleurs, défi. */
    chin: Unit.default(0),
    seed: z.number().int().min(0).max(0xffffffff).default(1),
  })
  .strict();
export type MouthCheek = z.infer<typeof MouthCheek>;

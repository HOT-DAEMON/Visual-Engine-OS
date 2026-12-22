import { z } from 'zod';
import { Unit } from './primitives';

/**
 * Modelé SCULPTÉ des lèvres (4e passe, d'après les références `references/levres/`, mesures : `measures-levres.json`). Remplace l'unique tache blanche du fini
 * par des reflets qui SUIVENT la courbure des lèvres : traînée sur la crête de la lèvre inférieure, fenêtres nettes (reflets de sources étendues), arcs
 * sur les lobes de la lèvre supérieure, étincelles. Même contrat que les autres extensions : `off` = rendu identique à l'octet près.
 *
 * `zones` = brillance par région (1 = pleine, 0 = mate) : humidité LOCALISÉE (la lèvre inférieure brille davantage, les commissures moins).
 * `core` = approfondissement de la couleur le long de la ligne de fermeture (références 06, 11, 12, 17). `rim` = liseré de lumière réfléchie au bas de la
 * lèvre inférieure (références 05, 07). `planes` = modelé en plans : la lèvre supérieure regarde vers le bas (plus sombre), l'inférieure reçoit la lumière (réf. 03, 17 : rapport de luminance 1,3 à 1,75).
 */
export const MouthSculpt = z
  .object({
    mode: z.enum(['off', 'on']).default('off'),
    specular: z.object({ kind: z.enum(['soft', 'streak', 'window', 'multi']).default('streak'), strength: Unit.default(0.8), sharpness: Unit.default(0.6), spread: Unit.default(0.5), seed: z.number().int().min(0).max(0xffffffff).default(1) }).strict().default({}),
    zones: z.object({ upper: Unit.default(0.55), lower: Unit.default(1), center: Unit.default(1), edges: Unit.default(0.55) }).strict().default({}),
    core: Unit.default(0.4),
    rim: Unit.default(0.3),
    planes: Unit.default(0.4),
  })
  .strict();
export type MouthSculpt = z.infer<typeof MouthSculpt>;

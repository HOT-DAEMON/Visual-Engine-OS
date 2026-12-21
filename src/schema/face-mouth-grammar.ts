import { z } from 'zod';
import { EXPRESSION_FAMILIES } from '../face/mouth/grammar/types';
import { FAMILIES } from '../face/mouth/grammar/families';

const Unit = z.number().min(0).max(1);

/**
 * CONTRAT d'une couche d'expression de la bouche (docs/MOUTH-ENGINE-GRAMMAR.md). Ce n'est PAS un champ de `FaceParams` : la grammaire COMPILE des couches en un patch de
 * `FaceParams` (donc aucun rendu historique ne change, et la grammaire se compose avec n'importe quelle morphologie). `variant` est validée contre la famille.
 */
export const ExpressionLayerSpec = z
  .object({
    family: z.enum(EXPRESSION_FAMILIES),
    variant: z.string().optional(),
    intensity: Unit.default(1),
    side: z.union([z.literal(-1), z.literal(1)]).default(1),
    asymmetry: Unit.default(0),
    exaggeration: Unit.default(0),
    tremor: Unit.default(0),
    seed: z.number().int().min(0).max(0xffffffff).default(1),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.variant !== undefined && !(v.variant in FAMILIES[v.family].variants)) ctx.addIssue({ code: 'custom', path: ['variant'], message: `variante inconnue pour « ${v.family} » : ${v.variant}` });
  });
export type ExpressionLayerInput = z.input<typeof ExpressionLayerSpec>;

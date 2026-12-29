import { z } from 'zod';
import { Hex, Unit } from './primitives';
import { ARCH_FORMS, CHIP_KINDS, SALIVA_STATES, TOOTH_FORMS } from '../face/mouth/shared/anatomy';

/**
 * PARITÉ 2D ↔ volumétrique (docs/MOUTH2D-PARITY.md) : ce que la bouche 3D sait décrire et que le 2D ne savait pas. Même vocabulaire
 * (`face/mouth/shared/anatomy.ts`), rendu vectoriel. TOUS les défauts sont neutres : rien ne change tant qu'on ne demande rien.
 */
const Signed = z.number().min(-1).max(1);
/** Isthme du gosier (mode `oral: anatomical`) : `fauces` = présence des arcs et de la paroi (0 absent), amygdales, voile (0 abaissé … 1 relevé), luette. */
export const MouthIsthmus = z.object({ fauces: Unit.default(0), tonsils: Unit.default(0), velum: Unit.default(0.55), uvula: Unit.default(0.45) }).strict();
/** Forme et largeur d'arcade ; dépôts de tartre globaux. */
export const archShape = { arch: z.object({ form: z.enum(ARCH_FORMS).default('ovoid'), width: Signed.default(0) }).strict().default({}), stain: Unit.default(0) };
/** Anomalies propres à UNE dent. */
export const toothAnomalyShape = {
  form: z.enum(TOOTH_FORMS).default('normal'), chipKind: z.enum(CHIP_KINDS).default('corner'), crack: Unit.default(0), stain: Unit.default(0),
  /** Usure du bord libre, sillons de développement, translucidité et teinte propres (null = réglage de la denture). */
  wear: Unit.default(0), relief: Unit.default(0), translucency: Unit.nullable().default(null), color: Hex.nullable().default(null),
};
/** Gencive : pigmentation mélanique, biotype (0 fin … 0,5 neutre … 1 épais). */
export const gumTissueShape = { melanin: Unit.default(0), thickness: Unit.default(0.5) };
/** Salive dessinée : `none` = rien ; sinon les mêmes états que la 3D. `null` = quantité propre à l'état. */
export const MouthSaliva = z
  .object({ state: z.enum(['none', ...SALIVA_STATES]).default('none'), droplets: z.number().int().min(0).max(40).nullable().default(null), strings: z.number().int().min(0).max(8).nullable().default(null), thickness: Unit.default(0.5), continuity: Unit.default(0.85), seed: z.number().int().min(0).max(0xffffffff).default(1) })
  .strict();
/** Élévateurs et abaisseurs PAR CÔTÉ (L = gauche de l'image), masséters. */
export const MouthMuscles = z.object({ raiseL: Unit.default(0), raiseR: Unit.default(0), depressL: Unit.default(0), depressR: Unit.default(0), /** Saillie des masséters à l'angle de la mâchoire (le serrage la renforce). */ masseter: Unit.default(0) }).strict();
export type MouthIsthmus = z.infer<typeof MouthIsthmus>;
export type MouthSaliva = z.infer<typeof MouthSaliva>;
export type MouthMuscles = z.infer<typeof MouthMuscles>;

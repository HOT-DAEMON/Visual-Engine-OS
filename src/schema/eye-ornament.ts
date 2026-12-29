import { z } from 'zod';
import { Hex, Unit } from './primitives';

/**
 * ORNEMENT (passe 53) : atome de motif de l'iris (`iris.detail.ornaments`, unité = rayon d'iris). Une FORME, posée `count` fois le long d'une TRAJECTOIRE, avec orientation, taille, teinte et contour.
 * Repère : 0° = haut, 90° = droite, 180° = bas. Géométrie : `geometry/eye/ornament.ts` (source unique face / tête tournée / vérification).
 */
export const ORNAMENT_SHAPES = ['star', 'bar', 'dot', 'diamond', 'drop', 'crescent', 'ring', 'heart', 'moon'] as const;
export const ORNAMENT_PATHS = ['center', 'ring', 'arc', 'spiral', 'line', 'cross', 'scatter'] as const;

export const Ornament = z
  .object({
    shape: z.enum(ORNAMENT_SHAPES).default('dot'),
    path: z.enum(ORNAMENT_PATHS).default('ring'),
    count: z.number().int().min(1).max(200).default(6),
    /** Rayon de la trajectoire (demi-longueur pour `line`) ; pour `center`, décalage dans la direction `heading`. */
    radius: z.number().min(0).max(1.2).default(0.5),
    /** Ouverture (degrés) d'un arc ou d'une dispersion ; enroulement total d'une spirale. */
    span: z.number().min(10).max(1080).default(360),
    /** Direction de la trajectoire : haut 0, droite 90, bas 180, gauche 270. */
    heading: z.number().min(-180).max(360).default(0),
    /** Demi-longueur et demi-largeur d'un motif. `moon` (passe 54) : `length` = rayon du disque, `width` = épaisseur maximale du croissant (ouverture vers la droite avant `tilt`). */
    length: z.number().min(0.01).max(1.5).default(0.12),
    width: z.number().min(0.004).max(1).default(0.08),
    /** Branches d'une étoile, et facteurs de longueur par branche (répétés ; la première pointe vers `heading`). */
    points: z.number().int().min(2).max(12).default(4),
    arms: z.array(z.number().min(0.2).max(2)).min(1).max(12).default([1]),
    orient: z.enum(['radial', 'tangent', 'fixed', 'inward']).default('radial'),
    tilt: z.number().min(-180).max(180).default(0),
    /** Dégradé de taille le long de la trajectoire (−1 : grands d'abord ; 1 : petits d'abord). */
    grade: z.number().min(-1).max(1).default(0),
    /** Écart de position, d'angle et de taille tiré de la graine. */
    irregularity: Unit.default(0),
    color: Hex.default('#ffffff'),
    /** Seconde teinte, un motif sur deux. */
    color2: Hex.nullable().default(null),
    brightness: z.number().min(-1).max(1).default(0),
    saturation: z.number().min(-1).max(1).default(0),
    opacity: Unit.default(0.95),
    glow: Unit.default(0),
    fill: z.boolean().default(true),
    stroke: Hex.nullable().default(null),
    strokeWidth: z.number().min(0.004).max(0.2).default(0.025),
    /** Continuité du contour : 1 = trait plein ; en dessous, tirets de plus en plus espacés. */
    continuity: z.number().min(0.1).max(1).default(1),
  })
  .strict();

export type OrnamentSpec = z.infer<typeof Ornament>;

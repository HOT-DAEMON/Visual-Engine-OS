import { z } from 'zod';
import { Hex, Unit } from './primitives';

/**
 * PEINTURE DE L'IRIS (passe 53) : trois atomes de la grammaire commune, sans moteur par référence.
 * `iris.chroma` = le FOND peint (couleurs radiales, moitié haute / basse) ; `iris.detail.filaments` = mèches radiales ; `iris.detail.grain` = mouchetures.
 * Filaments et grain sans `color` prennent la couleur LOCALE du fond (`chromaAt`) éclaircie ou assombrie : les trois atomes restent accordés.
 */
export const IrisChroma = z
  .object({
    /** Couleurs de la moitié haute, réparties à égale distance entre les rayons `from` et `to` (fractions du rayon d'iris) ; aplat au-delà. */
    upper: z.array(Hex).min(2).max(16),
    /** Couleurs de la moitié basse ; `null` : mêmes que le haut. */
    lower: z.array(Hex).min(2).max(16).nullable().default(null),
    from: z.number().min(0).max(0.6).default(0),
    to: z.number().min(0.4).max(1).default(1),
    /** Demi-hauteur du fondu haut → bas (fraction du rayon) ; 0 = coupure franche. */
    split: Unit.default(0.6),
    opacity: Unit.default(1),
  })
  .strict();

export const IrisFilaments = z
  .object({
    count: z.number().int().min(4).max(600).default(120),
    from: z.number().min(0).max(0.9).default(0.2),
    to: z.number().min(0.1).max(1).default(0.9),
    /** Demi-largeur au milieu, fraction du rayon horizontal. */
    width: z.number().min(0.002).max(0.04).default(0.009),
    /** Courbure commune (rotation du bout, radians × 0,3). */
    curl: z.number().min(-1).max(1).default(0),
    /** Regroupement en mèches (0 = réparties, 1 = serrées autour de quelques angles). */
    clump: Unit.default(0.4),
    /** Part des filaments clairs (le reste est sombre). */
    light: Unit.default(0.6),
    /** Écart de ton avec le fond local. */
    delta: Unit.default(0.45),
    /** Ramification latérale à mi-longueur (fougères de la réf. 09). */
    branch: Unit.default(0),
    opacity: Unit.default(0.7),
    /** Part des mèches dont le bout s'enroule en VOLUTE effilée (arabesques de givre et de filigrane, réfs 06 / 09) ; 0 = aucune. */
    volute: Unit.default(0),
    color: Hex.nullable().default(null),
  })
  .strict();

export const IrisGrain = z
  .object({
    count: z.number().int().min(4).max(900).default(120),
    /** Rayon moyen d'un grain, fraction du rayon horizontal. */
    size: z.number().min(0.003).max(0.16).default(0.012),
    /** Dispersion des tailles (0 = égales ; 1 = beaucoup de petits, quelques gros). */
    spread: Unit.default(0.5),
    zone: z.enum(['all', 'upper', 'lower', 'rim', 'core']).default('all'),
    tone: z.enum(['light', 'dark', 'mix']).default('light'),
    delta: Unit.default(0.6),
    opacity: Unit.default(0.8),
    /** Bord fondu (halo autour du grain) : aquarelle, cratères, éclats diffus. */
    soft: Unit.default(0),
    /** Contour irrégulier (0 = disque ; 1 = tache très découpée). */
    ragged: Unit.default(0),
    cluster: Unit.default(0),
    color: Hex.nullable().default(null),
  })
  .strict();

export type IrisChromaSpec = z.infer<typeof IrisChroma>;
export type IrisFilamentsSpec = z.infer<typeof IrisFilaments>;
export type IrisGrainSpec = z.infer<typeof IrisGrain>;

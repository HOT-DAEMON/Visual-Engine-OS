/**
 * VOCABULAIRE ANATOMIQUE COMMUN aux deux moteurs de bouche (2D vectoriel et 3D volumétrique) : une seule liste par notion,
 * pour qu'une description passe de l'un à l'autre sans traduction. Aucune géométrie ici.
 */
export const TOOTH_FORMS = ['normal', 'peg', 'notched', 'geminated', 'hypoplastic'] as const;
export const CHIP_KINDS = ['corner', 'edge', 'notch'] as const;
export const ARCH_FORMS = ['tapered', 'ovoid', 'square'] as const;
export const SALIVA_STATES = ['dry', 'light', 'wet', 'pooling', 'strings', 'drops', 'flowing'] as const;
/** Phonème horodaté (secondes) : ce que consomment les deux moteurs de parole. */
export interface Phone { p: string; start: number; dur: number }
export type ToothForm = (typeof TOOTH_FORMS)[number];
export type ChipKind = (typeof CHIP_KINDS)[number];

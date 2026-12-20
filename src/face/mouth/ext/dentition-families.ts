import type { ToothFamily } from '../../../schema/face-mouth-ext';
import type { ToothKind } from './types';

/** Ordre des types le long de l'arcade, de la ligne médiane vers le fond (emplacement 1 = incisive centrale). */
export const KIND_OF_SLOT: readonly ToothKind[] = ['central', 'lateral', 'canine', 'premolar', 'premolar', 'molar', 'molar', 'molar'];

export interface FamilyProfile {
  /** Pointe (0 bord plat → 1 pointe), arrondi des angles, espacement (−1…+1), irrégularité (0–1), séparations dessinées (0–1). */
  readonly taper: number;
  readonly corner: number;
  readonly spacing: number;
  readonly irregularity: number;
  readonly separation: number;
  /** Largeur et hauteur relatives de chaque type (1 = incisive centrale naturelle). */
  readonly w: Readonly<Record<ToothKind, number>>;
  readonly h: Readonly<Record<ToothKind, number>>;
}
const K = (central: number, lateral: number, canine: number, premolar: number, molar: number): Record<ToothKind, number> => ({ central, lateral, canine, premolar, molar });
const NAT_W = K(1, 0.78, 0.82, 0.7, 0.85), NAT_H = K(1, 0.88, 1.08, 0.78, 0.68);
const scale = (r: Record<ToothKind, number>, k: number): Record<ToothKind, number> => K(r.central * k, r.lateral * k, r.canine * k, r.premolar * k, r.molar * k);

/**
 * Familles morphologiques : des RÈGLES réutilisables (forme, proportions par type, espacement, séparation), jamais des dessins spéciaux.
 * « Dents de requin » = pointe maximale + couronnes hautes + canines démesurées ; « continues » = contact + peu de séparations dessinées (la géométrie
 * garde des dents INDÉPENDANTES : seule leur séparation graphique change). Chaque paramètre du schéma peut surcharger la famille.
 */
export const FAMILIES: Readonly<Record<ToothFamily, FamilyProfile>> = {
  natural: { taper: 0.12, corner: 0.28, spacing: 0, irregularity: 0.05, separation: 0.55, w: NAT_W, h: NAT_H },
  square: { taper: 0.03, corner: 0.1, spacing: 0, irregularity: 0.03, separation: 0.7, w: scale(NAT_W, 1.15), h: NAT_H },
  round: { taper: 0.15, corner: 0.46, spacing: 0.04, irregularity: 0.04, separation: 0.6, w: scale(NAT_W, 1.05), h: scale(NAT_H, 0.95) },
  triangular: { taper: 0.8, corner: 0.05, spacing: 0, irregularity: 0.06, separation: 0.65, w: scale(NAT_W, 0.88), h: scale(NAT_H, 1.18) },
  shark: { taper: 1, corner: 0, spacing: 0.05, irregularity: 0.1, separation: 0.7, w: scale(NAT_W, 0.78), h: K(1.9, 1.8, 2.3, 1.7, 1.4) },
  continuous: { taper: 0.1, corner: 0.2, spacing: -0.04, irregularity: 0.02, separation: 0.1, w: scale(NAT_W, 1.02), h: NAT_H },
  spaced: { taper: 0.12, corner: 0.3, spacing: 0.55, irregularity: 0.05, separation: 0.6, w: scale(NAT_W, 0.92), h: NAT_H },
  irregular: { taper: 0.2, corner: 0.3, spacing: 0.05, irregularity: 0.7, separation: 0.65, w: NAT_W, h: NAT_H },
  exaggerated: { taper: 0.35, corner: 0.2, spacing: 0.02, irregularity: 0.1, separation: 0.6, w: K(1.35, 0.9, 1.3, 0.8, 0.8), h: K(1.35, 0.95, 1.9, 0.75, 0.65) },
};

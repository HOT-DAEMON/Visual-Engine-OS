/**
 * Dimensions coronaires adultes moyennes (mm) : [largeur mésio-distale, hauteur, épaisseur vestibulo-linguale], positions 1 (incisive centrale) → 7 (2e molaire).
 * Les largeurs sont accordées aux rapports de Bolton (antérieur ≈ 77,2 %, global ≈ 91,3 %) : `verify/anatomy.ts` les contrôle.
 */
export type Dim = readonly [number, number, number];
export const UPPER: readonly Dim[] = [[8.5, 10.5, 7], [6.5, 9, 6], [7.6, 10, 8], [7, 8.5, 9], [6.8, 8.2, 9], [10.4, 7.5, 11], [9.8, 7, 11], [8.8, 6.4, 10.5]];
export const LOWER: readonly Dim[] = [[5.2, 9, 6], [5.7, 9.5, 6.5], [6.7, 10.8, 7.5], [7, 8.6, 7.5], [7.1, 8, 8], [11.2, 7.5, 10.5], [10.7, 7, 10], [10.2, 6.6, 9.8]];
export type Kind = 'central' | 'lateral' | 'canine' | 'premolar' | 'molar';
export const KINDS: readonly Kind[] = ['central', 'lateral', 'canine', 'premolar', 'premolar', 'molar', 'molar', 'molar'];

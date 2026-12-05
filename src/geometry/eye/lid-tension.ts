import { clamp } from '../../core/math';
import type { EyeSpec } from '../../schema';

/**
 * « Tension des paupières » (passe 29, spec EYE-01 : contraction · relâchement). Source UNIQUE des facteurs, lue par le rendu (bande `lids.upper`, bourrelet et pli de `lids.lower`, netteté du pli) et par la
 * vérification. t > 0 : contraction (peau tendue : bombement aplati, bande de peau réduite, pli net) ; t < 0 : relâchement (peau molle : bombement gonflé, bande plus haute, pli estompé) ; 0 = neutre exact (facteur 1).
 */
export interface LidTensionFactors { readonly upper: number; readonly lower: number }
export const NO_TENSION: LidTensionFactors = { upper: 0, lower: 0 };
export const lidTension = (eye: Pick<EyeSpec, 'lids'>): LidTensionFactors => {
  const t = eye.lids.tension;
  return t ? { upper: clamp(t.upper, -1, 1), lower: clamp(t.lower, -1, 1) } : NO_TENSION;
};
/** Bombement : contraction → jusqu'à 35 % (peau tendue, presque plate) ; relâchement → jusqu'à 1,6 × (poche). */
export const bulgeScale = (t: number): number => (t >= 0 ? 1 - 0.65 * t : 1 - 0.6 * t);
/** Hauteur de la bande de peau entre le bord libre et le pli : contraction → 65 % ; relâchement → 1,4 ×. */
export const reachScale = (t: number): number => (t >= 0 ? 1 - 0.35 * t : 1 - 0.4 * t);
/** Courbure du pli inférieur : une peau tendue le creuse moins (× 0,5) ; une peau molle plus (× 1,4). */
export const sagScale = (t: number): number => (t >= 0 ? 1 - 0.5 * t : 1 - 0.4 * t);
/** Netteté du pli supérieur : opacité × (1 + 0,35 t), largeur × (1 − 0,3 t) ; au relâchement, le trait s'estompe et s'élargit. */
export const creaseCrispness = (t: number): { readonly opacity: number; readonly width: number } => ({ opacity: 1 + 0.35 * t, width: 1 - 0.3 * t });
/** Gonflement du bourrelet inférieur sous COMPRESSION (passe 30, `lids.compression.lower`) : la peau repoussée vers le haut gonfle le bourrelet, jusqu'à × 1,5 à compression 1. Source unique : lower-lid.ts et lid-compression.ts. */
export const COMPRESSION_BULGE = 0.5;
export const compressionBulgeScale = (c: number): number => 1 + COMPRESSION_BULGE * c;

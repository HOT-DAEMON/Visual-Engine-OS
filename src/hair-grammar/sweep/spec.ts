import { prng } from '../vec';

/**
 * FAMILLE « NAPPE BALAYÉE » (passe 47, réf. 05 : longs lisses à raie latérale). La coiffure n'est PAS un paquet de mèches en bandes : ce sont quelques grandes surfaces courbes, des séparations en lentille (effilées aux deux bouts),
 * une sous-couche sombre et des reflets anguleux. STATUT : toutes les valeurs sont LUES à l'œil sur UNE image de trois-quarts (atlas 05) puis transposées de face : DÉDUITES, aucune n'est mesurée sur pixels.
 * Unités : H = hauteur de tête ; t = 0 sommet du crâne, 1 menton ; s = écart à l'axe du visage.
 */
export interface SweepHairSpec {
  readonly seed: number;
  readonly side: 1 | -1;      // sens du balayage : +1 = raie à gauche de l'image, nappe vers la droite
  readonly part: number;      // |abscisse| de la raie
  readonly hairT: number;     // ordonnée de la lisière à la raie
  readonly templeT: number;   // ordonnée où la nappe rejoint la tempe opposée
  readonly crown: number;     // volume au-dessus du crâne (H)
  readonly wNear: number; readonly wFar: number;   // demi-largeurs : côté de la raie / côté balayé
  readonly length: number;    // ordonnée des pointes les plus basses
  readonly tuck: boolean;     // cheveux passés derrière l'oreille du côté balayé
  readonly tips: number;      // pointes terminales par côté (2-4)
  readonly wave: number; readonly waveK: number;   // ondulation douce des longueurs
  readonly flow: number;      // séparations internes par côté (2-4)
  readonly teeth: number; readonly shine: number;  // reflet de calotte : nombre de dents, épaisseur (H)
}
export const SWEEP_RANGES = {
  part: [0.1, 0.2], hairT: [0.17, 0.225], templeT: [0.35, 0.41], crown: [0.075, 0.125], wNear: [0.47, 0.52], wFar: [0.5, 0.58], length: [1.22, 1.55], tips: [2, 4], wave: [0, 0.028], waveK: [7, 11], flow: [2, 4], teeth: [6, 10], shine: [0.035, 0.06],
} as const;

export function sampleSweepHair(seed: number): SweepHairSpec {
  const g = prng(seed * 911 + 47); const R = SWEEP_RANGES;
  const u = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * g();
  const n = (r: readonly [number, number]): number => r[0] + Math.floor(g() * (r[1] - r[0] + 1));
  return { seed, side: g() < 0.5 ? 1 : -1, part: u(R.part), hairT: u(R.hairT), templeT: u(R.templeT), crown: u(R.crown), wNear: u(R.wNear), wFar: u(R.wFar), length: u(R.length), tuck: g() < 0.5, tips: n(R.tips), wave: u(R.wave), waveK: u(R.waveK), flow: n(R.flow), teeth: n(R.teeth), shine: u(R.shine) };
}

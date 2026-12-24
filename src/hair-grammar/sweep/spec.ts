import { prng } from '../vec';

/**
 * FAMILLE « NAPPE BALAYÉE » (réf. 05 : longue chevelure à raie latérale). La coiffure n'est PAS un paquet de mèches en bandes : ce sont DEUX nappes (côté de la raie, côté balayé) tendues entre des guides, une masse
 * arrière et des sous-couches. Passe 48 : longueurs jusqu'à la taille, mèches de surface, plis qui prolongent les creux des pointes, oreille calée sur celle du moteur.
 * STATUT : couleurs MESURÉES sur la réf. 05 ; formes LUES à l'œil sur UNE image de trois-quarts puis transposées de face (DÉDUITES).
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
  readonly length: number;    // ordonnée des pointes du côté balayé
  readonly nearRatio: number; // longueur du côté raie rapportée à l'autre
  readonly flare: number;     // évasement du bas (courbe en S)
  readonly tuck: boolean;     // cheveux passés derrière l'oreille du côté balayé
  readonly tipsFar: number; readonly tipsNear: number;   // grandes pointes par côté
  readonly wave: number; readonly waveK: number;   // ondulation douce des longueurs
  readonly teeth: number; readonly shine: number;  // reflet de calotte : nombre de dents, demi-épaisseur (unité u)
  readonly drift: number;      // geste commun : dérive des longueurs vers le côté balayé (H)
  readonly lift: number;       // surélévation du dôme côté balayé (H) : volume soulevé après la raie
  readonly roots: number;      // nombre de traits de racine qui partent de la raie, côté balayé
  readonly cut: HemCut;        // passe 51 : COUPE des longueurs du dos (en U, en V, ou en diagonale vers le côté balayé)
  readonly flow: 'sleek' | 'wavy';   // passe 51 : longueurs LISSES (réf. 05) ou ONDULÉES (même charpente, déformation commune à toutes les pièces)
  readonly tendril: boolean;   // passe 51 : une mèche fine encadre la joue côté raie
}
export const HEM_CUTS = ['u', 'v', 'diagonal'] as const;
export type HemCut = (typeof HEM_CUTS)[number];
export const SWEEP_RANGES = {
  part: [0.12, 0.2], hairT: [0.165, 0.21], templeT: [0.4, 0.44], crown: [0.085, 0.125], wNear: [0.45, 0.49], wFar: [0.52, 0.58], length: [1.72, 2.04], nearRatio: [0.76, 0.87], flare: [0.035, 0.13],
  tipsFar: [2, 3], tipsNear: [2, 2], wave: [0, 0.022], waveK: [5, 8], teeth: [3, 5], shine: [0.062, 0.08],
  drift: [0.015, 0.085], lift: [0.008, 0.034], roots: [3, 4],
} as const;

export function sampleSweepHair(seed: number): SweepHairSpec {
  const g = prng(seed * 911 + 47); const R = SWEEP_RANGES;
  const u = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * g();
  const n = (r: readonly [number, number]): number => r[0] + Math.floor(g() * (r[1] - r[0] + 1));
  return { seed, side: g() < 0.5 ? 1 : -1, part: u(R.part), hairT: u(R.hairT), templeT: u(R.templeT), crown: u(R.crown), wNear: u(R.wNear), wFar: u(R.wFar), length: u(R.length), nearRatio: u(R.nearRatio), flare: u(R.flare), tuck: g() < 0.65,
    tipsFar: n(R.tipsFar), tipsNear: n(R.tipsNear), wave: u(R.wave), waveK: u(R.waveK), teeth: n(R.teeth), shine: u(R.shine), drift: u(R.drift), lift: u(R.lift), roots: n(R.roots), cut: HEM_CUTS[Math.floor(g() * HEM_CUTS.length)]!,
    flow: g() < 0.4 ? 'wavy' : 'sleek', tendril: g() < 0.55 };   // tirés EN DERNIER : les autres paramètres ne changent pas
}

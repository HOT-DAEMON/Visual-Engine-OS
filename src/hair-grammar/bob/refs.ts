import { widenBounds } from '../descriptors/family';
import { SLEEK_RANGES } from '../sleek/spec';
import M from './bob-measures.json';

/**
 * PLAGES DE LA FAMILLE « CARRÉ » (bob), passe 31. Trois statuts, jamais mélangés :
 *   MESURÉ (pixels)  : référence 06 seule (de face, fond blanc) — `scripts/hair-grammar/measure-bob.py` → `bob-measures.json` : ourlet, largeur, profil de largeur, rugosité, couleur racine → pointe par percentiles.
 *   LU À L'ŒIL       : références 02, 25, 56 (trois-quarts, fond ou lumière qui ne se segmente pas) : seulement la POSITION de l'ourlet par rapport au menton et le sens des pointes, ±0,06 Fh d'incertitude. Pas une mesure.
 *   INCONNU          : nuque, volume arrière, profondeur latérale (aucune vue arrière ni de profil), nombre et largeur de mèches fines (non isolables sans segmentation par fibre).
 * UNITÉ : 1 Fh = hauteur bord de frange → menton = 1 − fringeT moyen ≈ 0,605 H du moteur (recoupé en largeur : visage de la 06 ≈ 310 px mesuré à l'image contre 301 px prédits par FACE_W_H × 264 / 0,605).
 * Toutes les plages sont PROVISOIRES : 1 mesure + 3 lectures. `widenBounds` (règle commune des familles) élargit d'elle-même, et d'un plancher déclaré, ce qu'un si petit échantillon ne peut pas borner.
 */
export const FH = 1 - (SLEEK_RANGES.fringeT[0] + SLEEK_RANGES.fringeT[1]) / 2;
const v = (k: keyof typeof M): number => (M[k] as { v: number }).v;
/** Ourlet : t du bas des rideaux, repère du moteur (menton = 1). */
const HEM_REF06 = 1 + v('coupe.ourlet_sous_menton') * FH;
const EYE_UNC = 0.06 * FH;   // incertitude d'une lecture à l'œil
export const BOB_SAMPLES = {
  hem: [HEM_REF06, 1.0 + 0.0 * FH, 0.98, 1.05],   // 06 mesuré ; 56 (ourlet au menton), 02 (à la mâchoire), 25 (sous le menton) lus à l'œil
  hemAsym: [Math.abs(v('coupe.ourlet_asymetrie')) * FH],   // mesuré sur 06 seule ; les 3/4 ne se comparent pas (perspective)
  width: [v('coupe.largeur_max') * FH],   // largeur TOTALE de la silhouette (H), mesurée sur 06
  widthProfile: [v('coupe.largeur_a_25pc'), v('coupe.largeur_a_50pc'), v('coupe.largeur_a_75pc')],   // fractions de la largeur max à 25 / 50 / 75 % de la hauteur (06)
  endSpread: [v('coupe.relevee_pointes')],   // demi-largeur de la bande d'ourlet / demi-largeur max (06)
  roughness: [v('contour.rugosite')],   // périmètre / périmètre de l'enveloppe convexe (06) : 1 = lisse
};
/** Étagement de matière racine → pointe MESURÉ sur 06 (L* percentiles creux / base / reflet), converti en facteurs : contraste de la pointe / contraste de la racine. */
export const BOB_COLOR = {
  root: { low: v('couleur.racine.L_creux'), base: v('couleur.racine.L_base'), high: v('couleur.racine.L_reflet') },
  mid: { low: v('couleur.milieu.L_creux'), base: v('couleur.milieu.L_base'), high: v('couleur.milieu.L_reflet') },
  tip: { low: v('couleur.pointe.L_creux'), base: v('couleur.pointe.L_base'), high: v('couleur.pointe.L_reflet') },
} as const;
export const BOB_CONTRAST_GROWTH = (BOB_COLOR.tip.high - BOB_COLOR.tip.low) / (BOB_COLOR.root.high - BOB_COLOR.root.low);   // > 1 : le contraste GRANDIT vers la pointe (06 : creux plus profonds ET reflets plus forts)
const span = (xs: readonly number[], floor: number, n = xs.length): readonly [number, number] => { const b = widenBounds(Math.min(...xs), Math.max(...xs), n, floor, true); return [b.lo, b.hi]; };
export const BOB_MEASURED = {
  hem: span(BOB_SAMPLES.hem, EYE_UNC + 0.02),
  hemAsym: [0, widenBounds(0, BOB_SAMPLES.hemAsym[0] as number, 1, 0.04, false).hi] as const,   // une seule mesure : plancher seul
  width: span(BOB_SAMPLES.width, 0.16, 2),   // 1 mesure seulement : la largeur des autres coupes est INCONNUE ; la borne basse vient d'un plancher DÉDUIT (une tête ne peut pas être plus étroite que ses joues + un rideau)
  spread: span(BOB_SAMPLES.endSpread, 0.25, 2),
  roughness: span(BOB_SAMPLES.roughness, 0.3, 2),
} as const;

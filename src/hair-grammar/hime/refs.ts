import { widenBounds } from '../descriptors/family';
import { FACE_W_H } from '../buns/refs';
import { FRINGE_MEASURE } from './fringe-data';

/**
 * PLAGES DE LA FAMILLE « FRANGE EN PAQUETS + RIDEAUX EFFILÉS » (passe 29, références 04 et 47 ; docs/HAIR-HIME-FAMILY.md).
 * Source unique des nombres : `fringe-data.ts` (généré de `measure-fringe.py`). Seules deux références montrent une frange nette de face : les plages sont PROVISOIRES (bornes `unbiased`, `widenBounds`).
 * Ce qui est OBSERVÉ (lu sur grille ou mesuré) : fentes (position, sommet, profondeur, largeur au bas), hauteur de frange, reflets de 04, profil de ton racine → pointe, éventail de directions.
 * Ce qui est DÉDUIT (lecture à l'œil) : forme des rideaux, nombre de paquets par groupe, décalage de la pointe ; ce qui est INCONNU : le dos de la tête (aucune des deux références ne le montre).
 */
type Ref = (typeof FRINGE_MEASURE)[keyof typeof FRINGE_MEASURE];
const REFS: readonly Ref[] = Object.values(FRINGE_MEASURE);
/** Les fentes qui coupent la frange par le bas : on écarte la raie latérale de 04 (sommet à 24 % de la hauteur : ce n'est pas une fente de paquet mais la séparation de la masse). */
const slitsOf = (r: Ref): readonly Ref['slits'][number][] => r.slits.filter((s) => s.apex_t >= 0.5);
const all = <T>(f: (r: Ref) => readonly T[]): T[] => REFS.flatMap((r) => [...f(r)]);
const span = (xs: readonly number[], floor: number): readonly [number, number] => { const lo = Math.min(...xs); const hi = Math.max(...xs); const b = widenBounds(lo, hi, xs.length, floor, true); return [b.lo, b.hi]; };

/** Échantillons mesurés (W ou fraction de la frange). */
export const SAMPLES = {
  apexT: all((r) => slitsOf(r).map((s) => s.apex_t)),
  depthT: all((r) => slitsOf(r).map((s) => s.depth_t)),
  bottomW: all((r) => slitsOf(r).map((s) => s.bottom_w_W)),
  spacingW: all((r) => r.slit_spacing_W.filter((x) => x < 0.25)),   // 0,314 de 47 = une fente MANQUANTE (deux groupes), pas un groupe large
  bangH: REFS.map((r) => r.bang_h_W), spanW: REFS.map((r) => r.span_W),
  glossT: all((r) => r.gloss.map((g) => g.t)), glossW: all((r) => r.gloss.map((g) => g.w_W)), glossH: all((r) => r.gloss.map((g) => g.h_W)),
  tipShade: REFS.map((r) => { const m = r.tone.filter((t) => t.t > 0.3 && t.t < 0.65 && t.L_med !== null); const z = r.tone.filter((t) => t.t > 0.8 && t.L_med !== null); return (z.reduce((s, t) => s + (t.L_med as number), 0) / z.length - m.reduce((s, t) => s + (t.L_med as number), 0) / m.length) / 100; }),
};
/** Conversions W → H (largeur du visage du moteur). */
export const toH = (w: number): number => w * FACE_W_H;
/** Plages (H sauf mention) : fentes, groupes, reflets. Le plancher de chaque `span` est une tolérance de mesure (lecture sur grille ≈ 4 px ≈ 0,01 W). */
export const HIME_MEASURED = {
  apexT: span(SAMPLES.apexT, 0.04), depthT: span(SAMPLES.depthT, 0.04), bottomW: [toH(span(SAMPLES.bottomW, 0.008)[0]), toH(span(SAMPLES.bottomW, 0.008)[1])] as const,
  spacing: [toH(span(SAMPLES.spacingW, 0.02)[0]), toH(span(SAMPLES.spacingW, 0.02)[1])] as const,
  glossT: span(SAMPLES.glossT, 0.05), glossW: [toH(span(SAMPLES.glossW, 0.01)[0]), toH(span(SAMPLES.glossW, 0.01)[1])] as const, glossH: [toH(span(SAMPLES.glossH, 0.01)[0]), toH(span(SAMPLES.glossH, 0.01)[1])] as const,
  tipShade: span(SAMPLES.tipShade, 0.02),   // différence de luminance (0-1) entre le tiers bas et le milieu de la frange : NÉGATIVE (la pointe est plus sombre)
} as const;
/** Éventail des directions (angle des mèches à la verticale, ° ; + = pointe vers la droite de l'image) : relevé des deux références, fenêtres cohérentes (≥ 0,5) hors haut (zone de la raie, directions non définies). */
export const FAN_TOP = 18;   // ° : divergence des mèches à t ≈ 0,4 de la frange (côté gauche : −15…−20°, côté droit : +25° sur 47) — observée
export const FAN_TIP = 12;   // ° : convergence des pointes vers l'axe à t ≈ 0,9 (47 : 3-13° ; 04 : jusqu'à 50° au biseau) — observée, plafonnée à 12° par prudence (04 = bord incliné, pas une règle)

import { widenBounds } from '../descriptors/family';
import { FACE_W_H } from '../buns/refs';
import { REF60 } from './sleek-data';

/**
 * PLAGES DE LA FAMILLE « LONGS LISSES À MÈCHES FUSELÉES » (passe 30). Source unique des nombres : `sleek-data.ts` (généré de `measure-strand-material.py`, référence 60 : tutoriel de reflets + tête de cheveux rouges).
 * UNE seule image : toutes les plages sont PROVISOIRES (bornes `unbiased` de `widenBounds` : avec n échantillons l'étendue observée n'en couvre qu'une part, la plage s'élargit d'elle-même).
 * OBSERVÉ (mesuré sur pixels) : position / largeur / contraste du reflet, ombre derrière le reflet, peigne, effilage des mèches fines, hauteur de frange, écart entre pointes, asymétrie gauche-droite.
 * DÉDUIT (lecture à l'œil de 50 et 28) : mèches latérales (nombre, longueur), arrière de la tête. INCONNU : tout ce que ces images ne montrent pas (nuque, 3/4, mèches cachées derrière d'autres mèches).
 */
const span = (xs: readonly number[], floor: number): readonly [number, number] => { const b = widenBounds(Math.min(...xs), Math.max(...xs), xs.length, floor, true); return [b.lo, b.hi]; };
const W = FACE_W_H;   // 1 W (largeur du visage) en H du moteur
const M = REF60.material; const T = REF60.taper; const Hd = REF60.head;
const sw = [M.vertical, M.horizontal] as const;

/** Échantillons bruts (pour les tests et les docs) : ce que chaque vignette / mèche a donné. */
export const SAMPLES = {
  hlU: [M.vertical.highlight_u, M.horizontal.highlight_u, M.fan.highlight_u], hlW: sw.map((s) => s.highlight_fwhm), troughAfter: [M.vertical.trough_after, M.horizontal.trough_after, M.fan.trough_after],
  troughRatio: [M.vertical.trough_ratio, M.horizontal.trough_ratio, M.fan.trough_ratio], recovery: [M.vertical.recovery, M.horizontal.recovery, M.fan.recovery], contrast: [M.vertical.contrast, M.horizontal.contrast, M.fan.contrast],
  teeth: sw.map((s) => s.comb_teeth), combAmp: sw.map((s) => s.comb_run_std / s.highlight_fwhm), peakWW: [...T.peak_width_W], tailW: [...T.peak_dist_from_tip_W], rootRatio: T.width_at_80px_over_peak.map((x) => Math.min(1, x)),
};
export const SLEEK_MEASURED = {
  // matière (fractions de la longueur de la mèche)
  hlU: span(SAMPLES.hlU, 0.04), hlW: span(SAMPLES.hlW, 0.012), troughAfter: span(SAMPLES.troughAfter, 0.02), troughRatio: span(SAMPLES.troughRatio, 0.03), recovery: span(SAMPLES.recovery, 0.03),
  contrast: span(SAMPLES.contrast, 0.2), teeth: span(SAMPLES.teeth, 1), combAmp: span(SAMPLES.combAmp, 0.05),
  // géométrie d'une mèche (H)
  peakW: [span(SAMPLES.peakWW, 0.006)[0] * W, span(SAMPLES.peakWW, 0.006)[1] * W] as const, tail: [span(SAMPLES.tailW, 0.03)[0] * W, span(SAMPLES.tailW, 0.03)[1] * W] as const, rootK: span(SAMPLES.rootRatio, 0.05),
  // tête (H) : hauteur de frange, écart entre pointes, asymétrie de la masse de côté
  bangH: [(Hd.bang_h_W - 0.1) * W, (Hd.bang_h_W + 0.1) * W] as const, tipSpacing: [(Hd.tip_spacing_W - 0.02) * W, (Hd.tip_spacing_W + 0.02) * W] as const,
  asym: Math.abs(Hd.left_mass_W - Hd.right_mass_W) * W,
} as const;
export const toH = (w: number): number => w * W;
/** Profil du bord bas de la frange : (x_W depuis l'axe, y_W sous le milieu du bord) ; le bord DESCEND vers les tempes (les rideaux encadrent le visage). */
export const EDGE_PROFILE = Hd.edge_profile.map((p) => [p.x_W * W, p.y_below_centre_edge_W * W] as const);

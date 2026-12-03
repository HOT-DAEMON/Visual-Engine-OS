import type { OpeningGeometry } from './opening';
import { cubicAt, type Vec } from './primitives';

/**
 * EYE-03E / EYE-03H (passe 28) — géométrie PARTAGÉE par le rendu (render/eye/micro-render.ts) et la vérification (verify/eye-skin.ts) : l'arc spéculaire de la cornée et les
 * bandes d'ombre de contact des paupières. Une seule définition : la règle lit exactement ce que le rendu dessine (fonctions pures, repère local de l'œil).
 */
export const GLOSS_ARC_HALF_SPAN = 0.62;   // rad : demi-ouverture de l'arc spéculaire autour de la direction de la lumière
export const GLOSS_ARC_RADIUS = 0.86;      // fraction du rayon d'iris : l'arc suit le dôme, un peu en retrait du limbe
export const WEAR_GLOSS_LOSS = 0.85;       // part de la brillance que `wear` = 1 éteint

export interface GlossArc { readonly a0: number; readonly a1: number; readonly rx: number; readonly ry: number; readonly mid: number }
/** Arc spéculaire : centré sur la direction (2D) du vecteur demi-angle ; lumière de face = en haut. */
export function glossArc(irisRx: number, irisRy: number, half: Vec): GlossArc {
  const mid = Math.hypot(half.x, half.y) < 1e-6 ? -Math.PI / 2 : Math.atan2(half.y, half.x);
  return { a0: mid - GLOSS_ARC_HALF_SPAN, a1: mid + GLOSS_ARC_HALF_SPAN, rx: irisRx * GLOSS_ARC_RADIUS, ry: irisRy * GLOSS_ARC_RADIUS, mid };
}
export const glossArcPoint = (arc: GlossArc, c: Vec, a: number): Vec => ({ x: c.x + arc.rx * Math.cos(a), y: c.y + arc.ry * Math.sin(a) });
/** Brillance effective : `wear` l'éteint. */
export const effectiveGloss = (gloss: number, wear: number): number => gloss * (1 - WEAR_GLOSS_LOSS * wear);

export interface ContactBand { readonly dy: number; readonly width: number; readonly spread: number; readonly alpha: number }
/** Bandes d'ombre de contact : décalage vertical (vers l'intérieur du globe), largeur du trait, flou et opacité (0 → absente). */
export function lidContactBands(h: number, lc: { readonly depth: number; readonly lower: number; readonly softness: number }, fine: number): { readonly upper: ContactBand | null; readonly lower: ContactBand | null } {
  const sf = 0.25 + 1.5 * lc.softness;
  return {
    upper: lc.depth > 0 && fine > 0 ? { dy: h * (0.04 + 0.2 * lc.depth), width: h * (0.07 + 0.1 * lc.depth), spread: h * 0.03 * sf, alpha: lc.depth * 0.34 * fine } : null,
    lower: lc.lower > 0 && fine > 0 ? { dy: -h * 0.025, width: h * 0.045, spread: h * 0.025 * sf, alpha: lc.lower * 0.3 * fine } : null,
  };
}

/** EYE-02G (passe 28) : courbe du liseré du bord lacrymal — tiers INTERNE du bord inférieur (t de 0,62 à 1 depuis le canthus externe), décalée de `dy` vers l'intérieur du globe. */
export const TEAR_RIDGE_T0 = 0.62;
export function tearRidgeCurve(g: OpeningGeometry, dy: number, n = 10): Vec[] {
  const pts: Vec[] = [];
  for (let i = 0; i <= n; i++) { const e = cubicAt(g.po, g.l1, g.l2, g.pi, TEAR_RIDGE_T0 + (1 - TEAR_RIDGE_T0) * (i / n)); pts.push({ x: e.x, y: e.y + dy }); }
  return pts;
}

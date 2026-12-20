import { luminance } from '../core/color';
import { dominantColor } from '../materials';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import { flowerOutlines, flowerBase } from '../render/eye/iris-flower';
import { halftoneDots } from '../render/eye/iris-halftone';
import { irisFrame, irisPalette } from '../render/eye/iris-strands';
import { lighten } from '../core/color';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 48 — vérification de l'iris-fleur (`iris.detail.flower`) et de la trame de points (`iris.detail.halftone`) : géométrie, anatomie, style.
 * Lit les mêmes fonctions que le rendu (`petalOutlines`, `halftoneDots`, `irisPupilRho`). Silencieuse pour un œil qui n'allume ni l'un ni l'autre. Bornes interprétées (aucune référence ne les mesure).
 */
export const IRIS48 = {
  /** Style : écart de luminance minimal entre l'atome et l'iris pour qu'il se lise. */
  contrast: 0.08,
  /** Style : nombre minimal de points de trame retenus (en dessous, la trame ne se lit plus comme un motif). */
  minDots: 24,
  /** Style : rayon minimal d'un point de trame, en pixels de rendu, pour qu'il se voie à la taille de l'œil. */
  minDotPx: 0.8,
} as const;

export function checkIris48(eye: EyeSpec, irisRx: number, ppu: number): Check[] {
  const d = eye.iris.detail; if (!d || (!d.flower && !d.halftone)) return [];
  const out: Check[] = []; const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); const base = irisPalette(eye.iris.material.base); const irisL = luminance(base.mid);
  if (d.flower) {
    const o = d.flower; const rhoP = irisPupilRho(eye.pupil.shape, eye.pupil.size); const b = flowerBase(o, rhoP);
    const petals = flowerOutlines(f, o, b, eye.seed); const rhos = petals.flatMap((p) => p.pts.map((q) => Math.hypot(q.x, q.y)));
    out.push(check('geometry', 'flower-finite', '==', Number(petals.length === o.count && petals.every((p) => p.pts.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)))), 1, 'un pétale n’est pas fini ou leur nombre ne vaut pas `count`'));
    out.push(check('geometry', 'flower-inside-iris', '<=', Math.max(...rhos), 1, 'un pétale sort de l’iris'));
    out.push(check('anatomy', 'flower-clear-of-pupil', '>=', Math.min(...rhos), rhoP, 'un pétale recouvre la pupille (les pétales naissent à son bord)'));
    if (!o.tint) out.push(check('style', 'iris48-contrast', '>=', Math.abs(luminance(lighten(base.light, 0.5)) - irisL), IRIS48.contrast, 'les pétales (teinte par défaut) ne contrastent pas avec l’iris', 'warn'));
    else out.push(check('style', 'iris48-contrast', '>=', Math.abs(luminance(o.tint) - irisL), IRIS48.contrast, 'les pétales ne contrastent pas avec l’iris : la fleur ne se lit pas', 'warn'));
    out.push(check('style', 'flower-size-px', '>=', (o.reach - b) * irisRx * ppu, 3, 'les pétales font moins de 3 px de long à cette taille (paramètre orphelin)', 'warn'));
  }
  if (d.halftone) {
    const o = d.halftone; const dots = halftoneDots(f, o);
    out.push(check('geometry', 'halftone-inside-iris', '<=', Math.max(0, ...dots.map((p) => Math.hypot(p.x, p.y))), 1.03, 'un point de la trame sort de l’iris'));
    out.push(check('style', 'halftone-dots', '>=', dots.length, IRIS48.minDots, 'la trame compte moins de 24 points : elle ne se lit plus comme un motif', 'warn'));
    const rMax = Math.max(0, ...dots.map((p) => p.r)) * irisRx;
    out.push(check('style', 'halftone-dot-px', '>=', rMax * ppu, IRIS48.minDotPx, 'le plus grand point de la trame fait moins de 0,8 px à cette taille (paramètre orphelin)', 'warn'));
    const colL = o.color ? luminance(o.color) : luminance(lighten(base.light, 0.7));
    out.push(check('style', 'iris48-contrast', '>=', Math.abs(colL - irisL), IRIS48.contrast, 'les points de la trame ne contrastent pas avec l’iris', 'warn'));
  }
  void dominantColor;
  return out;
}

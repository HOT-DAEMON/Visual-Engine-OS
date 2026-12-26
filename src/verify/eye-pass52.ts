import { luminance } from '../core/color';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 52 — VÉRIFICATION de l'habillage (`lids.paint`) et du contour d'iris (`iris.contour`) : géométrie, anatomie, style. Bornes INTERPRÉTÉES.
 * Les plis recombinés et l'encre déformée sont bornés à la source (`envelope-ink.ts`) et par `shape-ink-bounded`.
 */
export const PASS52 = {
  /** Anatomie : une ombre portée reste au moins à cette distance de luminance SOUS un blanc d'œil (sinon ce n'est pas une ombre). */
  castMaxLuminance: 0.6,
  /** Géométrie : marge entre le creux d'un feston et le bord de la pupille (fraction du rayon d'iris). */
  contourPupilMargin: 0.12,
} as const;

export function checkPass52(eye: EyeSpec): Check[] {
  const out: Check[] = [];
  const p = eye.lids.paint;
  if (p?.cast) out.push(check('anatomy', 'paint-cast-is-shadow', '<=', luminance(p.cast), PASS52.castMaxLuminance, 'l’ombre portée teintée est aussi claire que la sclère : elle ne se lit pas comme une ombre'));
  if (p?.line) out.push(check('style', 'paint-line-reads', '<=', luminance(p.line), PASS52.castMaxLuminance, 'le liner teinté est trop clair pour border la sclère', 'warn'));
  if (p?.halo && p.haloStrength > 0) out.push(check('style', 'paint-halo-behind-ink', '>=', luminance(p.halo), 0.04, 'le fard est aussi sombre que l’encre : il avale les cils', 'warn'));
  const c = eye.iris.contour;
  if (c) out.push(check('geometry', 'iris-contour-clear-of-pupil', '>=', 1 - c.depth, irisPupilRho(eye.pupil.shape, eye.pupil.size) + PASS52.contourPupilMargin, 'le creux des festons entame la pupille'));
  return out;
}

import { dominantColor } from '../materials';
import { luminance } from '../core/color';
import { irisPupilRho } from '../geometry/eye/pupil-follow';
import { chromaAt, grainPoints } from '../render/eye/iris-paint';
import { ornamentShapes } from '../geometry/eye/ornament';
import type { OrnamentSpec } from '../schema/eye-ornament';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 53 — VÉRIFICATION de la peinture d'iris (`iris.chroma`, `detail.filaments`, `detail.grain`) : géométrie, anatomie, style. Mêmes fonctions que le rendu.
 * Bornes INTERPRÉTÉES, choisies pour signaler un atome orphelin (dessiné nulle part) ou un iris illisible ; la fidélité aux références se mesure sur les pixels
 * (`scripts/eye-refs/iris_polar.py`, test `eye-pass53`).
 */
export const PAINT53 = {
  /** Géométrie : débord maximal d'un grain hors du disque (rogné au limbe au-delà). */
  grainReach: 1.04,
  /** Style : part maximale du disque couverte par un jeu de grain (au-delà, le fond et les motifs disparaissent). */
  grainCover: 0.6,
  /** Anatomie : écart de luminance minimal entre le bord de l'iris et la sclère (le limbe doit se lire). */
  limbusContrast: 0.08,
  /** Style : écart de luminance minimal entre la pupille et l'iris qui l'entoure. */
  pupilContrast: 0.08,
} as const;

/** Clarté perçue 0..1 (racine cubique de la luminance linéaire, proche de L*). */
const perceived = (hex: string): number => Math.cbrt(luminance(hex));

export function checkIrisPaint(eye: EyeSpec): Check[] {
  const out: Check[] = [];
  const ch = eye.iris.chroma;
  const d = eye.iris.detail;
  const shapes = (o: OrnamentSpec, i: number) => ornamentShapes(o, eye.seed + i * 4099);
  // Géométrie : une couche dont aucun sommet ne tombe dans son disque est peinte hors champ (paramètre orphelin).
  d?.ornaments?.forEach((o, i) => {
    out.push(check('geometry', `ornament-${i}-in-field`, '>=', Number(shapes(o, i).some((s) => s.pts.some((p) => Math.hypot(p.x, p.y) <= 1))), 1, `l’ornement ${i} est entièrement hors champ`));
  });
  if (!ch && !d?.filaments?.length && !d?.grain?.length) return out;
  const rhoP = eye.pupil.visible ? irisPupilRho(eye.pupil.shape, eye.pupil.size) : 0;
  if (ch) {
    out.push(check('geometry', 'chroma-span', '>=', ch.to - ch.from, 0.1, 'le fond peint est écrasé sur un anneau (from ≥ to)'));
    const sclera = eye.sclera?.base ? perceived(dominantColor(eye.sclera.base)) : null;
    if (sclera !== null) {
      const rim = Math.min(...[0, 1, 2, 3].map((k) => Math.abs(sclera - perceived(chromaAt(ch, 0.95, (k * Math.PI) / 2)))));
      const ringed = eye.iris.limbalRing > 0.2 || (d?.limbal?.strength ?? 0) > 0.2;
      out.push(check('anatomy', 'chroma-limbus-reads', '>=', ringed ? 1 : rim, PAINT53.limbusContrast, 'le bord de l’iris se confond avec la sclère (ni contraste ni anneau limbique)', 'warn'));
    }
    if (eye.pupil.visible) {
      const around = perceived(chromaAt(ch, Math.min(0.9, rhoP + 0.1), Math.PI / 2));
      const pupil = perceived(dominantColor(eye.pupil.fill));
      const rimmed = eye.pupil.depth.rim !== null || eye.pupil.depth.core !== null;
      out.push(check('style', 'chroma-pupil-reads', '>=', rimmed ? 1 : Math.abs(around - pupil), PAINT53.pupilContrast, 'la pupille se fond dans le fond peint', 'warn'));
    }
  }
  d?.filaments?.forEach((o, i) => {
    out.push(check('geometry', `filament-${i}-span`, '>=', o.to - o.from, 0.05, `le jeu de mèches ${i} est vide (from ≥ to)`));
    out.push(check('anatomy', `filament-${i}-beyond-pupil`, '>=', o.to, rhoP + 0.08, `les mèches ${i} restent sous la pupille (atome orphelin)`, 'warn'));
  });
  d?.grain?.forEach((o, i) => {
    const pts = grainPoints(o, rhoP, eye.seed + i * 6271);
    out.push(check('geometry', `grain-${i}-in-iris`, '<=', Math.max(...pts.map((p) => p.rho + p.size)), PAINT53.grainReach, `le grain ${i} déborde de l’iris`, 'warn'));
    out.push(check('anatomy', `grain-${i}-clear-of-pupil`, '>=', Math.min(...pts.map((p) => p.rho)), rhoP, `le grain ${i} est posé sous la pupille`));
    out.push(check('style', `grain-${i}-not-flooding`, '<=', pts.reduce((s, p) => s + p.size ** 2, 0), PAINT53.grainCover, `le grain ${i} noie l’iris`, 'warn'));
  });
  return out;
}

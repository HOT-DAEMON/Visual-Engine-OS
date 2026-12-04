import { clamp } from '../../core/math';
import { darken, lighten } from '../../core/color';
import { el, urlRef } from '../../core/svg';
import { bulgeScale, lidSurface, lidTension, type OpeningGeometry } from '../../geometry/eye';
import { halfVectorXY, type LightVector } from '../../lighting/light';
import { gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import { smoothClosed } from './helpers';

/**
 * EYE-01B (passe 28) — peinture de la surface de la paupière supérieure (géométrie : geometry/eye/lid-surface.ts).
 *  `visibility` : ton de la peau de la paupière (un peu plus foncé que l'os sourcilier : peau fine et plus pigmentée) ;
 *  `bulge`      : bombement. Dégradé du bord libre vers le pli : ombre fine au bord, DÔME éclairé, ombre vers le pli ; la crête monte vers le pli quand la lumière vient d'en haut.
 * Dessinée sur la PEAU (hors ouverture), SOUS le pli et les cils ; `lids.upper: null` = aucun octet de plus.
 */
export interface LidSurfaceRender { readonly defs: string[]; readonly outside: string[] }

export function renderLidSurface(eye: EyeSpec, g: OpeningGeometry, localLight: LightVector, skin: string, id: string): LidSurfaceRender {
  const defs: string[] = []; const outside: string[] = [];
  const up = eye.lids.upper;
  if (!up) return { defs, outside };
  const tU = lidTension(eye).upper;   // passe 29 : `lids.tension.upper` (bande réduite à la contraction, bombement aplati)
  const s = lidSurface(g, eye.lids.crease.height, 28, tU);
  const poly = [...s.edge, ...[...s.top].reverse()];
  const d = smoothClosed(poly);
  if (up.visibility > 0) outside.push(el('path', { d, fill: darken(skin, 0.3), 'fill-opacity': +(0.85 * up.visibility).toFixed(3) }));
  if (up.bulge > 0) {
    const half = halfVectorXY(localLight); const crest = clamp(0.5 - 0.22 * half.y, 0.3, 0.7);
    const b = up.bulge * bulgeScale(tU);
    defs.push(el('linearGradient', { id: `${id}-lidbulge`, x1: 0, y1: 1, x2: 0, y2: 0 }, [
      stop(0, darken(skin, 0.45), 0.36 * b), stop(Math.max(0.05, crest - 0.28), darken(skin, 0.1), 0.05 * b), stop(crest, lighten(skin, 0.8), 0.55 * b), stop(Math.min(0.95, crest + 0.3), darken(skin, 0.2), 0.1 * b), stop(1, darken(skin, 0.45), 0.3 * b),
    ]));
    outside.push(el('path', { d, fill: urlRef(`${id}-lidbulge`) }));
  }
  return { defs, outside };
}

import { caruncleBodyOf, caruncleTip } from '../geometry/eye/caruncle-body';
import { caruncleOf, pupilContours, type Vec } from '../geometry/eye';
import { baseRadii } from '../geometry/eye/pupil-shape';
import { signedDepth } from '../geometry/eye/lash-clearance';
import { CORE_MAX_LUMINANCE, irisTint } from '../generation/eye-pupil-variation';
import { luminance } from '../core/color';
import { dominantColor } from '../materials';
import type { EyeSpec } from '../schema';
import type { OpeningGeometry } from '../geometry/eye';
import { check, type Check } from './types';

/**
 * Passe 47 — vérification de la profondeur et de la silhouette de la pupille (`pupil.depth`, `pupil.lobes.curve`, formes organiques) et de l'inclinaison de la caroncule (`canthi.inner.tilt`) : géométrie, anatomie, style.
 * Lit les mêmes fonctions que le rendu (`pupilContours`, `caruncleBodyOf`, `caruncleTip`). Silencieuse pour un œil qui n'allume rien de tout cela.
 * Bornes : INTERPRÉTÉES (aucune référence ne mesure l'inclinaison de la caroncule ni la teinte du fond de pupille) ; chacune porte sa justification.
 */
export const PUPIL47 = {
  /** Anatomie : inclinaison humaine de la caroncule (le monticule descend vers la paupière inférieure, 0–25°) ; au-delà, ou vers le haut, l'œil sort de la plage naturelle. */
  tiltHumanMax: 25,
  /** Style : surface de la silhouette / ellipse nominale de sa forme (`baseRadii`) : une pupille qui s'effondre (< 0,12) ou gonfle (> 1,25) ne se lit plus comme une pupille. */
  areaShare: [0.1, 1.25] as const,
  /** Style : luminance relative minimale entre le liseré interne et le fond de pupille pour qu'il se voie. */
  rimContrast: 0.05,
  /** Style : écart de luminance minimal du cœur teinté sur le fond (sinon le paramètre est sans effet visible). */
  coreContrast: 0.004,
} as const;

const area = (c: readonly Vec[]): number => { let a = 0; for (let i = 0; i < c.length; i++) { const p = c[i] as Vec; const q = c[(i + 1) % c.length] as Vec; a += p.x * q.y - q.x * p.y; } return Math.abs(a) / 2; };

export function checkPupil47(eye: EyeSpec, g: OpeningGeometry, poly: readonly Vec[], th: number, irisRx: number, irisRy: number): Check[] {
  const out: Check[] = []; const p = eye.pupil; const dp = p.depth; const inner = eye.canthi.inner;
  // ---- caroncule inclinée ----
  if (inner.tilt !== 0 && inner.caruncle > 0) {
    const car = caruncleOf(g, inner.caruncle); if (car) {
      const tip = caruncleTip(caruncleBodyOf(g, car, poly, car, inner.tilt));
      out.push(check('geometry', 'caruncle-tilt-tip-inside-lids', '>=', signedDepth(tip, poly) / Math.max(th, 1e-6), -0.5, 'le bout libre de la caroncule inclinée sort de l’ouverture de plus d’une demi-épaisseur de paupière : l’inclinaison serait cachée par le trait'));
    }
    out.push(check('anatomy', 'caruncle-tilt-human-range', '<=', Math.max(inner.tilt, -inner.tilt * 4), PUPIL47.tiltHumanMax, 'inclinaison de la caroncule hors de la plage humaine (vers le bas ≤ 25°, jamais vers le haut)', 'warn'));
  }
  if (!p.visible) return out;
  // ---- silhouette ----
  const organic = p.shape === 'lens' || p.shape === 'teardrop' || p.shape === 'heart' || p.shape === 'crescent' || p.lobes.curve !== 0;
  if (organic) {
    const { contours } = pupilContours(p, p.size, irisRx, irisRy, eye.seed); const c0 = contours[0] as readonly Vec[];
    const finite = contours.every((c) => c.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)));
    out.push(check('geometry', 'pupil-silhouette-finite', '==', Number(finite && c0.length >= 24), 1, 'le contour de la pupille n’est pas fini ou compte moins de 24 points (silhouette organique mal échantillonnée)'));
    const br = baseRadii(p.shape, p.size, irisRx, irisRy); const nominal = Math.PI * br.rx * br.ry; const share = (area(c0) * contours.length) / Math.max(nominal, 1e-9);
    out.push(check('style', 'pupil-silhouette-area-min', '>=', share, PUPIL47.areaShare[0], 'la silhouette de la pupille est trop mince : elle ne se lit plus comme une pupille', 'warn'));
    out.push(check('style', 'pupil-silhouette-area-max', '<=', share, PUPIL47.areaShare[1], 'la silhouette de la pupille est démesurée devant sa taille nominale', 'warn'));
  }
  // ---- profondeur ----
  const fillL = luminance(dominantColor(p.fill));
  if (dp.core !== null) {
    const coreL = luminance(dp.core);
    out.push(check('anatomy', 'pupil-core-darker-than-iris', '<=', coreL, Math.min(luminance(irisTint(eye as never)), 1), 'le cœur de la pupille est plus clair que l’iris : la pupille doit rester le point le plus sombre de l’œil'));
    out.push(check('anatomy', 'pupil-core-dark', '<=', coreL, CORE_MAX_LUMINANCE * 1.5, 'le cœur teinté de la pupille est trop clair (il se lirait comme un reflet)', 'warn'));
    out.push(check('style', 'pupil-core-visible', '>=', Math.abs(coreL - fillL), PUPIL47.coreContrast, 'le cœur teinté ne se distingue pas du fond de la pupille (paramètre sans effet visible)', 'warn'));
  }
  if (dp.shade > 0) out.push(check('style', 'pupil-shade-visible', '==', Number(dp.core !== null || fillL > 0.02), 1, 'l’ombre de paupière sur la pupille est invisible : le fond est un aplat noir et aucun cœur teinté ne la porte', 'warn'));
  if (dp.rim !== null) out.push(check('style', 'pupil-rim-visible', '>=', luminance(dp.rim) - fillL, PUPIL47.rimContrast, 'le liseré interne de la pupille ne contraste pas avec son fond', 'warn'));
  return out;
}

import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 46 — vérification des leviers ajoutés par le mode `eyeFeatureVariation: 'rich'` (`generation/eye-feature-variation-rich.ts`) : géométrie, anatomie, style. Lit uniquement l'œil résolu.
 *  - anatomy : le modèle de réponse pupillaire correspond à la FORME de la pupille (cercle → circulaire, fente verticale → fente verticale) ; les cils du bas sont plus courts et plus fins que ceux du haut ;
 *    un film lacrymal très mouillé a des reflets plus forts (l'écart entre humidité et intensité de reflet normalisées ≤ 0,3 : le générateur les tire du même latent) ;
 *  - style   : l'ombre portée de paupière est INERTE en fini `flat` (mesuré : 0 % de pixels, `scripts/eye-consume46.ts`) : posée, elle serait un paramètre orphelin.
 *  - geometry : la pupille effective (réponse lumineuse comprise) reste dans l'iris et lisible (0,08–0,85 du rayon d'iris).
 * Silencieux pour un œil sans réponse pupillaire, sans cils du bas ni apparence.
 */
export const LOWER_LASH_SHORTER = 1, REFLECT_WET_SPREAD_MAX = 0.3, PUPIL_EFFECTIVE_RANGE = [0.08, 0.85] as const;
const MODEL_OF_SHAPE: Readonly<Record<string, string>> = { round: 'circular', slit_vertical: 'vertical_slit', slit_horizontal: 'horizontal_slit', lens: 'vertical_slit' };   // passe 47 : la lentille est une fente féline (verticale ; `orientationDeg` 90 la couche, sa réponse reste celle d'une fente)

export function checkRichVariation(eye: EyeSpec, pupilToIris: number): Check[] {
  const out: Check[] = []; const resp = eye.pupil.response; const lo = eye.lashes.lower; const up = eye.lashes.upper; const ap = eye.appearance; const md = eye.microdetail;
  if (resp.model !== 'fixed') {
    const want = MODEL_OF_SHAPE[eye.pupil.shape];
    out.push(check('anatomy', 'pupil-response-matches-shape', '==', want === undefined || want === resp.model ? 1 : 0, 1, `la réponse lumineuse « ${resp.model} » ne correspond pas à la forme de pupille « ${eye.pupil.shape} »`, 'warn'));
    out.push(check('geometry', 'pupil-effective-in-iris', '>=', Math.min(pupilToIris - PUPIL_EFFECTIVE_RANGE[0], PUPIL_EFFECTIVE_RANGE[1] - pupilToIris), 0, 'la pupille effective (réponse lumineuse comprise) sort de 0,08–0,85 du rayon d’iris'));
  }
  if (lo.count > 0 && up.count > 0) {
    out.push(check('anatomy', 'lashes-lower-shorter-than-upper', '<=', lo.length, up.length * LOWER_LASH_SHORTER, 'les cils du bas sont plus longs que ceux du haut', 'warn'));
    out.push(check('anatomy', 'lashes-lower-finer-than-upper', '<=', lo.thickness, up.thickness * LOWER_LASH_SHORTER, 'les cils du bas sont plus épais que ceux du haut', 'warn'));
  }
  if (ap && eye.finish === 'flat') out.push(check('style', 'cast-shadow-inert-flat', '==', ap.shading.castShadow, 0, 'shading.castShadow n’a aucun effet en fini à aplats (paramètre orphelin)', 'warn'));
  if (ap && md?.tearFilm && md.tearFilm.wetness > 0 && ap.reflection.intensity !== 0.5) {
    const w = (md.tearFilm.wetness - 0.25) / 0.75, r = (ap.reflection.intensity - 0.42) / 0.43;
    out.push(check('anatomy', 'wet-eye-reflects-more', '<=', Math.abs(w - r), REFLECT_WET_SPREAD_MAX, 'l’humidité du film lacrymal et l’intensité des reflets ne s’accordent pas (un œil mouillé reflète plus)', 'warn'));
  }
  return out;
}

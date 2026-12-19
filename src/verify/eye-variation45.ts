import { moistWetDryBoundRich } from '../generation/eye-feature-variation-rich';
import { WEAR_JITTER, WEAR_RANGES_RICH } from '../generation/eye-wear-ranges';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 45 — vérification de la VARIATION COUPLÉE des paramètres d'yeux (`generation/eye-feature-variation.ts`) : géométrie, anatomie, style. Lit uniquement l'œil résolu (aucun état caché) :
 * la cohérence des sheets entre elles se retrouve par les plages partagées (`eye-wear-ranges.ts`), pas par une copie des tirages.
 */
export const PUPIL_DECENTRE_MAX = 0.1;      // 8 références sur 10 sous 0,10 (|dx| médiane 0,048, IC95 0,025–0,107 : `scripts/eye-refs/pupil_decentre.py`, passe 46) ; humain ≈ 0,15–0,5 mm pour un iris de 5,9 mm : ≤ 0,085
export const WEAR_SPREAD_MAX = 2 * WEAR_JITTER + 0.05;   // DÉRIVÉ (passe 46) : chaque feuille = plage × latent ± 0,1 de plage → écart ≤ 2 × 0,1, + 0,05 d'arrondi et d'écrêtage (était 0,55, interprété)
export const MOIST_WET_DRY_MAX = moistWetDryBoundRich();   // DÉRIVÉ (passe 46) : maximum exact de wetness × surface.wear du générateur riche (0,25–1 × 0,5 × (1 − moist)) ; était 0,15, interprété
const norm = (v: number, r: readonly [number, number]): number => (v - r[0]) / (r[1] - r[0]);

export function checkFeatureVariation(eye: EyeSpec, irisRx: number, pupilRx: number): Check[] {
  const out: Check[] = []; const md = eye.microdetail; const p = eye.pupil;
  // Géométrie : la pupille décentrée reste dans l'iris ; valeurs finies.
  const off = Math.hypot(p.center.x, p.center.y);
  if (off > 0) {
    out.push(check('geometry', 'pupil-decentred-inside-iris', '<=', off * irisRx + pupilRx, irisRx * 0.98, 'la pupille décentrée déborde de l’iris'));
    // Anatomie : décentrage vers le nez (canthus interne), borné ; la pupille n'est jamais décentrée vers la tempe.
    const nasal = eye.shape.outerSide === 'left' ? p.center.x : eye.shape.outerSide === 'right' ? -p.center.x : Math.abs(p.center.x);
    out.push(check('anatomy', 'pupil-decentred-nasal', '>=', nasal, -1e-9, 'la pupille est décentrée vers la tempe (elle l’est vers le nez, côté du canthus interne)', 'warn'));
    out.push(check('anatomy', 'pupil-decentre-human-range', '<=', off, PUPIL_DECENTRE_MAX, 'le décentrage de la pupille dépasse la plage humaine'));
  }
  if (md) {
    // Anatomie : les feuilles pilotées par `wear` restent d'accord entre elles (un œil jeune à vaisseaux saillants, ridules et marbrures fortes serait incohérent).
    const w: number[] = [];
    const add = (v: number | undefined, r: readonly [number, number]): void => { if (v !== undefined && v > 0) w.push(norm(v, r)); };   // 0 = feuille absente ou retirée par `pruneLidDetail` (invisible) : sans information sur l'usure
    const R = WEAR_RANGES_RICH;   // surensemble des plages de 'auto' : les yeux 'auto' y sont plus resserrés, jamais en échec de plus
    add(md.vessels?.density, R.vesselDensity); if (eye.finish === 'shaded') add(md.canthusLines?.outer, R.canthusOuter); add(md.skinRelief?.lines, R.skinLines); add(md.scleraTexture?.mottling, R.mottling);   // trait d'encre (flat / cel) plafonné à 0,5 par convention : hors cohérence
    if (w.length >= 3) out.push(check('anatomy', 'feature-wear-coherent', '<=', Math.max(...w) - Math.min(...w), WEAR_SPREAD_MAX, 'les feuilles d’usure (vaisseaux, ridules, marbrures) ne s’accordent pas : un même œil ne peut pas être frais et fatigué à la fois', 'warn'));
    // Anatomie : humidité — un film lacrymal très mouillé n'a pas une cornée sèche.
    if (md.tearFilm && md.surface) out.push(check('anatomy', 'moist-coherent', '<=', md.tearFilm.wetness * md.surface.wear, MOIST_WET_DRY_MAX, 'un film lacrymal mouillé avec une cornée sèche (humidité incohérente)', 'warn'));
  }
  // Style : en fini à aplats ou cel, les feuilles ombrées n'ont aucun effet (paramètres orphelins).
  if (eye.finish !== 'shaded') {
    const inert = [md?.vessels, md?.chroma, md?.tearFilm, md?.edge, md?.lidContact, md?.surface, md?.skinRelief, md?.scleraTexture].filter(Boolean).length + (p.edge.softness > 0 ? 1 : 0);
    out.push(check('style', 'feature-finish-matches', '==', inert, 0, 'des feuilles ombrées (microdétails, bord de pupille) sont posées sur un œil à aplats : elles n’ont aucun effet', 'warn'));
  }
  return out;
}

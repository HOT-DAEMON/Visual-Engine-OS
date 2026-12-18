import { WEAR_RANGES } from '../generation/eye-feature-variation';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 45 — vérification de la VARIATION COUPLÉE des paramètres d'yeux (`generation/eye-feature-variation.ts`) : géométrie, anatomie, style. Lit uniquement l'œil résolu (aucun état caché) :
 * la cohérence des sheets entre elles se retrouve par les plages partagées (`WEAR_RANGES`), pas par une copie des tirages.
 */
export const PUPIL_DECENTRE_MAX = 0.1;      // décentrage pupillaire humain ≈ 0,15–0,5 mm pour un rayon d'iris de ≈ 5,9 mm : ≤ 0,085 ; marge 0,1 (interprété, non mesuré sur les références)
export const WEAR_SPREAD_MAX = 0.55;        // écart maximal entre les « usures » normalisées des feuilles pilotées par le même latent (tirage ± 0,12 de plage : 0,55 laisse de la marge sans admettre l'incohérence)
export const MOIST_WET_DRY_MAX = 0.15;     // humidité × usure de surface (interprété : le générateur plafonne à 0,13)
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
    add(md.vessels?.density, WEAR_RANGES.vesselDensity); add(md.canthusLines?.outer, WEAR_RANGES.canthusOuter); add(md.skinRelief?.lines, WEAR_RANGES.skinLines); add(md.scleraTexture?.mottling, WEAR_RANGES.mottling);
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

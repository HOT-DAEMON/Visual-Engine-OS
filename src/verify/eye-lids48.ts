import { caruncleBodyOf } from '../geometry/eye/caruncle-body';
import { caruncleOf, sampleCubic, type OpeningGeometry, type Vec } from '../geometry/eye';
import { INNER_CLEAR_SPAN, TARSAL_PEAK_GAIN, edgeSpecOf, upperEdgeWidth, upperRibbonOutline } from '../render/eye/lid-edge-render';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 48 — vérification du bord supérieur de la paupière (`lids.edge.innerClear`, `lids.edge.tarsalPeak`) : géométrie, anatomie, style.
 * Lit les MÊMES fonctions que le rendu (`upperEdgeWidth`, `upperRibbonOutline`, `caruncleBodyOf`). Silencieuse pour un œil qui n'allume ni l'un ni l'autre.
 * Les bornes sont interprétées (aucune référence ne mesure la part de caroncule recouverte) ; chacune porte sa justification.
 */
export const LIDS48 = {
  /** Anatomie : part maximale de la caroncule encore recouverte par le trait quand `innerClear` est allumé — une caroncule « dégagée » se lit presque entière (bord libre de la paupière en pointe). */
  coveredMax: 0.35,
  /** Style : gain minimal de caroncule découverte (part de sa surface) pour que `innerClear` se voie ; en dessous le paramètre est orphelin. */
  uncoverMin: 0.03,
  /** Style : épaisseur gagnée (en pixels de rendu) sous laquelle le renflement du tarse est orphelin. */
  peakMinPx: 0.5,
  /** Anatomie : épaisseur maximale du bord supérieur, en multiple de l'épaisseur nominale (le tarse humain reste plus fin que ×1,6). */
  widthMax: 1.6,
} as const;

const inside = (p: Vec, poly: readonly Vec[]): boolean => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i] as Vec; const b = poly[j] as Vec; if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c; }
  return c;
};

/** Part de la surface visible de la caroncule (sa demi-ellipse ∩ l'ouverture) recouverte par le ruban du bord supérieur. `null` : pas de caroncule ou surface vide. */
export function caruncleCovered(eye: EyeSpec, g: OpeningGeometry, poly: readonly Vec[], upperPts: readonly Vec[], th: number, clear: number, peak: number): number | null {
  const inner = eye.canthi.inner; const car = caruncleOf(g, inner.caruncle); if (!car) return null;
  const b = caruncleBodyOf(g, car, poly, car, inner.tilt); const ribbon = upperRibbonOutline(upperPts, th, edgeSpecOf(eye).upperTaper, clear, peak, null);
  let seen = 0; let hidden = 0; const N = 18;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const u = (i + 0.5) / N; const v = ((j + 0.5) / N) * 2 - 1; if (u * u + v * v > 1) continue;
    const p = { x: b.x0 + b.dir * b.length * u, y: b.cy + b.ry * v };
    if (!inside(p, poly)) continue;
    seen++; if (inside(p, ribbon)) hidden++;
  }
  return seen === 0 ? null : hidden / seen;
}

export function checkLids48(eye: EyeSpec, g: OpeningGeometry, poly: readonly Vec[], edgesUpper: readonly Vec[] | undefined, th: number, ppu: number): Check[] {
  const e = edgeSpecOf(eye); const clear = e.innerClear; const peak = e.tarsalPeak; if (clear <= 0.005 && peak <= 0.005) return [];
  const out: Check[] = []; const ws = Array.from({ length: 21 }, (_, i) => upperEdgeWidth(th, e.upperTaper, i / 20, clear, peak));
  out.push(check('geometry', 'upper-profile-finite', '==', Number(ws.every((w) => Number.isFinite(w) && w > 0)), 1, 'une épaisseur du bord supérieur (profil de la passe 48) n’est pas finie ou est nulle'));
  out.push(check('anatomy', 'upper-profile-human-width', '<=', Math.max(...ws) / Math.max(th, 1e-9), LIDS48.widthMax, 'le bord supérieur dépasse 1,6 fois l’épaisseur nominale : tarse de caricature'));
  if (clear > 0.005) {
    out.push(check('anatomy', 'inner-clear-thinner-than-body', '<=', ws[0]!, ws[Math.round(INNER_CLEAR_SPAN * 20) + 1]!, 'le bord supérieur n’est pas plus fin au canthus interne qu’au corps du tarse : il ne se termine pas en pointe'));
    if (eye.canthi.inner.caruncle > 0.005) {
      const upper = edgesUpper ?? sampleCubic(g.pi, g.u1, g.u2, g.po); const now = caruncleCovered(eye, g, poly, upper, th, clear, peak); const was = caruncleCovered(eye, g, poly, upper, th, 0, peak);
      if (now !== null && was !== null) {
        out.push(check('geometry', 'inner-clear-never-covers-more', '<=', now, was + 1e-9, 'le dégagement du canthus interne recouvre PLUS de caroncule que le trait historique'));
        out.push(check('anatomy', 'caruncle-exposed-by-inner-clear', '<=', now, LIDS48.coveredMax, 'le trait supérieur recouvre encore plus du tiers de la caroncule malgré le dégagement', 'warn'));
        out.push(check('style', 'inner-clear-visible', '>=', was - now, LIDS48.uncoverMin, 'le dégagement du canthus interne ne découvre pas 3 % de la caroncule (rien à dégager : paramètre orphelin)', 'warn'));
      } else out.push(check('style', 'inner-clear-has-target', '==', 0, 1, 'aucune caroncule visible à dégager (paramètre orphelin)', 'warn'));
    } else out.push(check('style', 'inner-clear-has-target', '==', 0, 1, 'aucune caroncule à dégager (paramètre orphelin)', 'warn'));
  }
  if (peak > 0.005) out.push(check('style', 'tarsal-peak-visible', '>=', th * TARSAL_PEAK_GAIN * peak * ppu, LIDS48.peakMinPx, 'le renflement du tarse ajoute moins d’un demi-pixel d’épaisseur à cette taille (paramètre orphelin)', 'warn'));
  return out;
}

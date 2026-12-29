import { irisBudgetOf, IRIS_BUDGET } from '../generation/eye-iris-judge';
import { irisLoad } from '../geometry/eye/iris-load';
import { ornamentShapes } from '../geometry/eye/ornament';
import type { OrnamentSpec } from '../schema/eye-ornament';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * Passe 54 — VÉRIFICATION ARTISTIQUE d'un iris de famille (géométrie, anatomie, style). Les mesures sont celles du juge des variantes (`irisLoad`) et du rendu (`ornamentShapes`).
 * Sans `canonical`, seules les règles absolues s'appliquent ; avec la famille d'origine (variante 0), la variante est aussi tenue dans son budget. Bornes INTERPRÉTÉES (aucune référence ne les mesure).
 */
export const ART54 = {
  /** Géométrie : un motif posé ne s'éloigne pas de plus de ce rayon (au-delà il est entièrement rogné). */
  anchorReach: 1.2,
  /** Anatomie / optique : part maximale du disque recouverte par les reflets (au-delà l'iris n'est plus lisible). */
  glintCover: 0.42,
  /** Style : part maximale du disque recouverte par les motifs, toutes familles. */
  coverCeiling: 1.6,
} as const;

type Obj = Record<string, unknown>;

export function checkIrisArt(eye: EyeSpec, canonical?: Obj | null): Check[] {
  const d = eye.iris.detail as unknown as (Obj & { ornaments?: OrnamentSpec[] }) | null;
  const out: Check[] = [];
  const load = irisLoad(d, eye.seed);
  d?.ornaments?.forEach((o, i) => {
    const shapes = ornamentShapes(o, eye.seed + i * 4099);
    const finite = shapes.every((s) => s.pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    out.push(check('geometry', `ornament-${i}-finite`, '>=', Number(finite), 1, `l’ornement ${i} a des sommets non finis`));
    if (o.shape !== 'ring') {
      const far = Math.max(...shapes.map((s) => Math.hypot(s.pts.reduce((t, p) => t + p.x, 0) / s.pts.length, s.pts.reduce((t, p) => t + p.y, 0) / s.pts.length)));
      out.push(check('geometry', `ornament-${i}-anchored`, '<=', far, ART54.anchorReach, `un motif de l’ornement ${i} est posé hors de l’iris`));
    }
  });
  const glints = eye.highlights.list;
  if (glints.length) {
    // Un reflet en étoile n'occupe qu'une fraction de son disque.
    const glintCover = glints.reduce((t, h) => t + (h.size * h.size * h.aspect * (h.shape === 'sparkle' || h.shape === 'star' || h.shape === 'cross' ? 0.3 : 1) * h.opacity), 0);
    out.push(check('anatomy', 'glints-leave-iris-readable', '<=', glintCover, ART54.glintCover, 'les reflets noient l’iris'));
    out.push(check('anatomy', 'catchlight-above-centre', '>=', Number(glints.some((h) => (h.anchor === 'light' ? true : h.y < 0))), 1, 'aucun éclat dans la moitié haute : le regard paraît éteint (convention : lumière d’en haut)', 'warn'));
  }
  out.push(check('style', 'iris-cover-ceiling', '<=', load.cover, ART54.coverCeiling, 'les motifs s’empilent : l’iris est illisible'));
  if (canonical) {
    const budget = irisBudgetOf(irisLoad(canonical, eye.seed));
    out.push(check('style', 'variant-cover-budget', '<=', load.cover, budget.cover, `variante plus chargée que sa famille (gain ${IRIS_BUDGET.coverGain}, marge ${IRIS_BUDGET.coverMargin})`, 'warn'));
    out.push(check('style', 'variant-centre-clear', '<=', load.central, budget.central, 'des motifs ajoutés envahissent la zone de la pupille', 'warn'));
    out.push(check('style', 'variant-hue-harmony', '<=', load.hues, budget.hues, 'trop de familles de teintes par rapport à la famille', 'warn'));
  }
  return out;
}

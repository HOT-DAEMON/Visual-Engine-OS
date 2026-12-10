import { daughterSpan, fineFibreFrom } from '../render/eye/iris-strands';
import type { EyeSpec } from '../schema';
import { check, type Check } from './types';

/**
 * COUCHE « FIBRES D'IRIS » de `verifyEye` (passe 36 : ramifications 04N, relief 04K), calculée sur les MÊMES fonctions que le rendu (`daughterSpan`) :
 *   geometry : une fille de fibre naît après la pupille et reste dans l'iris (≤ 0,99 R) pour TOUTES les combinaisons extrêmes des deux familles de fibres ;
 *   anatomy  : la croissance de densité apportée par la fourche (1 + `rate`) reste sous le maximum MESURÉ sur les références (FIBRE_GROWTH_MAX) ;
 *   style    : un biseau de relief reste sous le seuil où il écrase la texture (RELIEF_STRENGTH_NATURAL_MAX).
 * Constantes : `FIBRE_GROWTH_MAX` = 1,80 = maximum de `growth` (densité de fibres par degré à ρ = 0,90 / ρ = 0,50) sur les 8 références dont l'iris fait ≥ 60 px de rayon
 * (references/eyes/measures-iris-fibres.json ; verrouillé par tests/eye-pass36.test.ts). `RELIEF_STRENGTH_NATURAL_MAX` = 0,8 est réglé à l'œil (rendu à 1,0 : corrélation de texture 0,07 entre deux lumières, biseau dominant) et NON mesuré :
 * aucune métrique de relief non ambiguë n'a pu être définie sur les photos (docs/EYES-PASS-36.md § 3).
 */
export const FIBRE_GROWTH_MAX = 1.8;
export const RELIEF_STRENGTH_NATURAL_MAX = 0.8;
const FAMILIES = (rhoP: number, flatten?: number): readonly (readonly [readonly [number, number], readonly [number, number]])[] => [[[rhoP * 1.04, rhoP * 1.04 + 0.06], [0.78, 0.97]], [fineFibreFrom(rhoP, flatten), [0.84, 0.99]]];

export function checkIrisFibres(eye: EyeSpec): Check[] {
  const d = eye.iris.detail;
  const out: Check[] = [];
  if (!d) return out;
  if (d.branching) {
    const br = d.branching;
    const rhoP = eye.pupil.shape === 'round' ? eye.pupil.size : Math.min(0.2, eye.pupil.size);
    let minRt = 1;
    let maxRe = 0;
    for (const [from, to] of FAMILIES(rhoP, d.fibreFlatten)) for (const ra of from) for (const rb of to) for (const lg of [0, 1]) for (const side of [-1, 1]) {
      if (rb <= ra + 0.06) continue;
      const sp = daughterSpan(ra, rb, lg, side, br);
      if (sp.re <= sp.rt + 0.04) continue; // fille non tracée (trop courte)
      minRt = Math.min(minRt, sp.rt);
      maxRe = Math.max(maxRe, sp.re);
    }
    out.push(check('geometry', 'fibre-daughter-after-pupil', '>=', minRt, rhoP, 'une fibre fille naît dans la pupille'));
    out.push(check('geometry', 'fibre-daughter-in-iris', '<=', maxRe, 0.99, 'une fibre fille dépasse le limbe de l’iris'));
    out.push(check('anatomy', 'fibre-branching-growth', '<=', 1 + br.rate, FIBRE_GROWTH_MAX, 'la fourche des fibres multiplie leur densité plus que le maximum mesuré sur les références (1,8)', 'warn'));
  }
  if (d.relief) out.push(check('style', 'relief-strength-natural', '<=', d.relief.strength, RELIEF_STRENGTH_NATURAL_MAX, 'le biseau des fibres écrase la texture de l’iris (réglé à l’œil au-delà de 0,8)', 'warn'));
  return out;
}

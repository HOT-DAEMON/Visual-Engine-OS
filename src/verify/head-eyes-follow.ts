import type { PlacedEye } from '../anatomy/relations';
import { sideOf } from '../anatomy/orbit';
import { effectivePupilSize } from '../geometry/eye';
import { eyePupilContours, irisRadii } from '../render/eye/helpers';
import { resolveEye } from '../render/eye/eye';
import { hostEyesOf } from '../render/head-3d';
import type { HostSpec } from '../schema';
import { check, type Check } from './types';

/**
 * PASSE 23 — règle dédiée à `pupil.response.follow` dans les têtes 3D (`head_3d`). Avant : `follow` était branché dans `hostEyesU` (passe 22) mais aucune règle de la tête ne le
 * contrôlait ; une régression (double application de la réponse lumineuse, signe inversé, `follow` ignoré) n'aurait été vue que sur les planches.
 * Émise SEULEMENT si au moins un œil posé a `follow` > 0 : les têtes sans `follow` ont exactement les contrôles qu'elles avaient.
 *
 *  - geometry `head-follow-matches-face` : la pupille de la tête (contours de `HostEyes`) a le même rapport d'aire pupille / iris que celle du rendu de face
 *    (`resolveEye` + `eyePupilContours`, la même source), à 1 % — l'invariant à la rotation, au miroir et à l'échelle ;
 *  - anatomy `head-follow-direction` (erreur) : plus de lumière de scène ⇒ pupille plus petite ou égale (réflexe photomoteur) : taille(intensité 1) ≤ taille(intensité 0) ;
 *  - anatomy `head-follow-human-range` (avertissement) : taille effective dans [0,15 ; 0,75] de l'iris (2 à 8 mm pour un iris de 11–12 mm) ; les styles stylisés avertissent ;
 *  - anatomy `head-follow-consensual` (avertissement) : les deux pupilles réagissent ensemble (écart relatif ≤ 10 % — anisocorie voulue = avertissement, pas erreur) ;
 *  - style `head-follow-has-effect` (avertissement) : `follow` > 0 sur un modèle `fixed`, ou une plage d'intensité qui déplace la pupille de moins de 5 %, est un paramètre orphelin à l'écran.
 */
export const FOLLOW_AREA_TOL = 0.01, FOLLOW_MIN_RANGE = 0.15, FOLLOW_MAX_RANGE = 0.75, FOLLOW_CONSENSUAL_TOL = 0.1, FOLLOW_EFFECT_MIN = 0.05;

const area = (cs: readonly (readonly { x: number; y: number }[])[]): number => cs.reduce((a, c) => a + Math.abs(c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]!; return s + p.x * q.y - q.x * p.y; }, 0)) / 2, 0);

export function checkHeadEyesFollow(host: HostSpec, eyes: readonly PlacedEye[], sceneIntensity?: number): Check[] {
  const seen = new Set<string>(), mine: PlacedEye[] = [];
  for (const pe of eyes) { const side = sideOf(pe); if (!seen.has(side)) { seen.add(side); mine.push(pe); } }   // un œil par côté, comme `hostEyesU`
  if (!mine.some((pe) => pe.eye.pupil.response.follow > 0)) return [];
  const he = hostEyesOf(host, eyes, sceneIntensity);
  let matchErr = 0, inverted = 0, outOfRange = 0, noEffect = 0; const ratios: number[] = [];
  for (const pe of mine) {
    const pu = pe.eye.pupil, side = sideOf(pe), eff = resolveEye(pe.eye, sceneIntensity), ir = irisRadii(eff);
    const faceRatio = area(eyePupilContours(eff, ir.rx, ir.ry)) / (Math.PI * ir.rx * ir.ry);
    const h = he?.[side], headRatio = h ? area(h.pupil.contours) / (Math.PI * h.iris.rx * h.iris.ry) : undefined;
    if (headRatio !== undefined) ratios.push(headRatio);   // les DEUX yeux entrent dans la comparaison consensuelle, `follow` ou non
    if (pu.response.follow <= 0) continue;
    if (headRatio !== undefined && faceRatio > 1e-9) matchErr = Math.max(matchErr, Math.abs(headRatio / faceRatio - 1));
    const dark = effectivePupilSize(pu, 0), bright = effectivePupilSize(pu, 1), size = effectivePupilSize(pu, sceneIntensity);
    inverted = Math.max(inverted, Math.max(0, bright - dark));
    outOfRange = Math.max(outOfRange, Math.max(0, FOLLOW_MIN_RANGE - size, size - FOLLOW_MAX_RANGE));
    const span = pu.response.model === 'fixed' || pu.size <= 0 ? 0 : Math.abs(dark - bright) / pu.size;
    noEffect = Math.max(noEffect, span < FOLLOW_EFFECT_MIN ? FOLLOW_EFFECT_MIN - span : 0);
  }
  const consensual = ratios.length === 2 && Math.max(...ratios) > 1e-9 ? Math.abs(ratios[0]! - ratios[1]!) / Math.max(...ratios) : 0;
  return [
    check('geometry', 'head-follow-matches-face', '<=', matchErr, FOLLOW_AREA_TOL, 'la pupille de la tête n’a pas le rapport pupille / iris du rendu de face : `follow` est ignoré, ou appliqué deux fois, dans la tête'),
    check('anatomy', 'head-follow-direction', '<=', inverted, 0, 'plus de lumière de scène donne une pupille plus grande : `follow` est inversé'),
    check('anatomy', 'head-follow-human-range', '<=', outOfRange, 0, `la pupille effective sort de [${FOLLOW_MIN_RANGE} ; ${FOLLOW_MAX_RANGE}] de l’iris`, 'warn'),
    check('anatomy', 'head-follow-consensual', '<=', consensual, FOLLOW_CONSENSUAL_TOL, 'les deux pupilles ne réagissent pas ensemble à la lumière de scène (anisocorie)', 'warn'),
    check('style', 'head-follow-has-effect', '<=', noEffect, 0, '`follow` > 0 mais la pupille bouge de moins de 5 % sur toute la plage d’intensité (modèle `fixed` ou réponse plate) : paramètre orphelin à l’écran', 'warn'),
  ];
}

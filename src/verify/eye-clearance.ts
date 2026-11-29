import type { EyeSpec } from '../schema';
import { pupilContoursAll, pupilKeepOut, type Vec } from '../geometry/eye';
import { highlightOffsets, irisRadii } from '../render/eye/helpers';
import { hasCastShadow } from '../render/eye/flat-finish';
import { halfVectorXY, toLocal, type LightVector } from '../lighting/light';
import { eyeLevers } from '../render/eye/appearance-levers';
import { check, type Check } from './types';

/**
 * VÉRIFICATION DE LA PASSE 21 (reflet primaire hors de la pupille ; pli du fini `cel`).
 *  - geometry : le disque du reflet primaire par défaut ne recouvre pas une pupille non ronde (`highlight-clear-of-pupil`). Part du disque qui recouvre l'appui de la
 *    pupille dans sa direction ≤ 5 %. Une pupille presque aussi grande que l'iris n'a pas de place : avertissement, pas erreur (limite documentée).
 *  - anatomy  : le reflet reste du côté de la lumière (`highlight-keeps-light-side`) — un reflet cornéen n'est jamais opposé à sa source.
 *  - style    : en fini `cel`, l'aplat du pli doit se lire (épaisseur du pli ≥ 0,8 px à la taille de rendu), sinon l'arc reste un trait seul (`cel-crease-readable`).
 * Silencieux pour une pupille ronde simple (comportement historique) et pour un œil sans liste de reflets détaillée à pupille ronde.
 */
export const CLEAR_OVERLAP_MAX = 0.05, CEL_CREASE_MIN_PX = 0.8, SECONDARY_MIN_PX = 0.8;

/**
 * PASSE 23 — le reflet SECONDAIRE (petit reflet opposé à la source, ancré à la lumière), de la liste détaillée comme des deux reflets historiques :
 *  - geometry : son disque ne recouvre pas la pupille, ronde comprise (`secondary-clear-of-pupil`, ≤ 5 % du diamètre) ; pas de place dans l'iris → avertissement (repli au limbe) ;
 *  - anatomy  : il reste DU CÔTÉ OPPOSÉ à la source (`secondary-opposes-light`, produit scalaire avec le vecteur médian ≤ 0) et dans l'iris (`secondary-inside-iris`) ;
 *  - style    : il se lit à la taille de rendu (rayon ≥ 0,8 px), sinon c'est un paramètre orphelin à l'écran (`secondary-visible`).
 * `off` = centre du reflet relatif au centre de l'iris (repère local), `r` = rayon du disque, `half` = vecteur médian local de la lumière.
 */
export function checkSecondaryHighlight(eye: EyeSpec, off: Vec, r: number, half: Vec, irisRx: number, irisRy: number, pxPerUnit: number): Check[] {
  const d = Math.hypot(off.x, off.y), u = d > 1e-9 ? { x: off.x / d, y: off.y / d } : { x: 1, y: 0 };
  let reach = 0; for (const c of pupilContoursAll(eye, irisRx, irisRy)) for (const q of c) reach = Math.max(reach, q.x * u.x + q.y * u.y);
  const irisReach = 1 / Math.hypot(u.x / irisRx, u.y / irisRy);
  return [
    check('geometry', 'secondary-clear-of-pupil', '<=', r > 0 ? Math.max(0, reach + r - d) / (2 * r) : 0, CLEAR_OVERLAP_MAX, 'le reflet secondaire recouvre la pupille (pas de place dans l’iris pour l’en écarter)', 'warn'),
    check('anatomy', 'secondary-opposes-light', '<=', off.x * half.x + off.y * half.y, 1e-6, 'le reflet secondaire est passé du côté de la lumière : il reste opposé à sa source'),
    check('anatomy', 'secondary-inside-iris', '<=', d + r, irisReach + 1e-6, 'le reflet secondaire sort de l’iris'),
    check('style', 'secondary-visible', '>=', r * pxPerUnit, SECONDARY_MIN_PX, 'le reflet secondaire est plus petit que 0,8 px à cette taille : paramètre orphelin à l’écran', 'warn'),
  ];
}

export function checkEyeClearance(raw: EyeSpec, eye: EyeSpec, headLight: LightVector, hEff: number, pxPerUnit: number): Check[] {
  const out: Check[] = [];
  const lv = eyeLevers(raw);
  const { rx, ry } = irisRadii(eye);
  const keep = pupilKeepOut(eye, rx, ry);
  if (keep && eye.highlights.list.length === 0) {
    const R = eye.highlights.primary.size * rx, o = highlightOffsets(eye, headLight).primary, d = Math.hypot(o.x, o.y);
    const u = d > 1e-9 ? { x: o.x / d, y: o.y / d } : { x: 1, y: 0 };
    let reach = 0; for (const c of keep) for (const q of c) reach = Math.max(reach, q.x * u.x + q.y * u.y);
    out.push(check('geometry', 'highlight-clear-of-pupil', '<=', R > 0 ? Math.max(0, reach + R - d) / R : 0, CLEAR_OVERLAP_MAX, 'le reflet primaire recouvre la pupille non ronde (pas de place dans l’iris pour l’en écarter)', 'warn'));
    const raw0 = highlightOffsets({ ...eye, pupil: { ...eye.pupil, shape: 'round', multiple: { ...eye.pupil.multiple, count: 1 } } }, headLight).primary;
    out.push(check('anatomy', 'highlight-keeps-light-side', '>=', o.x * raw0.x + o.y * raw0.y, 0, 'le reflet écarté de la pupille a changé de côté : un reflet cornéen reste du côté de sa source'));
  }
  if (eye.highlights.list.length === 0 && eye.highlights.secondary) {
    const o = highlightOffsets(eye, headLight, lv.reflectionScale).secondary, L = toLocal(headLight, eye.transform.rotationDeg);
    out.push(...checkSecondaryHighlight(eye, o, eye.highlights.secondary.size * rx * lv.reflectionScale, halfVectorXY(L), rx, ry, pxPerUnit));
  }
  if (hasCastShadow(raw) && raw.lids.crease.height > 0.005) out.push(check('style', 'cel-crease-readable', '>=', raw.lids.crease.height * hEff * pxPerUnit, CEL_CREASE_MIN_PX, 'le pli du fini cel est plus fin que 0,8 px : l’aplat ne se lit pas et l’arc reste un trait isolé', 'warn'));
  return out;
}

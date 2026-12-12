import { superEllipse } from '../curve';
import type { FaceParams } from '../../schema';
import type { NoseFrame } from './frame';
import type { NoseTipGeo } from './types';

/**
 * Pointe du nez (lobule). Largeur, rondeur et orientation viennent du cadre ; la pointe est une super-ellipse dont l'exposant monte
 * avec la rondeur (1,5 = pointue en losange arrondi … 2,5 = bulbeuse). Une déviation du dorsum décale la pointe d'un tiers de son
 * amplitude : la pointe suit l'arête, elle ne reste pas plantée sur la ligne médiane pendant que l'arête dévie.
 * Axes de forme (`morph.tip`) : contour carré ↔ pointu, encoche bifide, déport latéral (la taille et la chute sont dans le cadre).
 */
/** Exposant de la super-ellipse du lobule : 1,5 + rondeur, puis `morph.tip.point` (+1 = losange, exposant 1,05 ; −1 = lobule carré, exposant 3,8). Lu aussi par le volume 3D (`head-turntable/nose-regions3d.ts`). */
export function tipExponent(p: FaceParams): number {
  const e0 = 1.5 + p.nose.tip.roundness, pt = p.nose.morph.tip.point;
  return e0 + (pt > 0 ? (1.05 - e0) * pt : (3.8 - e0) * -pt);
}

export function tipGeometry(p: FaceParams, F: NoseFrame, deviationPx: number, projectionPx: number): NoseTipGeo {
  const m = p.nose.morph.tip;
  const x = 0.3 * deviationPx + 0.75 * m.deviation * F.tipHalf;
  const e = tipExponent(p);
  let poly = superEllipse(x, F.tipY, F.tipHalf, F.tipRy, e, 32);
  // Pointe bifide : les sommets proches de la ligne médiane rentrent (encoche en haut et en bas).
  if (m.cleft > 0) poly = poly.map((q) => { const k = Math.max(0, 1 - Math.abs(q.x - x) / (0.45 * F.tipHalf)); return { x: q.x, y: F.tipY + (q.y - F.tipY) * (1 - 0.34 * m.cleft * k) }; });
  return { c: { x, y: F.tipY }, rx: F.tipHalf, ry: F.tipRy, poly, projectionPx };
}

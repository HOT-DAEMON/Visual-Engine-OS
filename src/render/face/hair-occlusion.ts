import type { PublishedOrbits } from '../../anatomy/orbit';
import type { FaceLandmarks } from '../../face';
import type { PosedFace } from '../../face/pose';

/**
 * OCCLUSION DES TRAITS DU VISAGE PAR LES MÈCHES (passe 44, docs/HAIR-PASS44-DEPTH.md).
 *
 * Défaut mesuré : les yeux et leurs sourcils, cils, plis de paupière et ombres d'orbite sont des OBJETS posés sur l'hôte, dessinés APRÈS le calque `front` de l'hôte (`compile.ts` : hôte → enfants → `overlay`). Une mèche de frange qui descend sur
 * un sourcil ou sur la paupière supérieure était donc recouverte par le trait : le sourcil se lisait « devant » la mèche. Les rideaux de la coiffure procédurale historique avaient déjà un calque `over` ; la restitution d'une référence rendait `over: []`.
 *
 * Correction : le groupe de mèches est repris par `<use>` dans le calque `over` (dessiné après tous les objets), DÉCOUPÉ à une bande horizontale qui couvre sourcils → paupière inférieure. Hors de la bande, rien n'est redessiné (aucun surcoût de
 * rastérisation, aucune différence visible : la reprise est pixel pour pixel celle du calque `front`). Dans la bande, une mèche qui existe à cet endroit cache désormais le trait, comme devant un vrai visage : un cheveu opaque entre l'œil et la caméra.
 *
 * Pourquoi une bande et non les silhouettes exactes des sourcils : la forme du sourcil, du pli et des cils est calculée par l'objet œil (réglages propres à chaque œil posé) ; une bande dérivée des repères et des orbites PUBLIÉES reste juste quel que
 * soit le réglage, et son seul risque (redessiner une mèche déjà visible) est sans effet.
 */
/** Marge au-dessus de la limite des cheveux (H) : l'arcade peut monter au-dessus de `browLimitY` quand l'œil est réglé haut. */
export const BROW_TOP_MARGIN = 0.05;
/** Marge sous l'orbite (rapport du rayon vertical) : couvre le cerne et les cils inférieurs. */
export const LID_BOTTOM_SLACK = 1.15;

export interface OcclusionBand { readonly y0: number; readonly y1: number; readonly x0: number; readonly x1: number }
/** Bande d'occlusion (repère local de l'hôte). Les yeux posés (lacet ≠ 0) suivent leurs nœuds de pose ; sans pose, les orbites publiées, à défaut celles des repères. */
export function occlusionBand(lm: FaceLandmarks, orbits?: PublishedOrbits, posed?: PosedFace | null): OcclusionBand {
  const os = [orbits?.left ?? lm.orbit.left, orbits?.right ?? lm.orbit.right];
  const ys = os.map((o) => o.cy); const ry = Math.max(...os.map((o) => o.ry));
  for (const id of ['eyeL', 'eyeR']) { const n = posed?.nodes.get(id); if (n) ys.push(n.y); }
  const y0 = lm.browLimitY - BROW_TOP_MARGIN * lm.H; const y1 = Math.max(...ys) + ry * LID_BOTTOM_SLACK;
  return { y0, y1, x0: -lm.W * 0.75, x1: lm.W * 0.75 };
}

const f = (v: number): string => (Math.round(v * 100) / 100).toString();
/** Définition de découpage + marquage du calque `over` : reprise du groupe `groupId` (déjà peint dans `front`) limitée à la bande. */
export function occlusionOver(id: string, groupId: string, band: OcclusionBand): { defs: string; over: string } {
  const cid = `${id}-hocc`;
  return {
    defs: `<clipPath id="${cid}" clipPathUnits="userSpaceOnUse"><rect x="${f(band.x0)}" y="${f(band.y0)}" width="${f(band.x1 - band.x0)}" height="${f(band.y1 - band.y0)}"/></clipPath>`,
    over: `<g clip-path="url(#${cid})"><use href="#${groupId}"/></g>`,
  };
}

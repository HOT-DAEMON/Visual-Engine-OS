import type { ResolvedAppearance } from '../../appearance';
import type { FaceLandmarks } from '../../face';
import { outlinePath } from '../../face/outline';
import { posedFace, posedOutline, type PosedFace } from '../../face/pose';
import { resolveAppearance } from '../../appearance';
import { generatedRepresentation } from '../../hair-grammar/puff/generated';
import { tintedPalette, type Tints } from '../../hair-grammar/repr/palette-tint';
import type { FinishInput } from '../../hair-grammar/sweep/finish';
import { lacquerPalette } from '../../hair-grammar/repr/palette-lacquer';
import { richPalette } from '../../hair-grammar/repr/palette-rich';
import { contourGap, gradientPalette, hairPalette, observedPalette, refMapFromFace, restituteGroup } from '../../hair-grammar/repr/restitute';
import { poseRepresentation } from '../../hair-grammar/repr/pose-profile';
import { getRepresentation } from '../../hair-grammar/repr/registry';
import type { FaceParams } from '../../schema';
import type { PublishedOrbits } from '../../anatomy/orbit';
import { occlusionBand, occlusionOver } from './hair-occlusion';

/**
 * RESTITUTION d'une référence extraite dans le rendu principal (docs/HAIR-REPR.md). Rend `null` — et le rendu procédural historique continue — tant que l'une des conditions manque :
 *  - `hair.reference` absent ; aucune représentation FIDÈLE enregistrée sous cet `id` ;
 *  - la tête n'est pas posée comme la référence : la distance œil proche → contour lointain de la tête posée doit valoir celle du profil à `contourTolU` près (`contourGap`). Un trait 3/4 posé sur une tête de face — ou d'un autre lacet — ne serait pas cohérent anatomiquement.
 * Rien n'est recalculé : mêmes chemins que la scène de référence, mêmes niveaux de gris → teinte des cheveux (`hairPalette`), posés par une similitude (échelle + translation) lue sur les repères du visage.
 */
/**
 * `back` : fond sombre sous le visage + bandes de nuque (la masse DERRIÈRE la tête et le cou), peint AVANT le cou (passe 44, docs/HAIR-PASS44-DEPTH.md).
 * `over` : reprise du groupe de mèches au-dessus des yeux, découpée à la bande sourcils → paupière inférieure (`hair-occlusion.ts`).
 */
export interface ReferenceHair { readonly defs: string[]; readonly front: string[]; readonly back: string[]; readonly over: string[] }
export function referenceHair(id: string, p: FaceParams, lm: FaceLandmarks, ra: ResolvedAppearance, posed: PosedFace | null, orbits?: PublishedOrbits): ReferenceHair | null {
  const ref = p.hair.reference; if (!ref) return null;
  // réglages de reflets (famille balayée) : la géométrie est reconstruite avec eux, sans toucher à la représentation enregistrée
  const sweep = ref.finish ? /^gen:sweep:(\d+)$/.exec(ref.id) : null;
  const rep = sweep ? generatedRepresentation('sweep', Number(sweep[1]), ref.finish as FinishInput) : getRepresentation(ref.id); if (!rep?.faithful) return null;
  // Référence de FACE (`anchor.pose === 'frontal'`) : cadrée sur la tête posée à 0°. Tête tournée : avec `followYawDeg` le dessin est REPROJETÉ (`pose-profile.ts`), saturé à cette valeur au-delà (mieux qu'un crâne
  // nu ou qu'un dessin de face étiré) ; sans ce champ rien n'est restitué, comme avant.
  // Une référence 3/4 garde la règle historique (tête posée requise).
  const frontal = rep.anchor.pose === 'frontal'; const yaw = frontal && posed && Math.abs(posed.yaw) >= 1 ? posed.yaw : 0;
  const pz = frontal ? (yaw === 0 || rep.followYawDeg ? posedFace(lm, 0) : null) : posed;
  if (!pz || !(Math.abs(contourGap(rep.faithful, rep.anchor, lm, pz)) <= rep.anchor.contourTolU)) return null;
  // Dégradé racine → pointe (`appearance.gradient` / `look.tipColor`) : honoré par la couche de rubans (docs/HAIR-COLOR-RENDER.md) ; sans dégradé, la palette des cheveux historique (octet pour octet).
  const colors = ref.colors ?? rep.defaultColors ?? 'engine'; const palOf = colors === 'lacquer' ? lacquerPalette : colors === 'rich' ? richPalette : hairPalette;
  const grad = colors !== 'observed' && ra.spec.gradient.length > 0 ? gradientPalette(rep.faithful, ra, (b) => resolveAppearance(b, { ...ra.spec, gradient: [] }, { model: 'hair' }), palOf) : null;
  const map = refMapFromFace(rep.faithful, rep.anchor, lm, pz);
  const lim = rep.followYawDeg ?? 0;
  const shown = yaw !== 0 && posed ? poseRepresentation(rep, map, posed.skull, Math.max(-lim, Math.min(lim, yaw)), lm.W) : rep;
  const outline = yaw !== 0 && posed ? posedOutline(lm, posed) : lm.outline;
  const painted = (colors === 'observed' ? observedPalette(rep.faithful) : null) ?? grad ?? palOf(ra);
  const g = restituteGroup(shown, map, ref.tints ? tintedPalette(painted, ref.tints as Tints) : painted, `${id}-ref`, { layers: ref.layers, scope: 'hair', faceOutline: outlinePath(outline), splitBack: true, groupId: `${id}-hair-grp` });
  const occ = occlusionOver(id, `${id}-hair-grp`, occlusionBand(lm, orbits, posed));
  return { defs: [...g.defs, occ.defs], front: [g.markup], back: g.back ? [g.back] : [], over: [occ.over] };
}

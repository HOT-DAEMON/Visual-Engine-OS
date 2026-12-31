import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import type { NoseGeometry } from '../../nose';
import type { MouthGeo } from '../types';
import { apertureNeutral } from './aperture';
import { dentition } from './dentition';
import { isthmusGeometry } from './isthmus';
import { cheekReliefs } from './cheeks';
import { salivaGeometry } from './saliva';
import { lipAnatomy } from './lips';
import { oralGeometry } from './oral';
import { surfaceActive } from './surface-plan';
import type { MouthExt } from './types';

/** `true` si une extension de la bouche demande quelque chose : sinon le rendu historique passe tel quel (identité octet pour octet). */
export function mouthExtActive(p: FaceParams): boolean {
  const m = p.mouth, C = m.commissure;
  return m.lips.mode !== 'legacy' || m.dentition.mode !== 'bands' || m.oral.mode !== 'legacy' || m.finish.preset !== 'off' || m.repr.mode !== 'volumetric' || C.depth > 0 || C.dimple > 0 || C.crease > 0 || C.pinch !== 0 || !apertureNeutral(m.aperture) || m.finish.upperColor !== null || m.finish.palette !== null || m.cavityLight.mode === 'on' || surfaceActive(m.finish.surface) || m.finish.lowerColor !== null || m.finish.liner.color !== null || m.finish.luminosity !== 0 || m.finish.saturation !== 0 || m.finish.sculpt.mode === 'on' || m.saliva.state !== 'none' || m.muscles.masseter > 0 || m.muscles.puff > 0 || m.muscles.hollow > 0 || m.muscles.buccinator > 0;
}

/** Couche d'extension de la bouche, calculée APRÈS `mouthGeometry` (qu'elle ne modifie pas) : lèvres détaillées, dentition individuelle, cavité anatomique. */
export function mouthExt(p: FaceParams, lm: FaceLandmarks, base: MouthGeo, nose: NoseGeometry): MouthExt {
  const C = p.mouth.commissure;
  const corners = C.depth > 0 || C.dimple > 0 || C.crease > 0 || C.pinch !== 0;
  const oral = oralGeometry(p, lm, base);
  return {
    lips: p.mouth.lips.mode === 'detailed' || corners ? lipAnatomy(p, lm, base, nose) : null,
    dentition: dentition(p, base),
    oral,
    isthmus: isthmusGeometry(p, lm, base),
    saliva: salivaGeometry(p, lm, base, oral?.tongue?.tip ?? null),
    cheeks: cheekReliefs(p, lm),
  };
}
export { apertureNeutral, apertureProfile } from './aperture';
export { FAMILIES } from './dentition-families';
export { resolveVis, visWord } from './visibility';
export type * from './types';
export { sculptGeo, type SculptGeo } from './sculpt';
export { mouthExtDraw, type MouthDraw, type VarietyLevel } from './variety';
export { mouthPlusDraw } from './variety-plus';
export { mouthRichDraw } from './variety-rich';

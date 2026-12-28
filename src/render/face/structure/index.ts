import type { ResolvedAppearance } from '../../../appearance';
import type { FaceLandmarks, NoseGeometry, Outline } from '../../../face';
import { facePose } from '../../../face/deform';
import { mouthGeometry, type MouthGeo } from '../../../face/mouth';
import { mouthExt, mouthExtActive } from '../../../face/mouth/ext';
import { structureGeometry, type StructureGeometry } from '../../../face/structure';
import type { LightVector } from '../../../lighting/light';
import type { FaceParams } from '../../../schema';
import { cheekGeo } from '../../../face/mouth/cheek';
import { cheekGroup, renderCheek } from './cheek';
import { renderChinStructure } from './chin';
import { renderFolds } from './folds';
import { renderInk } from './ink';
import { structureCtx } from './kit';
import { renderMouthStructured } from './mouth';
import { renderMouthExtended } from './mouth-ext';
import { renderNeckStructure } from './neck';
import { renderNoseRegions } from './nose';
import { renderTissue } from './tissue';

/** Sortie du moteur de structure : géométrie (lue par la vérification) et calques classés par EMPLACEMENT dans l'ordre de dessin du visage. */
export interface StructureLayers {
  readonly defs: string[];
  /** Avant le nez : chair des joues, creux, masséter, bord de mâchoire, tissus péri-labiaux. */
  readonly tissue: string[];
  /** Après le nez de base : parois, dômes, sillons, base, columelle, narines à rebord, philtrum. */
  readonly noseRegions: string[];
  /** Remplace la bouche classique. */
  readonly mouth: string[];
  /** Après la bouche : plis (déformation de tissu), transitions du menton, contours dessinés. */
  readonly after: string[];
  /** Derrière la tête, après le cou : ombre sous-mentonnière, muscles, platysma. */
  readonly neck: string[];
  readonly geometry: StructureGeometry;
  readonly mouthGeo: MouthGeo;
}

/** Assemble tous les calques de structure d'un visage `anatomyEngine: 'structured'`. */
export function renderStructure(id: string, p: FaceParams, lm: FaceLandmarks, nose: NoseGeometry, skin: string, ra: ResolvedAppearance, L: LightVector, outline: Outline = lm.outline): StructureLayers {
  const geometry = structureGeometry(p, lm, nose);
  const mouthGeo = mouthGeometry(p, lm);
  const pose = facePose(p, lm, geometry.tissue.cheeks);
  const c = structureCtx(id, p, lm.W, lm.H, ra, L);
  const tissue = renderTissue(c, geometry);
  // Le fini `sculpted` peint lui-même toutes les régions du nez (`render/face/nose/sculpt/`) : pas de seconde couche.
  const noseRegions = p.nose.finish === 'sculpted' ? [] : renderNoseRegions(c, nose, skin);
  // Extensions de la bouche (docs/MOUTH-ENGINE.md) : le rendu historique reste le référent neutre, identique à l'octet près tant qu'aucune extension n'est demandée.
  const mouth = mouthExtActive(p) ? renderMouthExtended(c, mouthGeo, skin, mouthExt(p, lm, mouthGeo, nose)) : renderMouthStructured(c, mouthGeo, skin);
  const cheek = cheekGeo(p, lm, mouthGeo);
  const after = [...(cheek ? cheekGroup(renderCheek(c, cheek)) : []), ...renderFolds(c, geometry, mouthGeo, pose.field, pose.pulls.foldDeepen), ...(p.chin.finish === 'sculpted' ? [] : renderChinStructure(c, geometry)), ...renderInk(c, lm, nose, geometry, mouthGeo, outline)];
  const neck = renderNeckStructure(c, lm, geometry);
  return { defs: [...c.kit.defs, ...mouth.defs], tissue, noseRegions, mouth: mouth.markup, after, neck, geometry, mouthGeo };
}

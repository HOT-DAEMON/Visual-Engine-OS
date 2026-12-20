import { generateRandomFace, type SceneInput } from '../index';
import { faceLandmarks } from '../face';
import { FaceParams } from '../schema';
import { generatedRepresentation, type GenFamily } from '../hair-grammar/puff/generated';
import { fitYaw, registerRepresentation } from '../hair-grammar/repr';
import type { RibbonProfile } from '../hair-grammar/ribbon';

/** Scène de rendu d'une coiffure générée (tête complète, hôte + yeux), comme `scripts/hair-grammar/render-pass34.ts` : sert à la vérification de profondeur et aux artefacts de la passe 44. */
export function genScene(family: GenFamily, seed: number, color = '#2a1d18', faceSeed = 321): SceneInput & { objects: never[] } {
  const f = generateRandomFace(faceSeed, { id: 'h', transform: { x: 430, y: 470, scale: 0.62 }, hair: { style: 'bald', color, seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const rep = generatedRepresentation(family, seed); registerRepresentation(rep);
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const fit = fitYaw(rep.faithful as RibbonProfile, rep.anchor, lm);
  host.face = { ...host.face, headPose: { yawDeg: fit.yawDeg }, hair: { ...(host.face.hair as object), reference: { id: rep.id, layers: 'ribbons' } } };
  return { width: 860, height: 1100, background: '#efece6', objects: f.objects } as never;
}

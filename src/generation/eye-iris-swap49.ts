import { mulberry32 } from '../core/prng';
import { applyIrisPreset } from './eye-gallery-ext2';
import { PHOTO3_IRIS_FAMILIES, photoIrisFamily3, type Photo3IrisFamily } from './eye-iris-families-photo3';
import { PHOTO4_IRIS_FAMILIES, photoIrisFamily4, type Photo4IrisFamily } from './eye-iris-families-photo4';
import type { EyeInput } from './random-eye-helpers';

/**
 * Passe 49 — ÉCHANGE d'iris dans le mode `eyeFeatureVariation: 'rich'` : une part des yeux reçoit, À LA PLACE de son iris, un iris complet d'une famille de la photo 3 (réfs 41, 44, 45a, 45b), construit par `photoIrisFamily3`
 * et posé par `applyIrisPreset` (le même geste que les familles des passes précédentes : couches, détail, lueur, limbe, fibres, pupille, reflets). AUCUNE fusion : l'iris d'origine est remplacé en bloc, jamais complété par un
 * atome d'une autre famille (correction de la première version de la passe 49, qui plaquait le soleil / la lune sur des iris de la réf. 10).
 * Les yeux dont l'iris est déjà une famille à constellation ou à braises (réf. 10) gardent leur iris. Flux dérivé `seed ^ IRIS49_SALT` (les tirages des passes précédentes ne bougent pas), même tirage pour les deux yeux ;
 * la variation du CONTENU (rayons, étoiles, trame, teintes) est tirée dans la famille, par un second flux de la même graine. Jamais en fini `flat` / `cel` (le fini ombré est requis par les dégradés et les atomes d'iris).
 */
export const IRIS49_SALT = 0x49e3b501;
export const IRIS49_SHARE = 0.16;
/** Passe 50 : second flux d'échange (`seed ^ IRIS50_SALT`) pour les 13 familles de la photo 4 ; il ne s'applique qu'aux yeux que le premier flux a LAISSÉS (les 16 % de la passe 49 ne bougent pas), part 0,2 de ceux-ci. */
export const IRIS50_SALT = 0x50a11ce5;
export const IRIS50_SHARE = 0.2;
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});

export function irisFamilySwap(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Obj): { readonly family: Photo3IrisFamily | Photo4IrisFamily; readonly eye: EyeInput } | null {
  if (finish !== 'shaded') return null;
  const det = obj(obj(eye.iris).detail); if (det.constellation || det.embers) return null;
  const rnd = mulberry32((seed ^ IRIS49_SALT) >>> 0); if (rnd() >= IRIS49_SHARE) return irisFamilySwap50(seed, eye);
  const family = PHOTO3_IRIS_FAMILIES[Math.min(PHOTO3_IRIS_FAMILIES.length - 1, Math.floor(rnd() * PHOTO3_IRIS_FAMILIES.length))] as Photo3IrisFamily;
  const style = String(obj(eye.shape).style ?? '');
  return { family, eye: applyIrisPreset(eye as unknown as EyeInput, photoIrisFamily3(family, mulberry32((seed ^ IRIS49_SALT ^ 0x2545f491) >>> 0)), style, false) };
}

/** Passe 50 : échange d'iris par les familles de la photo 4 (une famille = une référence ; aucune fusion avec l'iris d'origine). */
function irisFamilySwap50(seed: number, eye: Obj): { readonly family: Photo4IrisFamily; readonly eye: EyeInput } | null {
  const rnd = mulberry32((seed ^ IRIS50_SALT) >>> 0); if (rnd() >= IRIS50_SHARE) return null;
  const family = PHOTO4_IRIS_FAMILIES[Math.min(PHOTO4_IRIS_FAMILIES.length - 1, Math.floor(rnd() * PHOTO4_IRIS_FAMILIES.length))] as Photo4IrisFamily;
  const style = String(obj(eye.shape).style ?? '');
  return { family, eye: applyIrisPreset(eye as unknown as EyeInput, photoIrisFamily4(family, mulberry32((seed ^ IRIS50_SALT ^ 0x2545f491) >>> 0)), style, false) };
}

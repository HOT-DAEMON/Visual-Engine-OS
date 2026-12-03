/** Figure de dos complète (itération 11) : corps (volumes, caméra lacet 180°) + tête 3D de dos recalée sur l'hôte. */
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace, SceneSpec } from '../../src';
import { ARCHETYPES, withAgeNeck, type BodyInput } from '../../src/body';
import { earShoulderShift, head3dPlacement, headForwardShiftX, headYawFor, neckRaiseFor, nuchalClipY } from '../../src/body/head-back';
import { EAR_SHOULDER_NORMAL_MAX_H } from '../../src/verify/ear-shoulder';
import { ENGINE_FIT } from '../../src/head-turntable/engines/engine-fit';
import { bodyVolumes, renderVolumesPixel } from '../../src/body/volume';
import { hostFace } from '../../src/render/face';
import { head3dSubject } from '../../src/render/head-3d';
import { BG, bodyHost } from './body-host';
export const T = { x: 190, y: 62, scale: 0.27 };
export interface BackFigure { readonly svg: string; readonly clipY: number; readonly placement: ReturnType<typeof head3dPlacement>; /** Itération 16 : les deux couches séparées (corps, tête) pour mesurer ce que chacune couvre ; `compose(true, false)` = corps seul. */ readonly compose: (withBody: boolean, withHead: boolean) => string; /** Itération 17 : recul appliqué au cou et à la tête (h, vers l'ARRIÈRE du corps ; nom historique). */ readonly neckForward: number }
/** `raise` : de combien (en hauteurs de tête) le haut du cou du corps est remonté vers l'occiput pour la vue de dos (le cou du corps s'arrête à chinY − 0,12 h, sous la nuque). */
export function backFigure(arch: string, seed = 11, yaw = 180, viewBox = '0 -10 380 760', width = 760, raise: number | 'auto' = 0.12, neg: { headDx?: number; headScale?: number; neckShorten?: number; baseHalfScale?: number; vol?: Record<string, unknown>; noClip?: boolean; viewClip?: number; noHeadNeck?: boolean; ageNeck?: number; skinAnchor?: boolean; /** Itération 17 : avance du cou et de la tête (h) ; 'auto' = alignement oreille / épaule mesuré (earShoulderForward). Défaut absent = 0 (rendu inchangé). */ neckForward?: number | 'auto' | 'plumb'; /** Itération 18 : lacet passé à la tête 3D. Défaut absent = `headYawFor(yaw)` (la tête regarde du côté du corps ; avant l'itération 18 elle recevait le même lacet et regardait vers le dos à 45°, 90° et 135°). `headYaw: yaw` redonne l'ancien rendu (tests négatifs). */ headYaw?: number } = {}): BackFigure {
  const H = bodyHost(seed, neg.ageNeck), fwd = neg.neckForward === 'auto' || neg.neckForward === 'plumb' ? earShoulderShift(bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, H.a, {} as never).landmarks.get('acromion.R')!.z, ENGINE_FIT.zPorion, H.a.h, neg.neckForward === 'auto' ? EAR_SHOULDER_NORMAL_MAX_H : 0) : (neg.neckForward ?? 0), f = generateRandomFace(seed, { id: 'f', transform: T }), base = { width: 380, height: 700, background: null as null };
  if (neg.ageNeck !== undefined) { const h0 = f.objects[0] as unknown as { face: Parameters<typeof withAgeNeck>[0] }; h0.face = withAgeNeck(h0.face, neg.ageNeck); }
  const host = SceneSpec.parse({ ...base, objects: f.objects }).objects.find((o) => o.kind === 'host') as never, { lm } = hostFace(host), { spec } = head3dSubject(host, { skull: {}, variation: undefined, hair: undefined, hairline: 'host' } as never);
  const pl0 = head3dPlacement(T, lm.H, lm.eyeY, (spec as unknown as { eye: { y: number } }).eye.y), pl = { x: pl0.x + (neg.headDx ?? 0) + headForwardShiftX(yaw, fwd, H.a.h, T.scale), y: pl0.y, scale: pl0.scale * (neg.headScale ?? 1) }; // `neg` : défauts volontaires pour les tests négatifs
  const sc = compileScene({ ...base, objects: [...f.objects, { kind: 'head_3d', id: 't0', host: 'f', yaw: neg.headYaw ?? headYawFor(yaw), pitch: 0, resolution: 2, ...(neg.noHeadNeck ? { neck: false } : {}), transform: pl }] } as never);
  if (!sc.ok) throw new Error(sc.issues.join());
  const head = sc.svg.slice(sc.svg.lastIndexOf('<g transform')).replace(/<\/svg>\s*$/, '');
  const aB = { ...H.a, baseHalf: H.a.baseHalf * (neg.baseHalfScale ?? 1), chinY: H.a.chinY - (raise === 'auto' ? neckRaiseFor(yaw) : raise) * H.a.h, baseY: H.a.baseY - (neg.neckShorten ?? 0) * (H.a.baseY - H.a.chinY) }, set = bodyVolumes((ARCHETYPES as Record<string, unknown>)[arch] as BodyInput, aB, (fwd > 0 ? { ...(neg.vol ?? {}), torso: { ...((neg.vol as { torso?: object } | undefined)?.torso ?? {}), neckForward: fwd } } : (neg.vol ?? {})) as never), m = renderVolumesPixel(set, { skin: H.skin, heightPx: 1400, camera: { yaw, pitch: 0, pivot: { x: 0, y: 0, z: 0 } }, uid: 'fb', ...(neg.skinAnchor ? { skinAnchor: true } : {}) });
  const clipY = neg.noClip ? 1e5 : neg.viewClip !== undefined ? T.y + T.scale * (aB.chinY + neg.viewClip * aB.h) : nuchalClipY(T, aB.chinY, aB.h), [, , vw, vh] = viewBox.split(' ').map(Number) as [number, number, number, number];
  const compose = (withBody: boolean, withHead: boolean): string => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${viewBox}" width="${width}" height="${Math.round((width * vh) / vw)}"><rect x="-500" y="-500" width="1400" height="2400" fill="${BG}"/>${withBody ? `<g transform="translate(${T.x} ${T.y}) scale(${T.scale})">${m.svg}</g>` : ''}${withHead ? `<clipPath id="hc"><rect x="-500" y="-500" width="1400" height="${clipY + 500}"/></clipPath><g clip-path="url(#hc)">${head}</g>` : ''}</svg>`;
  return { svg: compose(true, true), clipY, placement: pl, compose, neckForward: fwd };
}
export const backPng = (f: BackFigure): Buffer => new Resvg(f.svg).render().asPng();

import { lin, gam } from '../../relief/oklab';
import { lightVector, type LightVector } from '../../lighting/light';
import type { LightModel } from '../../relief/model';
import type { FaceLandmarks } from '../../face';
import type { FaceParams } from '../../schema';
import { PART } from '../../head-turntable/mesh';
import { dirToCam } from '../../head-turntable/math';
import { sectionAt } from '../../head-turntable/sections';
import { py } from '../../head-turntable/engines/units';
import type { HeadTurnSpec, View } from '../../head-turntable/types';
import { faceChart, type SkinPoint } from './chart';
import { createSampler } from './compose';
import { norm, shade, surfaceLights, type Vec3 } from './shade';

/**
 * RENDU sur la tête 3D (turntable) : chaque pixel du tampon géométrique est ramené aux MÊMES coordonnées anatomiques (θ, v) que la face, donc les marques
 * tournent avec la tête, passent derrière le crâne et reviennent à leur place. Même échantillonneur, même interaction lumière : seule la géométrie change.
 */
export type HeadSkinPainter = (rgb: [number, number, number], p: { x: number; y: number; z: number }, n: { x: number; y: number; z: number }, part: number, view: View, L: LightModel | undefined) => [number, number, number];

/** Point de la tête (unités U) → point anatomique ; même convention que la face : θ = asin(x / demi-largeur), prolongée vers l'arrière. */
export function headSkinPoint(spec: HeadTurnSpec, lm: FaceLandmarks, p: { x: number; y: number; z: number }, part: number): SkinPoint {
  const v = faceChart(lm).toSkin(0, (py(p.y) * lm.H) / 1000).v;
  // Pavillon : sa profondeur sert d'azimut (avant → arrière), pour que les champs ne s'y étirent pas en rayures.
  if (part === PART.ear || part === PART.earBack) return { theta: (p.x >= 0 ? 1 : -1) * (98 - Math.max(-0.2, Math.min(0.2, p.z)) * 140), v };
  const s = sectionAt(spec, p.y), a = Math.max(1e-4, s.a), q = (Math.asin(Math.max(-1, Math.min(1, p.x / a))) * 180) / Math.PI;
  const back = part === PART.neck ? p.z < spec.neck.zc : p.z < s.zc;
  return { theta: back ? (p.x >= 0 ? 180 - q : -180 - q) : q, v };
}

export function headSkinPainter(spec: HeadTurnSpec, params: FaceParams, lm: FaceLandmarks, skinHex: readonly [number, number, number], headPx: number): HeadSkinPainter | undefined {
  const cx = params.skinMaterial.complexion;
  if (!cx) return undefined;
  const base = [lin(skinHex[0]), lin(skinHex[1]), lin(skinHex[2])] as const, mmPerPx = 230 / headPx;
  const sampler = createSampler(cx, base, { mmPerPx, renderMode: params.renderMode });
  const lights = surfaceLights(cx.surface.lights.map((l) => ({ kind: l.kind, v: lightVector(l) })), sampler.comp0, cx.vascular.translucency);
  const E = 0.35;
  return (rgb, p, n, part, view, model) => {
    const pt = headSkinPoint(spec, lm, p, part), s = sampler.sample(pt), kind = part === PART.neck ? 'neck' : 'head';
    const nc = dirToCam(n, view, kind, p.y), N: Vec3 = [nc.x, nc.y, nc.z];
    let nb = N, ao = 0;
    if (!sampler.flat) {
      // Gradient du relief le long de la surface (azimut et hauteur), appliqué à la normale dans le repère de la tête.
      const h0 = sampler.height(pt), dth = (E / 78) * (180 / Math.PI), dv = E / 220;
      const hs = (sampler.height({ theta: pt.theta + dth, v: pt.v }).h - h0.h) / E, ht = (sampler.height({ theta: pt.theta, v: pt.v + dv }).h - h0.h) / E;
      const th = (pt.theta * Math.PI) / 180, m = dirToCam({ x: n.x - hs * Math.cos(th), y: n.y - ht, z: n.z + hs * Math.sin(th) }, view, kind, p.y);
      nb = norm(m.x, m.y, m.z); ao = h0.ao;
    }
    const L: LightVector = model ? { x: model.dir.x, y: model.dir.y, z: model.dir.z, color: model.color, intensity: 1 } : { x: -0.29, y: -0.52, z: 0.8, color: '#ffffff', intensity: 1 };
    const out = shade({ sample: s, base, n: N, nb, ao, L, lights, thin: part === PART.ear ? 1 : 0, exposure: cx.surface.exposure });
    const res: [number, number, number] = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      let v = Math.min(255, rgb[c]! * out.ratio[c]!);
      v += (s.coat[c]! - v) * s.coat[3];
      v += (255 - v) * out.add[c]!;
      res[c] = v;
    }
    if (sampler.style.mono) { const y = gam(0.2126 * lin(res[0]) + 0.7152 * lin(res[1]) + 0.0722 * lin(res[2])); return [y, y, y]; }
    return res;
  };
}

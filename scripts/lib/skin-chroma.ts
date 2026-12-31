import { generateRandomFace, compileSceneCached as compileScene } from '../../src';
import { deepMerge } from '../../src/generation/random-face-anatomy';
import { applyStylization } from '../../src/face/stylize';
import { faceLandmarks } from '../../src/face';
import { FaceParams } from '../../src/schema';
import type { SkinComplexionInput, SceneInput } from '../../src/schema';
import { BASE_OPTS } from './board';
import { rasterPng } from './raster';

/** Portrait d'essai de la complexion : même identité géométrique (graine), seule la peau change. */
export interface PortraitSpec {
  readonly complexion?: SkinComplexionInput | undefined;
  readonly skin?: string;
  readonly seed?: number;
  readonly patch?: Record<string, unknown>;
  readonly light?: Record<string, unknown>;
  /** Gros plan : centre en fractions (x de la demi-largeur, y de H) et grossissement. */
  readonly zoom?: { readonly x: number; readonly y: number; readonly k: number };
  /** Remplace la face par la tête 3D éclairée à ce lacet (°). */
  readonly yaw3d?: number;
  /** Ajoute le corps (preuve que le sous-ton se propage au-delà de la tête). */
  readonly body?: boolean;
}
export function portraitScene(spec: PortraitSpec, w: number, h: number): SceneInput {
  const f0 = generateRandomFace(spec.seed ?? 4242, { ...BASE_OPTS });
  const host0 = f0.objects[0] as unknown as { face: Record<string, unknown>; material: Record<string, unknown> };
  const patch = deepMerge(deepMerge(host0.face, spec.patch ?? {}) as never, (spec.complexion === undefined ? {} : { skinMaterial: { model: 'skin', complexion: spec.complexion } }) as never);
  // Couleur imposée : le dégradé d'apparence tiré au hasard est retiré, sinon il masquerait la carnation demandée.
  if (spec.skin) delete (patch as { skin: Record<string, unknown> }).skin.gradient;
  const params = applyStylization(FaceParams.parse(patch));
  const lm = faceLandmarks(params, f0.width, f0.height);
  const top = -lm.H / 2 - 0.02 * lm.H, bot = lm.neck.bottomY;
  const fit = Math.min(w / (lm.W * 1.2), h / ((bot - top) * 1.04));
  const s = spec.zoom ? (w / (lm.W * 1.2)) * spec.zoom.k : fit;
  const fx = spec.zoom ? spec.zoom.x * (lm.W / 2) : 0, fy = spec.zoom ? spec.zoom.y * lm.H : (top + bot) / 2;
  const host = { ...f0.objects[0], face: params, material: { ...host0.material, ...(spec.skin ? { color: spec.skin } : {}) }, transform: { x: w / 2 - fx * s, y: h / 2 - fy * s, scale: s, rotationDeg: 0 } };
  const bg = '#3b4157';
  if (spec.yaw3d !== undefined) {
    const hidden = { ...host, transform: { x: -9999, y: -9999, scale: 1, rotationDeg: 0 } };
    return { width: w, height: h, background: bg, objects: [hidden, { kind: 'head_3d', id: 'h3', host: (host as unknown as { id: string }).id, yaw: spec.yaw3d, lit: {}, transform: { x: w / 2, y: h * 0.1, scale: (w / 420) * 1.25, rotationDeg: 0 } }] } as unknown as SceneInput;
  }
  if (spec.body) {
    const k = h / (lm.H * 5.2), placed = { ...host, transform: { x: w / 2, y: h * 0.12, scale: k, rotationDeg: 0 } };
    return { width: w, height: h, background: bg, objects: [placed, { kind: 'body', id: 'body', host: (host as unknown as { id: string }).id, body: {} }, ...f0.objects.slice(1)] } as unknown as SceneInput;
  }
  return { width: w, height: h, background: bg, light: { azimuthDeg: 325, elevationDeg: 48, color: '#ffffff', intensity: 1, ...spec.light }, objects: [host, ...f0.objects.slice(1)] } as unknown as SceneInput;
}
export function portraitSvg(spec: PortraitSpec, w: number, h: number): string {
  const r = compileScene(portraitScene(spec, w, h));
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return r.svg;
}
export const portrait = (spec: PortraitSpec, w: number, h: number): { png: Buffer } => ({ png: rasterPng(portraitSvg(spec, w, h), {}) });

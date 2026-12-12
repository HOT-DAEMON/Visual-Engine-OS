import { generateRandomFace, type RandomFaceOptions } from '../../src';
import { head3dSubject } from '../../src/render/head-3d';
import { Head3dSpec } from '../../src/schema/head-3d';
import { SceneSpec } from '../../src/schema/scene';
import { renderHead, defaultFrame, type HeadTurnSpec } from '../../src/head-turntable';
import { lightModelOfSpec } from '../../src/relief';
import { patternById } from '../../src/relief/patterns';
import { encodePngRgba } from '../../src/core/png';
import { hostFace } from '../../src/render/face';

/**
 * Outillage des preuves du NEZ 3D PAR RÉGIONS (docs/NOSE-3D-REGIONS.md) : une tête `head_3d` complète (même chemin que la scène : hôte analysé par le schéma, `head3dSubject`),
 * rendue à un lacet, éclairée (lumière trois-quarts de la planche) ou non (ombrage de référence), puis recadrée sur le nez ou sur la tête entière.
 * `historic: true` retire les régions de la spec : MÊME hôte, ancienne construction 3D (bosse + ailes) — l'« avant » des planches avant / après.
 */
export interface NoseCase { readonly seed: number; readonly family?: string; readonly variety?: string; readonly nose?: Record<string, unknown>; readonly hair?: Record<string, unknown> | null; readonly label?: string }

export function caseSpec(c: NoseCase): { spec: HeadTurnSpec; host: never } {
  const o: RandomFaceOptions = { id: 'f', ...(c.variety ? { variety: c.variety as never } : {}), ...(c.family ? { noseFamily: c.family as never } : {}), ...(c.hair === null ? {} : { hair: (c.hair ?? { style: 'bald' }) as never }), facialHair: { beard: 'none', mustache: 'none' } as never, anatomy: { nose: { finish: 'sculpted', ...(c.nose ?? {}) } } as never };
  const F = generateRandomFace(c.seed, o);
  const host = SceneSpec.parse({ width: 100, height: 100, objects: F.objects } as never).objects.find((x: { id: string }) => x.id === 'f') as never;
  return { spec: head3dSubject(host, Head3dSpec.parse({ kind: 'head_3d', id: 'h', host: 'f' })).spec, host };
}

const LIT = (() => { const q = patternById('three-quarter-right'); return lightModelOfSpec({}, { style: q.style, shadowHue: q.shadowHue, bias: q.bias, light: { azimuthDeg: q.azimuthDeg, elevationDeg: q.elevationDeg, shadowHardness: q.hardness, sourceSize: q.sourceSize } } as never); })();

export interface CellOpts { readonly yaw: number; readonly lit?: boolean; readonly w: number; readonly h: number; readonly zoom?: number; readonly full?: boolean; readonly historic?: boolean; /** Hauteur du cadre de rendu (px, défaut 900 ; 600 pour les tests rapides). */ readonly frame?: number }

/** Rendu brut : nez recadré (centre entre la racine et la base, suit le lacet) ou tête entière (`full`). */
export function noseRaw(c: NoseCase, o: CellOpts): { w: number; h: number; rgba: Uint8ClampedArray } {
  const { spec: s0, host } = caseSpec(c), spec = o.historic ? { ...s0, nose: { ...s0.nose, regions: undefined } } : s0;
  const H = o.full ? o.h : (o.frame ?? 900), r = renderHead({ yaw: o.yaw, pitch: 0, roll: 0 }, spec, { frame: defaultFrame(H), ss: 2, background: '#ffffff', ...(o.lit ? { light: LIT, shadowTint: hostFace(host).params.skin.light.shadow } : {}) });
  if (o.full) return { w: r.w, h: r.h, rgba: r.rgba };
  const Z = o.zoom ?? 1, a = (o.yaw * Math.PI) / 180, zc = s0.nose.tipZ - 0.07, xc = 0;
  const cx = r.originX + (xc * Math.cos(a) - zc * Math.sin(a)) * r.ppu, cy = r.originY + ((s0.nose.rootY + 2 * s0.nose.baseY) / 3) * r.ppu;
  const out = new Uint8ClampedArray(o.w * o.h * 4);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    const sx = Math.round(cx + (x - o.w / 2) / Z), sy = Math.round(cy + (y - o.h / 2) / Z), d = 4 * (y * o.w + x);
    if (sx < 0 || sy < 0 || sx >= r.w || sy >= r.h) { out[d] = out[d + 1] = out[d + 2] = out[d + 3] = 255; continue; }
    const k = 4 * (sy * r.w + sx); out[d] = r.rgba[k]!; out[d + 1] = r.rgba[k + 1]!; out[d + 2] = r.rgba[k + 2]!; out[d + 3] = 255;
  }
  return { w: o.w, h: o.h, rgba: out };
}

/** Cellule PNG (voir `noseRaw`). */
export function noseCell(c: NoseCase, o: CellOpts): Buffer { const r = noseRaw(c, o); return encodePngRgba(r.w, r.h, r.rgba); }

/** Part des pixels dont la luminance diffère de plus de `thr` entre deux rendus de même taille : la « différence visible » d'un paramètre. */
export function visibleDiff(a: { w: number; h: number; rgba: Uint8ClampedArray }, b: { w: number; h: number; rgba: Uint8ClampedArray }, thr = 14): number {
  let n = 0; const L = (q: Uint8ClampedArray, k: number): number => 0.299 * q[k]! + 0.587 * q[k + 1]! + 0.114 * q[k + 2]!;
  for (let k = 0; k < a.w * a.h * 4; k += 4) if (Math.abs(L(a.rgba, k) - L(b.rgba, k)) > thr) n++;
  return n / (a.w * a.h);
}

/** Part des pixels dont l'appartenance à la tête (≠ fond blanc) diffère entre deux rendus de même taille : écart de SILHOUETTE (profil à 90°). */
export function silhouetteDiff(a: { w: number; h: number; rgba: Uint8ClampedArray }, b: { w: number; h: number; rgba: Uint8ClampedArray }): number {
  const bg = (q: Uint8ClampedArray, k: number): boolean => q[k]! > 250 && q[k + 1]! > 250 && q[k + 2]! > 250; let n = 0;
  for (let k = 0; k < a.w * a.h * 4; k += 4) if (bg(a.rgba, k) !== bg(b.rgba, k)) n++;
  return n / (a.w * a.h);
}

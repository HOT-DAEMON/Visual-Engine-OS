import { caseSpec, type NoseCase } from '../nose-3d/kit';
import { renderHead, defaultFrame } from '../../src/head-turntable';
import { project, toCam, v3 } from '../../src/head-turntable/math';
import { withRig } from '../../src/head-turntable/roll';
import { rasterize } from '../../src/head-turntable/raster';
import { buildParts } from '../../src/head-turntable/parts';
import { PART } from '../../src/head-turntable/mesh';
import { lightModelOfSpec, patternById } from '../../src/relief';
import type { HeadTurnSpec } from '../../src/head-turntable/types';

/** Outillage des planches du NEZ VOLUMÉTRIQUE (docs/NOSE-VOLUME.md) : même chemin de tête que la scène, rotation complète (lacet, tangage, roulis), éclairé ou non. */
/** Modèle de lumière d'un motif de la planche 09 (`src/relief/patterns.ts`) ; `three-quarter-right` est l'éclairage par défaut des preuves. */
export const lightOf = (id: string): ReturnType<typeof lightModelOfSpec> => {
  const q = patternById(id);
  return lightModelOfSpec({}, { style: q.style, shadowHue: q.shadowHue, bias: q.bias, light: { azimuthDeg: q.azimuthDeg, elevationDeg: q.elevationDeg, shadowHardness: q.hardness, sourceSize: q.sourceSize } } as never);
};
export const LIT = lightOf('three-quarter-right');
export interface Shot { readonly yaw?: number; readonly pitch?: number; readonly roll?: number; readonly lit?: boolean; readonly zoom?: number; /** Hauteur du rendu source (défaut 900) : au-delà, le gros plan est NET au lieu d'être agrandi pixel à pixel. `zoom` reste exprimé pour 900. */ readonly res?: number; /** Motif d'éclairage (défaut `three-quarter-right`). */ readonly light?: string }
export interface Img { readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray }

export const volumeCase = (family: string, nose: Record<string, unknown> = {}, seed = 102): NoseCase => ({ seed, family, nose: { volume: {}, ...nose } });
export const specOf = (c: NoseCase): HeadTurnSpec => caseSpec(c).spec;

/** Tête entière (`h` = hauteur du rendu). */
export function headShot(spec: HeadTurnSpec, s: Shot, h: number): Img {
  const r = renderHead({ yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, roll: s.roll ?? 0 }, spec, { frame: defaultFrame(h), ss: 2, background: '#ffffff', ...(s.lit === false ? {} : { light: s.light ? lightOf(s.light) : LIT }) });
  return { w: r.w, h: r.h, rgba: r.rgba };
}
/** Nez recadré (cellule w × h), tiré d'un rendu de 900 px. */
export function noseShot(spec: HeadTurnSpec, s: Shot, w: number, h: number): Img {
  const res = s.res ?? 900, view = { yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, roll: s.roll ?? 0 }, r = renderHead(view, spec, { frame: defaultFrame(res), ss: 2, background: '#ffffff', ...(s.lit === false ? {} : { light: s.light ? lightOf(s.light) : LIT }) });
  const rig = withRig(view, spec), c = project(toCam(v3(0, spec.nose.baseY - 0.055, spec.nose.tipZ - 0.07), rig, 'head'), rig), Z = (s.zoom ?? 1.8) * (900 / res), out = new Uint8ClampedArray(w * h * 4).fill(255);
  const X = r.originX + c.x * r.ppu, Y = r.originY + c.y * r.ppu;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.round(X + (x - w / 2) / Z), sy = Math.round(Y + (y - h / 2) / Z); if (sx < 0 || sy < 0 || sx >= r.w || sy >= r.h) continue;
    out.set(r.rgba.subarray(4 * (sy * r.w + sx), 4 * (sy * r.w + sx) + 4), 4 * (y * w + x));
  }
  return { w, h, rgba: out };
}
/**
 * Plusieurs recadrages d'UN SEUL rendu (un rendu de 900 px coûte ≈ 15 s) : `at` = point de la tête (repère de la tête, U) au centre de la cellule, `zoom` = grossissement.
 * Sert aux preuves de la transition sous la pointe : le même point (sous la pointe, seuil des narines) suivi sous plusieurs vues.
 */
export function noseCrops(spec: HeadTurnSpec, s: Shot, crops: readonly { readonly at: readonly [number, number, number]; readonly zoom: number }[], w: number, h: number): Img[] {
  const view = { yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, roll: s.roll ?? 0 }, r = renderHead(view, spec, { frame: defaultFrame(900), ss: 2, background: '#ffffff', ...(s.lit === false ? {} : { light: s.light ? lightOf(s.light) : LIT }) });
  const rig = withRig(view, spec);
  return crops.map(({ at, zoom }) => {
    const c = project(toCam(v3(at[0], at[1], at[2]), rig, 'head'), rig), out = new Uint8ClampedArray(w * h * 4).fill(255), X = r.originX + c.x * r.ppu, Y = r.originY + c.y * r.ppu;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sx = Math.round(X + (x - w / 2) / zoom), sy = Math.round(Y + (y - h / 2) / zoom); if (sx < 0 || sy < 0 || sx >= r.w || sy >= r.h) continue;
      out.set(r.rgba.subarray(4 * (sy * r.w + sx), 4 * (sy * r.w + sx) + 4), 4 * (y * w + x));
    }
    return { w, h, rgba: out };
  });
}
/** Assemble des cellules de même taille en planche (lignes × colonnes). */
export function sheet(rows: readonly (readonly Img[])[]): Img {
  const cw = rows[0]![0]!.w, ch = rows[0]![0]!.h;
  if (rows.some((r) => r.some((im) => im.w !== cw || im.h !== ch))) throw new Error(`planche : cellules de tailles différentes (attendu ${cw} × ${ch})`);   // sinon l'image sort brouillée, sans erreur
  const W = cw * Math.max(...rows.map((r) => r.length)), H = ch * rows.length, out = new Uint8ClampedArray(W * H * 4).fill(255);
  rows.forEach((r, i) => r.forEach((im, j) => { for (let y = 0; y < ch; y++) out.set(im.rgba.subarray(4 * y * cw, 4 * (y + 1) * cw), 4 * ((i * ch + y) * W + j * cw)); }));
  return { w: W, h: H, rgba: out };
}

/** Masque du NEZ seul (rastérisation, aucune peinture) à une vue donnée : 1 = pixel du nez. Sert à comparer le contour du nez, ce que `silhouetteDiff` (fond blanc de la tête entière) ne peut pas faire. */
export function noseMask(spec: HeadTurnSpec, yaw: number, pitch: number): { w: number; h: number; mask: Uint8Array } {
  const g = rasterize(buildParts(spec), withRig({ yaw, pitch, roll: 0 }, spec), defaultFrame(600)), mask = new Uint8Array(g.id.length);
  for (let k = 0; k < mask.length; k++) if (g.id[k] === PART.nose) mask[k] = 1;
  return { w: g.w, h: g.h, mask };
}
/** Écart de deux masques de nez : surface changée ÷ réunion (`area`), et pixels de CONTOUR (pixel du nez voisin d'un pixel hors nez) changés ÷ contour de A (`contour`). */
export function maskDiff(a: { w: number; mask: Uint8Array }, b: { w: number; mask: Uint8Array }): { area: number; contour: number } {
  const W = a.w, edge = (m: Uint8Array, k: number): boolean => m[k] === 1 && (!m[k - 1] || !m[k + 1] || !m[k - W] || !m[k + W]);
  let xor = 0, uni = 0, cx = 0, ca = 0;
  for (let k = W + 1; k < a.mask.length - W - 1; k++) {
    const p = a.mask[k]!, q = b.mask[k]!; if (p | q) uni++; if (p !== q) xor++;
    const ea = edge(a.mask, k), eb = edge(b.mask, k); if (ea) ca++; if (ea !== eb) cx++;
  }
  return { area: xor / Math.max(1, uni), contour: cx / Math.max(1, ca) };
}

/** Part des pixels dont un canal change de plus de 8 niveaux (et de plus de 40), entre deux cellules de même taille. */
export function changedShare(a: Img, b: Img): string {
  let n8 = 0, n40 = 0;
  for (let k = 0; k < a.w * a.h; k++) { const d = Math.max(Math.abs(a.rgba[4 * k]! - b.rgba[4 * k]!), Math.abs(a.rgba[4 * k + 1]! - b.rgba[4 * k + 1]!), Math.abs(a.rgba[4 * k + 2]! - b.rgba[4 * k + 2]!)); if (d > 8) n8++; if (d > 40) n40++; }
  return `${(100 * n8 / (a.w * a.h)).toFixed(1)} % (>40 : ${(100 * n40 / (a.w * a.h)).toFixed(1)} %)`;
}

import { caseSpec, type NoseCase } from '../nose-3d/kit';
import { renderHead, defaultFrame } from '../../src/head-turntable';
import { project, toCam, v3 } from '../../src/head-turntable/math';
import { withRig } from '../../src/head-turntable/roll';
import { lightModelOfSpec, patternById } from '../../src/relief';
import type { HeadTurnSpec } from '../../src/head-turntable/types';

/** Outillage des planches du NEZ VOLUMÉTRIQUE (docs/NOSE-VOLUME.md) : même chemin de tête que la scène, rotation complète (lacet, tangage, roulis), éclairé ou non. */
/** Modèle de lumière d'un motif de la planche 09 (`src/relief/patterns.ts`) ; `three-quarter-right` est l'éclairage par défaut des preuves. */
export const lightOf = (id: string): ReturnType<typeof lightModelOfSpec> => {
  const q = patternById(id);
  return lightModelOfSpec({}, { style: q.style, shadowHue: q.shadowHue, bias: q.bias, light: { azimuthDeg: q.azimuthDeg, elevationDeg: q.elevationDeg, shadowHardness: q.hardness, sourceSize: q.sourceSize } } as never);
};
export const LIT = lightOf('three-quarter-right');
export interface Shot { readonly yaw?: number; readonly pitch?: number; readonly roll?: number; readonly lit?: boolean; readonly zoom?: number; /** Motif d'éclairage (défaut `three-quarter-right`). */ readonly light?: string }
export interface Img { readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray }

export const volumeCase = (family: string, nose: Record<string, unknown> = {}, seed = 102): NoseCase => ({ seed, family, nose: { volume: {}, ...nose } });
export const specOf = (c: NoseCase): HeadTurnSpec => caseSpec(c).spec;

/** Tête entière (`h` = hauteur du rendu). */
export function headShot(spec: HeadTurnSpec, s: Shot, h: number): Img {
  const r = renderHead({ yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, roll: s.roll ?? 0 }, spec, { frame: defaultFrame(h), ss: 2, background: '#ffffff', ...(s.lit === false ? {} : { light: LIT }) });
  return { w: r.w, h: r.h, rgba: r.rgba };
}
/** Nez recadré (cellule w × h), tiré d'un rendu de 900 px. */
export function noseShot(spec: HeadTurnSpec, s: Shot, w: number, h: number): Img {
  const view = { yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, roll: s.roll ?? 0 }, r = renderHead(view, spec, { frame: defaultFrame(900), ss: 2, background: '#ffffff', ...(s.lit === false ? {} : { light: s.light ? lightOf(s.light) : LIT }) });
  const rig = withRig(view, spec), c = project(toCam(v3(0, spec.nose.baseY - 0.055, spec.nose.tipZ - 0.07), rig, 'head'), rig), Z = s.zoom ?? 1.8, out = new Uint8ClampedArray(w * h * 4).fill(255);
  const X = r.originX + c.x * r.ppu, Y = r.originY + c.y * r.ppu;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = Math.round(X + (x - w / 2) / Z), sy = Math.round(Y + (y - h / 2) / Z); if (sx < 0 || sy < 0 || sx >= r.w || sy >= r.h) continue;
    out.set(r.rgba.subarray(4 * (sy * r.w + sx), 4 * (sy * r.w + sx) + 4), 4 * (y * w + x));
  }
  return { w, h, rgba: out };
}
/** Assemble des cellules de même taille en planche (lignes × colonnes). */
export function sheet(rows: readonly (readonly Img[])[]): Img {
  const cw = rows[0]![0]!.w, ch = rows[0]![0]!.h;
  if (rows.some((r) => r.some((im) => im.w !== cw || im.h !== ch))) throw new Error(`planche : cellules de tailles différentes (attendu ${cw} × ${ch})`);   // sinon l'image sort brouillée, sans erreur
  const W = cw * Math.max(...rows.map((r) => r.length)), H = ch * rows.length, out = new Uint8ClampedArray(W * H * 4).fill(255);
  rows.forEach((r, i) => r.forEach((im, j) => { for (let y = 0; y < ch; y++) out.set(im.rgba.subarray(4 * y * cw, 4 * (y + 1) * cw), 4 * ((i * ch + y) * W + j * cw)); }));
  return { w: W, h: H, rgba: out };
}

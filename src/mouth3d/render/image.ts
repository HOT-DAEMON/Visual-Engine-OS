import { encodePngRgba } from '../../core/png';
import { assemble, type Assembly } from '../assemble';
import { orient, unorient, v, type Pose3, type V3 } from '../math';
import type { Mouth3DInput } from '../schema';
import { hex } from './color';
import type { Camera } from './raster';
import { shade } from './shade';

export interface ViewOptions {
  readonly width?: number; readonly height?: number; readonly ss?: number;
  readonly yaw?: number; readonly pitch?: number; readonly roll?: number;
  /** Largeur de la face visible (mm) et ordonnée visée (mm sous le stomion). */
  readonly span?: number; readonly focusY?: number; readonly background?: string;
}
export interface Rendered { readonly width: number; readonly height: number; readonly rgba: Uint8ClampedArray; readonly png: Buffer; readonly assembly: Assembly; readonly shaded: ReturnType<typeof shade>; readonly ss: number; readonly camera: Camera }

/** Pivot de rotation : derrière les incisives, la bouche reste au centre du cadre à tous les angles. */
const PIVOT: V3 = v(0, 4, -18);
export function camera(pose: Pose3, pxPerMm: number, cx: number, cy: number, focusY: number): Camera {
  const o = orient(v(0, focusY - PIVOT.y, -PIVOT.z), { yaw: 0, pitch: 0, roll: 0 });
  return {
    project: (p) => { const c = orient(v(p.x - PIVOT.x, p.y - PIVOT.y, p.z - PIVOT.z), pose); return v(cx + c.x * pxPerMm, cy + (c.y - o.y) * pxPerMm, c.z); },
    dir: (n) => orient(n, pose),
  };
}
/** Réduction par boîte d'un tampon RGB sur-échantillonné. */
export function downsample(rgb: Float32Array, w: number, h: number, ss: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) { const k = 3 * ((y * ss + sy) * w * ss + x * ss + sx); r += rgb[k]!; g += rgb[k + 1]!; b += rgb[k + 2]!; }
    const o = 4 * (y * w + x), n = ss * ss;
    out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
  }
  return out;
}

/** Rendu en gros plan d'une bouche sous n'importe quelle orientation. Pur et déterministe. La gravité (salive) reste verticale dans le monde. */
export function renderMouth(input: Mouth3DInput, o: ViewOptions = {}): Rendered {
  const width = o.width ?? 480, height = o.height ?? 360, ss = o.ss ?? 2, pose = { yaw: o.yaw ?? 0, pitch: o.pitch ?? 0, roll: o.roll ?? 0 };
  const assembly = assemble(input, { gravity: unorient(v(0, 1, 0), pose) });
  const k = (width * ss) / (o.span ?? 88), cam = camera(pose, k, (width * ss) / 2, (height * ss) / 2, o.focusY ?? 6);
  const shaded = shade({ meshes: assembly.meshes, wet: assembly.wet, aperture: assembly.aperture, cam, w: width * ss, h: height * ss, pxPerMm: k, background: hex(o.background ?? '#2a2e40'), q: assembly.q });
  const rgba = downsample(shaded.rgb, width, height, ss);
  return { width, height, rgba, png: encodePngRgba(width, height, rgba), assembly, shaded, ss, camera: cam };
}

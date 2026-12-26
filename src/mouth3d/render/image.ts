import { encodePngRgba } from '../../core/png';
import { assemble, type Assembly } from '../assemble';
import { orient, unorient, v, type Pose3, type V3 } from '../math';
import type { SalivaState } from '../anatomy/saliva-motion';
import type { Mouth3DInput } from '../schema';
import { hex } from './color';
import type { Camera } from './raster';
import { shade } from './shade';

export interface ViewOptions {
  readonly width?: number; readonly height?: number; readonly ss?: number;
  readonly yaw?: number; readonly pitch?: number; readonly roll?: number;
  /** Largeur de la face visible (mm) et ordonnée visée (mm sous le stomion). */
  readonly span?: number; readonly focusY?: number; readonly background?: string;
  /** Caméra en perspective : distance au pivot en mm (350 ≈ portrait). Absent : orthographique (défaut, inchangé). */
  readonly distance?: number;
  /** État simulé de la salive pour cette image. */
  readonly saliva?: SalivaState;
}
export interface Rendered { readonly width: number; readonly height: number; readonly rgba: Uint8ClampedArray; readonly png: Buffer; readonly assembly: Assembly; readonly shaded: ReturnType<typeof shade>; readonly ss: number; readonly camera: Camera }

/** Pivot de rotation : derrière les incisives, la bouche reste au centre du cadre à tous les angles. */
const PIVOT: V3 = v(0, 4, -18);
export function camera(pose: Pose3, pxPerMm: number, cx: number, cy: number, focusY: number, distance?: number): Camera {
  const o = orient(v(0, focusY - PIVOT.y, -PIVOT.z), { yaw: 0, pitch: 0, roll: 0 }), o0 = orient(v(-PIVOT.x, -PIVOT.y, -PIVOT.z), pose);
  const D = distance ? Math.max(120, distance) : 0, k = pxPerMm;
  return {
    project: (p) => {
      const c = orient(v(p.x - PIVOT.x, p.y - PIVOT.y, p.z - PIVOT.z), pose);
      if (!D) return v(cx + c.x * k, cy + (c.y - o.y) * k, c.z);
      const w = Math.max(0.1 * D, D - c.z), s = D / w;
      return { x: cx + c.x * s * k, y: cy + (c.y * s - o.y) * k, z: c.z, iw: 1 / w };
    },
    unproject: (x, y, depth) => {
      const s = D ? D / Math.max(0.1 * D, D - depth) : 1;
      return v((x - cx) / (k * s) - o0.x, ((y - cy) / k + o.y) / s - o0.y, depth - o0.z);
    },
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
  const assembly = assemble(input, { gravity: unorient(v(0, 1, 0), pose), ...(o.saliva ? { saliva: o.saliva } : {}) });
  const k = (width * ss) / (o.span ?? 92), cam = camera(pose, k, (width * ss) / 2, (height * ss) / 2, o.focusY ?? 1.5, o.distance);
  const shaded = shade({ meshes: assembly.meshes, wet: assembly.wet, aperture: assembly.aperture, cam, w: width * ss, h: height * ss, pxPerMm: k, ss, lines: assembly.lips, background: hex(o.background ?? '#2a2e40'), q: assembly.q });
  const rgba = downsample(shaded.rgb, width, height, ss);
  return { width, height, rgba, png: encodePngRgba(width, height, rgba), assembly, shaded, ss, camera: cam };
}

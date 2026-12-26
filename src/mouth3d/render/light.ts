import { norm, rad, smooth, v, type V3 } from '../math';
import type { Mouth3D } from '../schema';

export interface Lighting { readonly dir: V3; readonly ambient: number; readonly key: number; readonly rim: number }
/** Azimut, élévation (degrés), ambiance, force de la lumière principale, contre-jour. */
const PRESETS = {
  frontal: [0, 12, 1.05, 0.95, 0], lateral: [-80, 12, 0.85, 1.15, 0.1], top: [0, 74, 0.85, 1.1, 0], under: [0, -52, 0.9, 1, 0],
  backlit: [162, 28, 0.72, 0.4, 0.8], dramatic: [-64, 42, 0.52, 1.3, 0.2],
} as const;

export function lighting(q: Mouth3D): Lighting {
  const [az, el, ambient, key, rim] = q.look.preset === 'custom' ? [q.look.lightAzimuth, q.look.lightElevation, 1, 1, 0] as const : PRESETS[q.look.preset];
  const a = rad(az), e = rad(el);
  return { dir: norm(v(Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e))), ambient, key, rim };
}

/** NIVEAU DE DÉTAIL : largeur de la bouche en pixels de SORTIE → 0 (vignette : on simplifie) … 1 (gros plan : tout est dessiné). */
export const detailFor = (mouthPx: number): number => smooth((mouthPx - 40) / 120);

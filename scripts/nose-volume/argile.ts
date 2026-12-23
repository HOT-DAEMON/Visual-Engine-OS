import { writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { dirToCam, project, toCam, v3 } from '../../src/head-turntable/math';
import { withRig } from '../../src/head-turntable/roll';
import { rasterize } from '../../src/head-turntable/raster';
import { buildParts } from '../../src/head-turntable/parts';
import { PART } from '../../src/head-turntable/mesh';
import { defaultFrame } from '../../src/head-turntable';
import type { HeadTurnSpec } from '../../src/head-turntable/types';
import { sheet, specOf, volumeCase, type Img } from './kit';

/**
 * RENDU « ARGILE » : la géométrie seule (un matériau mat, deux lumières fixes dans le repère de la CAMÉRA), sans style, trait ni ombre portée.
 * Sert à juger la FORME : ce que l'aplat d'une vue stylisée masque se lit ici. Rapide (rastérisation seule).
 * Usage : tsx scripts/nose-volume/argile.ts <familles> <sortie.png> [json des réglages du nez]
 */
export const CLAY_VIEWS = [{ yaw: 0, pitch: 0 }, { yaw: 35, pitch: 0 }, { yaw: 70, pitch: 0 }, { yaw: 0, pitch: 45 }, { yaw: 35, pitch: 30 }] as const;
const KEY = [-0.45, -0.6, 0.66], FILL = [0.7, 0.15, 0.7];

/** `atY` : hauteur (repère tête) au centre de la cellule ; par défaut la pointe. */
export function clayShot(spec: HeadTurnSpec, yaw: number, pitch: number, size = 360, zoom = 1, atY = spec.nose.baseY - 0.05): Img {
  const view = withRig({ yaw, pitch, roll: 0 }, spec), f = defaultFrame(1500), g = rasterize(buildParts(spec), view, f);
  const c = project(toCam(v3(0, atY, spec.nose.tipZ - 0.05), view, 'head'), view), X = f.ox + c.x * f.ppu, Y = f.oy + c.y * f.ppu;
  const out = new Uint8ClampedArray(size * size * 4).fill(255), span = (0.2 * f.ppu) / zoom, step = span / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = Math.round(X + (x - size / 2) * step), sy = Math.round(Y + (y - size / 2) * step);
    if (sx < 0 || sy < 0 || sx >= g.w || sy >= g.h) continue;
    const k = sy * g.w + sx; if (!g.id[k]) continue;
    const n = dirToCam(v3(g.N[3 * k]!, g.N[3 * k + 1]!, g.N[3 * k + 2]!), view), l = Math.hypot(n.x, n.y, n.z) || 1;
    const lit = (d: number[]): number => Math.max(0, (n.x * d[0]! + n.y * d[1]! + n.z * d[2]!) / l / Math.hypot(d[0]!, d[1]!, d[2]!));
    // intérieur des narines (uv[0] > 0) assombri : sans cela une cavité se lit comme un trou vers le fond blanc
    const cav = g.id[k] === PART.nose ? Math.min(1, g.uv[2 * k]! * 3) : 0, v = (46 + 150 * lit(KEY) + 55 * lit(FILL)) * (1 - 0.72 * cav), tint = g.id[k] === PART.nose ? 1 : 0.9, o = 4 * (y * size + x);
    out[o] = v * tint; out[o + 1] = v * 0.95 * tint; out[o + 2] = v * 0.9 * tint;
  }
  return { w: size, h: size, rgba: out };
}

if (process.argv[1]?.endsWith('argile.ts')) {
  const [fams = 'droit', file = 'argile.png', json = '{}'] = process.argv.slice(2), nose = JSON.parse(json) as Record<string, unknown>;
  const s = sheet(fams.split(',').map((family) => { const spec = specOf(volumeCase(family, nose)); return CLAY_VIEWS.map((v) => clayShot(spec, v.yaw, v.pitch)); }));
  writeFileSync(file, encodePngRgba(s.w, s.h, s.rgba)); console.log(file, s.w, s.h);
}

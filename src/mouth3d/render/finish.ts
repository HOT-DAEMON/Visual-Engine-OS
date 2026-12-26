import type { LipFinish } from '../../schema/face-mouth-ext';
import { LIP_PALETTES } from '../../schema/face-mouth-ext2';
import { OPTICS } from '../../render/face/structure/mouth-ext/material';
import { clamp, gauss, noise, smooth } from '../math';
import type { Mouth3D } from '../schema';
import { vis } from '../vis';
import { hex, mix, scale, type RGB } from './color';

export interface LipPaint {
  readonly upper: RGB; readonly lower: RGB; readonly preset: LipFinish;
  readonly gloss: number; readonly wet: number; readonly rough: number; readonly metal: boolean; readonly velvet: boolean;
}

const tone = (c: RGB, lum: number, sat: number): RGB => {
  const y = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2], k = 1 + 0.8 * sat;
  const s: RGB = [clamp(y + (c[0] - y) * k, 0, 255), clamp(y + (c[1] - y) * k, 0, 255), clamp(y + (c[2] - y) * k, 0, 255)];
  return lum > 0 ? mix(s, [255, 255, 255], 0.4 * lum) : lum < 0 ? mix(s, [0, 0, 0], -0.45 * lum) : s;
};

/** Couleurs et optique des lèvres. Fini `natural` : la brillance reste pilotée par `look.gloss` ; les sept autres imposent la leur (table 2D). */
export function lipPaint(q: Mouth3D, skin: RGB): LipPaint {
  const F = q.finish, o = OPTICS[F.preset], dry = F.surface.dryness;
  const base = F.palette ? LIP_PALETTES[F.palette] : q.lips.color;
  const pv = vis(q, 'pigment'), kp = Math.min(1, pv.light);
  const paint = (c: string): RGB => mix(mix(skin, hex('#b8434f'), 0.25), tone(hex(c), F.luminosity, F.saturation), kp);
  const gloss = (F.preset === 'natural' ? q.look.gloss : o.gloss) * vis(q, 'gloss').light * (1 - 0.7 * dry);
  return {
    upper: paint(F.upperColor ?? base), lower: paint(F.lowerColor ?? base), preset: F.preset, gloss: clamp(gloss, 0, 1.2),
    wet: (F.preset === 'natural' ? 0 : o.wet) * (1 - 0.85 * dry), rough: clamp(o.rough + 0.4 * dry, 0, 1), metal: !!o.metal, velvet: !!o.velvet,
  };
}

/** Dégradé et liner, à la coordonnée (u le long de la lèvre, v de la peau vers la fente). */
export function pigment(q: Mouth3D, c: RGB, u: number, v: number): RGB {
  const G = q.finish.gradient, L = q.finish.liner;
  let out = c;
  if (G.to && G.amount > 0) {
    const d = Math.hypot((u - 0.5) * 2, (v - 0.55) * 1.4), k = G.center >= 0 ? smooth((d - 0.55 * G.center) / 0.8) : 1 - smooth((d + 0.55 * G.center) / 0.8);
    // center > 0 : le centre garde la couleur de base, la périphérie prend la couleur d'arrivée (et inversement).
    out = mix(out, hex(G.to), clamp(k * G.amount * 1.3, 0, 1));
  }
  if (L.color) out = mix(out, hex(L.color), clamp(L.opacity * 1.3 * gauss(v, 0.09, 0.035 + 0.07 * L.width) * vis(q, 'border').ink, 0, 1));
  return out;
}

/** Sécheresse (squames claires, gerçures sombres), grain et microrelief : la SURFACE, qui ne change jamais la couleur de base. */
export function lipSurface(q: Mouth3D, c: RGB, u: number, v: number): { c: RGB; bump: number; matte: number } {
  const S = q.finish.surface;
  if (S.dryness + S.grain + S.micro === 0) return { c, bump: 0, matte: 1 };
  const centre = 1 - smooth(Math.abs(u - 0.5) / 0.42), zone = S.dryZone >= 0 ? 1 - S.dryZone * (1 - centre) : 1 + S.dryZone * centre;
  const dry = S.dryness * clamp(zone, 0, 1), n = noise(u * 62, v * 7, S.seed), m = noise(u * 17, v * 5, S.seed + 1);
  const flake = dry * smooth((n - 0.7) / 0.14) * smooth((m - 0.46) / 0.22);
  const crack = dry * smooth((0.11 - Math.abs(Math.sin(u * 74 + 7 * noise(u * 9, v * 4, S.seed + 2)))) / 0.08) * smooth((noise(u * 31, v * 6, S.seed + 3) - 0.42) / 0.2) * gauss(v, 0.58, 0.3);
  // Squames TRANSLUCIDES : la teinte de la lèvre éclaircie (un blanc opaque lisait comme des taches de peinture).
  let out = mix(c, mix(c, [240, 214, 204], 0.65), 0.6 * flake);
  out = mix(out, scale(out, 0.92), 0.6 * dry);
  out = scale(out, 1 - 0.62 * crack);
  out = mix(out, scale(out, 0.9 + 0.2 * noise(u * 190, v * 46, S.seed + 4)), S.grain);
  out = scale(out, 1 - 0.07 * S.micro * smooth((Math.sin(v * 70 + 4 * m) - 0.35) / 0.4));
  return { c: out, bump: 0.45 * flake + 0.2 * S.grain + 0.18 * S.micro, matte: 1 - 0.8 * flake };
}

import { clamp, gauss, lerp, noise, smooth, type V3 } from '../math';
import { MAT, type Mesh } from '../mesh';
import type { Mouth3D } from '../schema';
import { salivaPlan } from '../anatomy/saliva';
import { vis } from '../vis';
import { hex, luma, mix, scale, type RGB } from './color';
import { lipPaint, lipSurface, pigment, type LipPaint } from './finish';
import { oralSurface } from './materials-oral';

/** Surface d'un pixel : couleur propre, brillance (exposant, force, teinte), enveloppement de la diffuse, micro-relief de normale. */
export interface Surface { c: RGB; gloss: number; spec: number; wrap: number; bx: number; by: number; rim: number; glow: number; tint: RGB | null }

export function palette(q: Mouth3D): { skin: RGB; natural: RGB; lip: LipPaint; gum: RGB; tongue: RGB; enamel: RGB; film: number; local: Mouth3D['saliva']['local'] } {
  const skin = hex(q.look.skin);
  return { skin, natural: hex(q.lips.color), lip: lipPaint(q, skin), gum: hex(q.gums.color), tongue: hex(q.tongue.color), enamel: hex(q.teeth.color), film: salivaPlan(q.saliva).film * vis(q, 'saliva').geo, local: q.saliva.local };
}
export type Pal = ReturnType<typeof palette>;
export type Bump = (scaleMm: number, amp: number, seed: number) => void;

/** `detail` ∈ [0, 1] : niveau de détail selon la taille de la bouche à l'écran (1 = gros plan ; 0 = vignette, on simplifie comme un illustrateur). */
export function surfaceOf(q: Mouth3D, pal: Pal, m: Mesh, u: number, v: number, p: V3, detail = 1): Surface {
  const s: Surface = { c: [0, 0, 0], gloss: 12, spec: 0.04, wrap: 0.35, bx: 0, by: 0, rim: 0, glow: 0, tint: null };
  const bump: Bump = (scaleMm, amp, seed) => { s.bx += (noise(p.x / scaleMm, p.y / scaleMm, seed) - 0.5) * amp * detail; s.by += (noise(p.x / scaleMm, p.y / scaleMm, seed + 1) - 0.5) * amp * detail; };
  // CONTINUITÉ du film : sous 1, l'humidité se déchire en plaques (échelle de quelques mm, stables sur le tissu).
  const hole = 1 - q.saliva.continuity, patch = hole <= 0.001 ? 1 : smooth((noise(p.x / 3.2 + p.z / 9, p.y / 2.4, q.saliva.seed % 997) * 0.75 + noise(p.x / 1.1, p.y / 1.1, 91) * 0.25 - 0.75 * hole + 0.12) / 0.16);
  const wetPal = patch === 1 ? pal : { ...pal, film: pal.film * patch };
  const out = surface(q, wetPal, s, m, u, v, p, bump, detail);
  // ÉPAISSEUR : une nappe épaisse élargit et renforce le reflet, une pellicule fine le resserre.
  if (out.spec > 0 && m.mat !== MAT.skin) { const t = q.saliva.thickness - 0.5; out.spec *= 1 + 1.3 * t * patch; out.gloss *= 1 - 0.9 * t; }
  return out;
}

function surface(q: Mouth3D, pal: Pal, s: Surface, m: Mesh, u: number, v: number, p: V3, bump: Bump, detail: number): Surface {
  if (m.mat === MAT.skin) return skin(q, pal, s, v, p, bump);
  if (m.mat === MAT.vermilion) return vermilion(q, pal, s, m.tag !== 2, u, v, bump, detail);
  if (m.mat === MAT.mucosa) {
    s.c = mix(m.tag === 2 ? pal.lip.lower : pal.lip.upper, [138, 40, 52], 0.55); s.gloss = 60; s.spec = 0.5 * pal.film * pal.local.lips; s.wrap = 0.4; bump(0.8, 0.12, 41);
    return s;
  }
  return oralSurface(q, pal, s, m, u, v, p, bump, detail);
}

function skin(q: Mouth3D, pal: Pal, s: Surface, v: number, p: V3, bump: Bump): Surface {
  const cel = q.look.style === 'cel', grain = (noise(p.x * 1.6, p.y * 1.6, 3) - 0.5) * 0.03 + (noise(p.x / 5, p.y / 5, 9) - 0.5) * 0.045;
  s.c = scale(pal.skin, cel ? 1 : 1 + grain);
  // Rougeur péri-labiale puis liseré clair de la jonction (arc de Cupidon).
  const red = q.lips.vermilion.height - 0.5, B = vis(q, 'border');
  // La rougeur est VASCULAIRE : elle suit la lèvre naturelle, jamais le maquillage (un rouge bleu ne teinte pas la peau autour).
  s.c = mix(s.c, pal.natural, (0.2 + 0.7 * Math.max(0, red)) * (1 - smooth(v / (0.16 + 0.1 * Math.max(0, red)))));
  const roll = gauss(v, 0.022, 0.016) * (p.y < 0 ? 1 : 0.45); // Le liseré est une peau qui accroche la lumière : sa force suit la carnation (crème fixe = halo blafard sur peau foncée).
  s.c = mix(s.c, mix(pal.skin, [255, 235, 220], clamp(luma(pal.skin) / 190, 0.3, 1)), 0.48 * q.lips.vermilion.border * B.light * roll);
  s.wrap = 0.5; s.spec = 0.07; s.gloss = 14; if (!cel) bump(0.7, 0.08, 21);
  return s;
}

function vermilion(q: Mouth3D, pal: Pal, s: Surface, upper: boolean, u: number, v: number, bump: Bump, detail: number): Surface {
  const P = pal.lip, lip = upper ? P.upper : P.lower, Vf = vis(q, 'furrows');
  // Hauteur visible du vermillon : en dessous de 0,5 la bande rouge commence plus loin du bord peau.
  const start = Math.max(0, 0.5 - q.lips.vermilion.height) * 0.75;
  let c = mix(pal.skin, lip, smooth((v - start) / 0.16) * 0.9 + 0.1);
  c = mix(c, scale(lip, 0.78), smooth((v - 0.66) / 0.34));
  c = pigment(q, c, u, v);
  const wave = 5 * noise(u * 40, v * 3, 4), furrow = Math.sin(u * 210 + wave);
  const depth = q.lips.furrows * Math.min(1.6, Vf.geo) * detail * gauss(v, 0.55, 0.3) * (0.4 + 0.6 * noise(u * 28, v * 2, 8));
  c = scale(c, 1 - 0.13 * depth * Vf.ink * clamp(furrow - 0.25, 0, 1));
  s.bx = -Math.cos(u * 210 + wave) * depth * 0.2 * Vf.light; bump(0.55, 0.12, 33);
  const w = pal.film * pal.local.lips + P.wet * 0.5;
  // Codes relevés sur les planches de `references/` : supérieure plus sombre, inférieure claire au centre, côtés assombris ; reflets FRANCS, brisés par les sillons.
  c = scale(c, (upper ? 0.88 : 1) * (1 - 0.14 * smooth((Math.abs(u - 0.5) - 0.2) / 0.3)));
  if (!upper) c = mix(c, mix(lip, [255, 196, 184], clamp(luma(pal.skin) / 180, 0.35, 1)), 0.2 * gauss(u, 0.5, 0.19) * gauss(v, 0.45, 0.24) * (P.velvet ? 0.3 : 1));
  const shine = P.gloss * clamp(0.45 + w, 0, 1) * (pal.film === 0 ? 0.12 : 1) * (1 - 0.6 * P.rough * (P.preset === 'natural' ? 0 : 1));
  const win = upper ? 0.7 * (gauss(u, 0.385, 0.035) + gauss(u, 0.615, 0.035)) * gauss(v, 0.36, 0.05) : Math.max(gauss(u, 0.4, 0.07) * gauss(v - 0.8 * (u - 0.4), 0.47, 0.072), 0.9 * gauss(u, 0.595, 0.032) * gauss(v, 0.49, 0.06));
  const broken = 1 - 0.55 * detail * smooth((furrow - 0.2) / 0.7) * clamp(q.lips.furrows * 1.6, 0, 1);
  const sparkle = upper ? 0 : detail * smooth((noise(u * 130, v * 26, 19) - 0.72) / 0.1) * gauss(u, 0.5, 0.17) * gauss(v, 0.5, 0.17) * (1 + 1.5 * P.wet);
  const glint: RGB = P.metal ? mix(lip, [255, 255, 255], 0.55) : [255, 240, 238];
  c = mix(c, glint, clamp((smooth((win - 0.28) / 0.42) * 1.35 * broken + sparkle * 1.1) * shine, 0, 0.92));
  // Métal : grandes bandes de valeurs contrastées, reflet teinté par le pigment.
  if (P.metal) {
    const band = Math.sin(v * 5.6 + 1.1 * noise(u * 5, v * 2, 5) + 0.7);
    c = band > 0 ? mix(c, mix(lip, [255, 255, 255], 0.5), 0.45 * band * band) : scale(c, 1 + 0.26 * band);
    s.tint = mix(lip, [255, 255, 255], 0.45);
    // La signature du métal : une LAME de lumière nette, teintée par le pigment, soulignée d'un bord sombre.
    const at = upper ? 0.4 : 0.44, along = 1 - smooth((Math.abs(u - 0.5) - 0.24) / 0.2);
    c = mix(c, mix(lip, [255, 244, 236], 0.72), 0.9 * along * gauss(v, at, 0.055)); c = scale(c, 1 - 0.38 * along * gauss(v, at + 0.15, 0.06));
  }
  const surf = lipSurface(q, c, u, v);
  bump(0.45, surf.bump, 37);
  s.c = surf.c;
  s.gloss = P.preset === 'natural' ? 14 + 34 * q.look.gloss + 40 * w : lerp(95, 9, P.rough);
  s.spec = (0.08 + 0.34 * P.gloss + 0.4 * w * P.gloss) * (pal.film === 0 ? 0.35 : 1) * surf.matte;
  s.wrap = P.velvet ? 0.85 : 0.42; s.rim = P.velvet ? 0.62 : 0.12; s.glow = 0.05;
  if (P.velvet) s.spec *= 0.35;
  return s;
}

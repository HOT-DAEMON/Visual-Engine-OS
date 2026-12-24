import { clamp, gauss, noise, smooth, type V3 } from '../math';
import { MAT, type Mesh } from '../mesh';
import type { Mouth3D } from '../schema';
import { salivaPlan } from '../anatomy/saliva';
import { hex, mix, scale, type RGB } from './color';

/** Surface d'un pixel : couleur propre, brillance (exposant, force), enveloppement de la diffuse, micro-relief de normale. */
export interface Surface { c: RGB; gloss: number; spec: number; wrap: number; bx: number; by: number; rim: number; glow: number }

export function palette(q: Mouth3D): { skin: RGB; lip: RGB; gum: RGB; tongue: RGB; enamel: RGB; film: number; local: Mouth3D['saliva']['local'] } {
  return { skin: hex(q.look.skin), lip: hex(q.lips.color), gum: hex(q.gums.color), tongue: hex(q.tongue.color), enamel: hex(q.teeth.color), film: salivaPlan(q.saliva).film, local: q.saliva.local };
}
type Pal = ReturnType<typeof palette>;

export function surfaceOf(q: Mouth3D, pal: Pal, m: Mesh, u: number, v: number, p: V3): Surface {
  const s: Surface = { c: [0, 0, 0], gloss: 12, spec: 0.04, wrap: 0.35, bx: 0, by: 0, rim: 0, glow: 0 };
  const wet = (k: number): number => pal.film * k;
  const bump = (scaleMm: number, amp: number, seed: number): void => { s.bx += (noise(p.x / scaleMm, p.y / scaleMm, seed) - 0.5) * amp; s.by += (noise(p.x / scaleMm, p.y / scaleMm, seed + 1) - 0.5) * amp; };
  switch (m.mat) {
    case MAT.skin: {
      const grain = (noise(p.x * 1.6, p.y * 1.6, 3) - 0.5) * 0.03 + (noise(p.x / 5, p.y / 5, 9) - 0.5) * 0.045;
      s.c = scale(pal.skin, q.look.style === 'cel' ? 1 : 1 + grain);
      // Rougeur péri-labiale puis liseré clair de la jonction (arc de Cupidon).
      s.c = mix(s.c, pal.lip, 0.2 * (1 - smooth(v / 0.16)));
      const roll = gauss(v, 0.022, 0.016) * (p.y < 0 ? 1 : 0.45); s.c = mix(s.c, [255, 235, 220], 0.24 * roll);
      s.wrap = 0.5; s.spec = 0.07; s.gloss = 14; if (q.look.style !== 'cel') bump(0.7, 0.08, 21);
      break;
    }
    case MAT.vermilion: {
      let c = mix(pal.skin, pal.lip, smooth(v / 0.16) * 0.9 + 0.1);
      c = mix(c, scale(pal.lip, 0.78), smooth((v - 0.66) / 0.34));
      const furrow = Math.sin(u * 210 + 5 * noise(u * 40, v * 3, 4)), depth = q.lips.furrows * gauss(v, 0.55, 0.3) * (0.4 + 0.6 * noise(u * 28, v * 2, 8));
      c = scale(c, 1 - 0.13 * depth * clamp(furrow - 0.25, 0, 1));
      s.bx = -Math.cos(u * 210 + 5 * noise(u * 40, v * 3, 4)) * depth * 0.2; bump(0.55, 0.12, 33);
      const w = wet(pal.local.lips);
      // Deux codes relevés sur les planches de lèvres de `references/` : (1) lèvre supérieure plus sombre, inférieure claire en son centre, côtés assombris ;
      // (2) reflets FRANCS (bord net) sur la crête inférieure, semis de points de brillance, deux touches discrètes sur les lobes supérieurs.
      const lower = m.tag === 2;
      c = scale(c, (lower ? 1 : 0.88) * (1 - 0.14 * smooth((Math.abs(u - 0.5) - 0.2) / 0.3)));
      if (lower) c = mix(c, [255, 196, 184], 0.2 * gauss(u, 0.5, 0.19) * gauss(v, 0.45, 0.24));
      const shine = q.look.gloss * clamp(0.45 + w, 0, 1) * (pal.film === 0 ? 0.12 : 1);
      const window = lower ? Math.max(gauss(u, 0.4, 0.065) * gauss(v - 0.8 * (u - 0.4), 0.47, 0.075), 0.9 * gauss(u, 0.595, 0.032) * gauss(v, 0.49, 0.06)) : 0.7 * (gauss(u, 0.385, 0.035) + gauss(u, 0.615, 0.035)) * gauss(v, 0.36, 0.05);
      const sparkle = lower ? smooth((noise(u * 130, v * 26, 19) - 0.72) / 0.1) * gauss(u, 0.5, 0.17) * gauss(v, 0.5, 0.17) : 0;
      c = mix(c, [255, 240, 238], clamp((smooth((window - 0.3) / 0.35) * 1.5 + sparkle * 1.1) * shine, 0, 0.92));
      s.c = c; s.gloss = 14 + 34 * q.look.gloss + 40 * w; s.spec = (0.08 + 0.34 * q.look.gloss + 0.4 * w * q.look.gloss) * (pal.film === 0 ? 0.35 : 1); s.wrap = 0.42; s.rim = 0.12; s.glow = 0.05;
      break;
    }
    case MAT.mucosa: {
      s.c = mix(pal.lip, [138, 40, 52], 0.55); s.gloss = 60; s.spec = 0.5 * wet(pal.local.lips); s.wrap = 0.4; bump(0.8, 0.12, 41);
      break;
    }
    case MAT.enamel: {
      const t = q.teeth, canine = m.tag % 10 === 3 ? 0.07 : 0;
      let c = m.tint ? hex(m.tint) : pal.enamel;
      c = mix(c, [214, 178, 104], clamp(t.yellowing * (1.2 - v) + canine + 0.22 * smooth((0.45 - v) / 0.45), 0, 1));
      // Bord incisif translucide (bleuté, laisse deviner l'ombre de la cavité) et halo blanc au ras du bord.
      const incisal = m.tag % 10 <= 3 ? smooth((v - 0.8) / 0.2) : 0, tr = q.teeth.each[String(m.tag)]?.translucency ?? 0.35;
      c = mix(c, [168, 180, 194], incisal * tr * 0.75); c = mix(c, [255, 252, 244], gauss(v, 0.975, 0.022) * 0.45);
      c = scale(c, 1 + 0.05 * Math.sin(u * 3 * Math.PI) * (1 - smooth(v)) + 0.025 * (noise(u * 22, v * 3, m.tag) - 0.5));
      s.c = c; s.gloss = 75; s.spec = 0.18 + 0.4 * wet(pal.local.teeth); s.wrap = 0.42; s.glow = 0.22;
      break;
    }
    case MAT.gum: {
      let c = mix(pal.gum, [178, 56, 64], q.gums.inflammation * 0.6);
      const stip = noise(p.x * 2.1, (p.y + p.z) * 2.1, 6) - 0.5, att = smooth((v - 0.62) / 0.15);
      c = scale(c, 1 + 0.13 * q.gums.stipple * att * stip);
      c = mix(c, scale(pal.gum, 0.7), smooth((v - 0.82) / 0.18));
      c = mix(c, [236, 160, 160], 0.25 * gauss(v, 0.52, 0.07));
      s.c = c; s.gloss = 45; s.spec = 0.34 * wet(pal.local.gums) * (1 - 0.5 * att * q.gums.stipple); s.wrap = 0.45; bump(0.6, 0.25 * att * q.gums.stipple, 51);
      break;
    }
    case MAT.tongue: {
      const pap = noise(p.x * 1.5, p.z * 1.5, 12), fine = noise(p.x * 3.1, p.z * 3.1, 13);
      let c = scale(pal.tongue, 1 + q.tongue.papillae * (0.22 * smooth((pap - 0.62) / 0.3) - 0.1 * smooth((0.4 - fine) / 0.3)));
      c = scale(c, 1 - 0.22 * q.tongue.groove * gauss(u, 0.5, 0.04) * (1 - smooth((v - 0.8) / 0.2)));
      c = mix(c, [232, 190, 190], 0.18 * gauss(u, 0.5, 0.22) * (1 - v));
      s.c = c; s.gloss = 26; s.spec = 0.36 * wet(pal.local.tongue); s.wrap = 0.45; bump(0.6, 0.35 * q.tongue.papillae, 61);
      break;
    }
    case MAT.palate: {
      const ruga = Math.sin(v * 34 + Math.abs(u - 0.5) * 16) * gauss(v, 0.22, 0.18);
      s.c = scale(mix([176, 86, 96], [228, 170, 160], 0.35 * gauss(u, 0.5, 0.03)), 1 + 0.1 * ruga); s.gloss = 30; s.spec = 0.2 * wet(pal.local.cavity); s.wrap = 0.5;
      break;
    }
    default: {
      // Muqueuse des joues et de l'oropharynx : piliers du voile (deux arcs clairs au fond) qui donnent l'échelle de la profondeur.
      const pillar = gauss(Math.hypot(p.x / 17, (p.y - 6) / 19), 0.92, 0.14) * smooth((-p.z - 40) / 14) * smooth((Math.abs(p.x) - 4) / 9) * smooth((14 - p.y) / 16);
      s.c = mix(mix([122, 40, 50], [156, 60, 70], noise(p.x / 4, p.y / 4, 71)), [214, 108, 112], pillar); s.glow = 0.04 * pillar; s.gloss = 22; s.spec = 0.12 * wet(pal.local.cavity); s.wrap = 0.6;
    }
  }
  return s;
}

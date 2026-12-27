import { clamp, gauss, noise, smooth, type V3 } from '../math';
import { MAT, type Mesh } from '../mesh';
import type { Mouth3D } from '../schema';
import { vis } from '../vis';
import { hex, mix, scale } from './color';
import type { Bump, Pal, Surface } from './materials';

/** Matières intérieures : émail, gencive, langue, palais, muqueuse des joues. */
export function oralSurface(q: Mouth3D, pal: Pal, s: Surface, m: Mesh, u: number, v: number, p: V3, bump: Bump, detail: number): Surface {
  const wet = (k: number): number => pal.film * k;
  switch (m.mat) {
    case MAT.enamel: {
      const t = q.teeth, canine = m.tag % 10 === 3 ? 0.07 : 0;
      let c = m.tint ? hex(m.tint) : pal.enamel;
      c = mix(c, [214, 178, 104], clamp(t.yellowing * (1.2 - v) + canine + 0.22 * smooth((0.45 - v) / 0.45), 0, 1));
      // Bord incisif translucide : étroit et discret (étalé, il lisait comme des dents GRISES) ; halo blanc au ras du bord.
      const own = t.each[String(m.tag)], incisal = m.tag % 10 <= 3 ? smooth((v - 0.86) / 0.14) * (1 - smooth((v - 0.965) / 0.03)) : 0, tr = own?.translucency ?? 0.35;
      c = mix(c, [176, 188, 204], incisal * tr * 0.6 * detail); c = mix(c, [255, 252, 244], gauss(v, 0.985, 0.02) * 0.55);
      c = mix(c, [255, 222, 170], q.look.enamelLight * smooth((v - 0.45) / 0.5));
      // Modelé de couronne : arête médiane claire, faces proximales plus chaudes (donne le volume sans grisaille).
      c = scale(c, 1 + 0.07 * gauss(u, 0.5, 0.17) * detail + 0.025 * (noise(u * 22, v * 3, m.tag) - 0.5) * detail);
      c = mix(c, [226, 190, 160], 0.22 * smooth((Math.abs(u - 0.5) - 0.3) / 0.2));
      // Anatomie de surface : deux sillons de développement (incisives, canines) et périkymaties au tiers cervical.
      const relief = (own?.relief ?? 0.3) * (1 - (own?.wear ?? t.wear)) * detail, front = m.tag % 10 <= 3 ? 1 : 0.3, lobe = gauss(u, 0.34, 0.045) - gauss(u, 0.66, 0.045);
      s.bx += 0.34 * relief * front * lobe * smooth((v - 0.25) / 0.4); s.by += 0.16 * relief * Math.sin(v * 62) * gauss(v, 0.32, 0.2);
      c = scale(c, 1 - 0.07 * relief * front * (gauss(u, 0.34, 0.035) + gauss(u, 0.66, 0.035)) * smooth((v - 0.3) / 0.4));
      if (own?.form === 'hypoplastic') c = mix(c, [190, 150, 100], 0.7 * smooth((noise(u * 7, v * 17, m.tag) * 0.6 + noise(u * 3, v * 6, m.tag + 1) * 0.4 - 0.5) / 0.22) * gauss(v, 0.55, 0.28));
      // Tartre au collet et dans les embrasures.
      const stain = own?.stain ?? t.stain;
      if (stain > 0) c = mix(c, [148, 108, 58], clamp(stain * (smooth((0.52 - v) / 0.45) + 0.8 * smooth((Math.abs(u - 0.5) - 0.27) / 0.2)) * (0.45 + noise(u * 9, v * 11, m.tag + 3)), 0, 0.85));
      // Fêlure : trait brisé qui part du bord libre.
      if (own?.crack) {
        const at = 0.5 + 0.17 * (own.chipSide ?? 1) + 0.22 * (v - 0.6) + 0.09 * (noise(v * 13, m.tag, 5) - 0.5), line = gauss(u, at, 0.013) * smooth((v - 1 + own.crack) / 0.12);
        c = mix(c, [120, 96, 74], 0.85 * line); c = mix(c, [255, 255, 250], 0.5 * gauss(u, at + 0.022, 0.009) * smooth((v - 1 + own.crack) / 0.12));
      }
      if (detail < 1) c = mix(c, [255, 252, 244], 0.35 * (1 - detail));
      s.c = c; s.gloss = 75; s.spec = (0.2 + 0.4 * wet(pal.local.teeth)) * (0.4 + 0.6 * detail); s.wrap = 0.55; s.glow = 0.26 + 0.5 * q.look.enamelLight * v;
      break;
    }
    case MAT.gum: {
      let c = mix(pal.gum, [178, 56, 64], q.gums.inflammation * 0.6);
      const stip = noise(p.x * 2.1, (p.y + p.z) * 2.1, 6) - 0.5, att = smooth((v - 0.62) / 0.15) * detail;
      c = scale(c, 1 + 0.13 * q.gums.stipple * att * stip);
      // Biotype : fin = plus rouge, les racines se devinent en bleuté ; épais = rose pâle et opaque.
      const thick = q.gums.thickness - 0.5;
      c = thick > 0 ? mix(c, [232, 164, 160], 0.7 * thick) : mix(c, [164, 70, 96], -0.9 * thick * (0.5 + 0.5 * att));
      // Mélanine physiologique : nappes brunes de la gencive attachée et des papilles, surtout entre les canines ; le bord libre reste rose.
      if (q.gums.melanin > 0) {
        const patch = smooth((noise(p.x / 3.4, p.y / 2.2, 53) * 0.7 + noise(p.x, p.y, 54) * 0.3 - 0.58 + 0.4 * q.gums.melanin) / 0.22);
        c = mix(c, [112, 66, 58], 0.8 * patch * smooth((v - 0.46) / 0.16) * (1 - 0.4 * smooth((Math.abs(p.x) - 14) / 14)));
      }
      c = mix(c, scale(pal.gum, 0.7), smooth((v - 0.82) / 0.18));
      c = mix(c, [236, 160, 160], 0.25 * gauss(v, 0.52, 0.07) * detail);
      s.c = c; s.gloss = 45; s.spec = 0.34 * wet(pal.local.gums) * (1 - 0.5 * att * q.gums.stipple) * vis(q, 'gums').light; s.wrap = 0.6; s.glow = 0.12; bump(0.6, 0.25 * att * q.gums.stipple, 51);
      break;
    }
    case MAT.tongue: {
      const T = q.tongue, V = vis(q, 'tongue'), x = u * 2 - 1;
      // Dégradé profond → pointe : racine pourpre, pointe et bords plus roses et lisses.
      let c = mix(scale(mix(pal.tongue, [128, 44, 76], 0.5), 0.8), mix(pal.tongue, [232, 132, 140], 0.35), smooth((v - 0.2) / 0.65));
      // Enduit des papilles filiformes (centre arrière) et points rouges des fongiformes (pointe, bords).
      const coat = gauss(x, 0, 0.42) * gauss(v, 0.45, 0.2) * smooth((noise(p.x * 2.4, p.z * 2.4, 14) - 0.35) / 0.35);
      c = mix(c, [236, 208, 204], 0.34 * coat * T.papillae * detail);
      const fung = smooth((noise(p.x * 0.95, p.z * 0.95, 12) - 0.7) / 0.1) * smooth((v - 0.45) / 0.3) * (0.45 + 0.55 * Math.abs(x));
      c = mix(c, [214, 62, 82], 0.75 * fung * T.papillae * detail);
      // Sillon médian : fond sombre, berges éclairées.
      const along = smooth((v - 0.12) / 0.2) * (1 - smooth((v - 0.84) / 0.14)) * T.groove * V.geo;
      c = scale(c, 1 - 0.42 * along * gauss(x, 0, 0.055));
      c = mix(c, [246, 176, 174], 0.3 * along * gauss(Math.abs(x), 0.19, 0.09) * V.light);
      s.c = scale(c, 0.98); s.gloss = 19; s.spec = 0.62 * wet(pal.local.tongue) * V.light; s.wrap = 0.4; s.rim = 0.22 * V.light;
      bump(0.55, 0.55 * T.papillae, 61); bump(1.7, 0.18, 63);
      break;
    }
    case MAT.palate: {
      if (m.name === 'palate') {
        const ruga = Math.sin(v * 34 + Math.abs(u - 0.5) * 16) * gauss(v, 0.22, 0.18) * 2 * q.palate.rugae;
        s.c = scale(mix([176, 86, 96], [228, 170, 160], 0.35 * gauss(u, 0.5, 0.03)), 1 + 0.1 * ruga); s.gloss = 30; s.spec = 0.2 * wet(pal.local.cavity); s.wrap = 0.5;
        break;
      }
      // Isthme du gosier : légèrement « auto-éclairé », comme le peint un illustrateur — sans quoi l'ombre portée l'efface.
      const vessel = smooth((noise(p.x / 2.6, p.y / 1.4, 73) - 0.55) / 0.3);
      const base: [number, number, number] = m.name === 'pharynx' ? [136, 50, 62] : m.name.startsWith('tonsil') ? [190, 92, 100] : m.name === 'fauces-back' ? [150, 62, 74] : [180, 84, 92];
      s.c = mix(base, [138, 46, 62], 0.3 * vessel);
      if (m.name.startsWith('fauces')) s.c = mix(s.c, [226, 150, 140], 0.55 * gauss(v, 0.09, 0.07));   // bord libre de l'arc
      if (m.name.startsWith('tonsil')) s.c = scale(s.c, 1 - 0.14 * smooth((noise(p.x * 0.8, p.y * 0.8, 77) - 0.62) / 0.22));   // cryptes
      if (m.name === 'fauces-front') s.c = mix(s.c, [222, 144, 136], 0.35 * gauss(u, 0.5, 0.02) * smooth((v - 0.1) / 0.3));   // raphé du voile
      s.gloss = 34; s.spec = 0.3 * wet(pal.local.cavity); s.wrap = 0.75; s.glow = m.name === 'pharynx' ? 0.12 : 0.2;
      break;
    }
    default: {
      // Muqueuse des joues : marbrée, sombre (les piliers du voile sont désormais de la géométrie, `anatomy/pharynx.ts`).
      s.c = mix([112, 36, 46], [150, 56, 66], noise(p.x / 4, p.y / 4, 71)); s.gloss = 22; s.spec = 0.12 * wet(pal.local.cavity); s.wrap = 0.6;
      // Plancher buccal : muqueuse rosée, veines sublinguales en filigrane — un trou noir sous la langue la faisait flotter.
      if (m.name === 'floor') { s.c = mix([152, 62, 74], [118, 58, 92], 0.5 * smooth((noise(p.x / 2, p.z / 6, 75) - 0.6) / 0.25)); s.glow = 0.14; s.spec = 0.35 * wet(pal.local.cavity); }
    }
  }
  return s;
}

import { hex, mix, type RGB } from '../color';
import type { Pal } from '../face-tex';
import type { HeadTurnSpec, V3, View } from '../types';
import { noseVolume } from './mesh';
import { noseHighlights, shadowMatter, type LitNose } from './matter';

/** DESSIN du nez volumétrique : intérieur des narines, occlusion de contact, traits. Rebond, translucidité et reflets : `matter.ts`. */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * SILLON ALAIRE : intersection de la peau avec l'ellipsoïde de l'aile légèrement agrandi, sur son arc supérieur. C'est une courbe 3D : elle suit toutes les rotations.
 * `groove.depth` règle sa largeur et sa force, `groove.length` l'arc couvert (de l'extérieur de l'aile vers la pointe), la traîne est effilée. Retourne 0 … 1.
 */
export function alarGroove(spec: HeadTurnSpec, p: V3): number {
  const D = spec.nose.regions!.volume!, A = noseVolume(spec).field.anchors;
  if (D.groove <= 0) return 0;
  let out = 0;
  for (const g of A.wings) {
    const dx = (p.x - g.c.x) / (g.ex * 1.14), dy = (p.y - g.c.y) / (g.ey * 1.14), dz = (p.z - g.c.z) / (g.ez * 1.14), q = Math.hypot(dx, dy, dz);
    const w = (0.0017 + 0.0019 * D.groove) / Math.min(g.ex, g.ey), line = 1 - smooth(0.55 * w, w, Math.abs(q - 1));
    if (line <= 0) continue;
    // angle dans le plan de face : 0 = bord externe, 90° = sommet de l'aile, 180° = côté pointe
    const th = Math.atan2(-dy, dx * g.side), end = -0.15 + 2.5 * (0.35 + 0.65 * D.grooveLength), fade = smooth(-0.55, -0.1, th) * (1 - smooth(end - 0.55, end, th));
    const off = Math.abs(p.x - A.tip.x), medial = smooth(A.tipHalf * 0.85, A.tipHalf * 1.2, off) * smooth(0.3 * Math.abs(g.c.x), 0.6 * Math.abs(g.c.x), off);   // jamais sur le lobule ni en travers du flanc
    out = Math.max(out, line * fade * medial);
  }
  return out;
}

/**
 * TRAITS DE LA POINTE (loi des petites morphologies) : une petite pointe se lit par son CONTOUR (trait sous le lobule : V si pointue, U si ronde, plat si carrée ; sillon médian si fendue) ;
 * une grande pointe se lit par son RELIEF, le trait s'y efface. Retourne la force 0 … 1.
 */
export function tipStroke(spec: HeadTurnSpec, p: V3): number {
  const D = spec.nose.regions!.volume!, A = noseVolume(spec).field.anchors, rx = A.tipHalf, dx = p.x - A.tip.x, dy = p.y - A.tip.y;
  if (p.z < A.tip.z - 1.1 * rx) return 0;
  const small = 0.35 + 0.65 * Math.min(1, (D.smallTip - 1) / 0.45), e = A.tipExp, k = (Math.abs(dx / (rx * 0.95)) ** e + Math.abs(dy / (A.tipRy * 0.9)) ** e) ** (1 / e);
  const under = (1 - smooth(0.08, 0.17, Math.abs(k - 1))) * smooth(0.25, 0.6, dy / A.tipRy);
  const cleft = A.cleft * (1 - smooth(0.0009, 0.002, Math.abs(dx))) * (1 - smooth(0.55, 0.95, Math.abs(dy - 0.25 * A.tipRy) / A.tipRy));
  return Math.max(under * small, cleft);
}

export function shadeNose(spec: HeadTurnSpec, col: RGB, p: V3, view: View, cav: number, open: number, pal: Pal, lit: LitNose | null, n: V3): RGB {
  const D = spec.nose.regions!.volume!, F = noseVolume(spec).field, shadow = lit ? hex(lit.tones.shadow) : pal.shade;
  let c = col;
  // occlusion de contact : sillons alaires, raccord columelle, joue (deux paliers nets)
  const occ = 0.45 * smooth(0.26, 0.34, 1 - open) + 0.35 * smooth(0.45, 0.53, 1 - open);
  if (occ > 0) c = mix(c, mix(shadow, pal.ink, 0.12), occ * 0.7);
  const point = cav > 0.02 ? 0 : tipStroke(spec, p);
  if (point > 0) c = mix(c, mix(shadow, pal.ink, 0.3), point * 0.75);
  // sillon alaire : LE trait qui fait lire l'aile au dessin
  const stroke = cav > 0.02 ? 0 : alarGroove(spec, p);
  if (stroke > 0) c = mix(c, mix(c, pal.ink, 0.55), stroke * (0.45 + 0.55 * D.groove));   // assombrit la teinte en place : lisible aussi dans l'ombre
  // ACCENT NARINAIRE (convention de dessin) : la lèvre de l'ouverture est soulignée sur la peau qui la borde ; de face, c'est elle qui fait lire la narine
  if (cav <= 0.02) {
    const q = F.cavity(p.x, p.y, p.z), w = 0.004 + 0.006 * D.visibility, n = F.nostrils[q.side < 0 ? 0 : 1], front = smooth(-0.4 * n.long, 0.5 * n.long, p.z - n.c.z);
    if (q.t < 0.45 && q.d < w) c = mix(c, mix(shadow, pal.ink, 0.6), (1 - smooth(0.6 * w, w, q.d)) * front * (0.6 + 0.4 * D.visibility));
  }
  // intérieur des narines : paroi chaude au bord, sombre au fond
  if (cav > 0) {
    const wall = mix(mix(shadow, pal.ink, 0.45), pal.lip, 0.22), deep = mix(pal.ink, pal.lip, 0.06);   // l'ouverture est la valeur la plus sombre du nez (sinon elle se lit comme une lèvre rose)
    c = mix(c, mix(wall, deep, smooth(0.3, 0.75, cav)), smooth(0.02, 0.3, cav));
    return c;
  }
  if (!lit) return c;
  return lit.sh < 0.5 ? shadowMatter(spec, c, p, n, view, lit) : noseHighlights(spec, c, p, n, view, lit);
}

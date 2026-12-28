import { hex, mix, type RGB } from '../color';
import type { Pal } from '../face-tex';
import type { HeadTurnSpec, V3, View } from '../types';
import { dirToCam } from '../math';
import { noseVolume } from './mesh';
import { rimArc, sulcusDistance, sulcusGate, sulcusPath, sulcusTaper, type SulcusWing } from './sulcus';
import { noseHighlights, shadowMatter, type LitNose } from './matter';

/** DESSIN du nez volumétrique : intérieur des narines, occlusion de contact, traits. Rebond, translucidité et reflets : `matter.ts`. */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Cosinus (normale · regard) sous lequel le trait du pli disparaît, puis au-delà duquel il est plein. */
const GRAZE_LO = 0.18, GRAZE_HI = 0.45;

const PATHS = new WeakMap<SulcusWing, [number, number][]>();
const pathOf = (g: SulcusWing): [number, number][] => { let q = PATHS.get(g); if (!q) PATHS.set(g, q = sulcusPath(g)); return q; };

/**
 * TRAIT DU SILLON ALAIRE : la MÊME courbe que celle que la géométrie creuse (`sulcus.ts`), soulignée au fond du pli. C'est une courbe 3D : elle suit
 * toutes les rotations. `groove.depth` règle sa largeur et sa force, `groove.length` jusqu'où elle remonte vers la pointe. Retourne 0 … 1.
 */
export function alarGroove(spec: HeadTurnSpec, p: V3): number {
  const D = spec.nose.regions!.volume!, A = noseVolume(spec).field.anchors;
  if (D.groove <= 0) return 0;
  const g = A.folds[p.x < A.tip.x ? 0 : 1]!, gate = sulcusGate(g.side, p.x, A.tip.x, A.tipHalf);
  if (gate <= 0 || Math.abs(p.y - g.c.y) > 1.2 * g.ey || Math.abs(p.z - g.c.z) > 1.2 * g.ez) return 0;
  const w = 0.0022 + 0.0014 * D.groove, { d, at } = sulcusDistance(pathOf(g), p.z, p.y);
  return (1 - smooth(0.55 * w, w, d)) * sulcusTaper(at, D.grooveLength) * gate;
}

/** Demi-largeur (U) et force du trait du rebord ; part de ses extrémités en fondu. */
const RIM_LINE_W = 0.0018, RIM_LINE_INK = 0.68, RIM_LINE_FADE = 0.16, RIM_ARCH_GAIN = 0.3;
/**
 * TRAIT DU REBORD narinaire : la ligne fine qui sépare, de profil, l'aile de la columelle (sans elle le bas du nez est un aplat d'un seul tenant).
 * Un arc posé sur le bas du flanc de l'aile (`rimArc`), seulement sur le flanc.
 */
export function alarRimLine(spec: HeadTurnSpec, p: V3): number {
  const D = spec.nose.regions!.volume!, A = noseVolume(spec).field.anchors, g = A.folds[p.x < A.tip.x ? 0 : 1]!;
  const gate = sulcusGate(g.side, p.x, A.tip.x, A.tipHalf);
  if (gate <= 0) return 0;
  // `morph.alae.arch` hausse l'arc ; au ras de l'arête basse le trait de silhouette, plus épais, le recouvrirait
  const { d, at } = sulcusDistance(rimArc(g), p.z, p.y + RIM_ARCH_GAIN * D.arch * g.ey);
  return d >= RIM_LINE_W ? 0 : RIM_LINE_INK * gate * (1 - (d / RIM_LINE_W) ** 2) * smooth(0, RIM_LINE_FADE, at) * smooth(0, RIM_LINE_FADE, 1 - at);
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
  const drawn = lit?.drawn === true;
  if (occ > 0 && !drawn) c = mix(c, mix(shadow, pal.ink, 0.12), occ * 0.7);
  const point = cav > 0.02 || drawn && lit!.sh < 0.5 ? 0 : tipStroke(spec, p);   // dans l'ombre dessinée le bord d'ombre EST le contour de la pointe : un trait de plus y faisait une tache
  if (point > 0) c = mix(c, mix(shadow, pal.ink, 0.3), point * 0.75);
  // sillon alaire : LE trait qui fait lire l'aile au dessin
  // un trait vu DE CHANT se réduit à un point isolé (miette d'encre) : il s'efface quand sa surface fuit le regard
  const stroke = cav > 0.02 ? 0 : Math.max(alarGroove(spec, p), drawn ? alarRimLine(spec, p) : 0) * smooth(GRAZE_LO, GRAZE_HI, dirToCam(n, view).z);
  if (stroke > 0) c = mix(c, mix(shadow, pal.ink, 0.72), stroke * (0.72 + 0.28 * D.groove));   // encre chaude : lisible en lumière comme dans l'ombre
  // ACCENT NARINAIRE (convention de dessin) : la lèvre de l'ouverture est soulignée sur la peau qui la borde ; de face, c'est elle qui fait lire la narine
  if (cav <= 0.02 && !drawn) {
    const q = F.cavity(p.x, p.y, p.z), w = 0.004 + 0.006 * D.visibility, n = F.nostrils[q.side < 0 ? 0 : 1], front = smooth(-0.4 * n.long, 0.5 * n.long, p.z - n.c.z);
    if (q.t < 0.45 && q.d < w) c = mix(c, mix(shadow, pal.ink, 0.6), (1 - smooth(0.6 * w, w, q.d)) * front * (0.6 + 0.4 * D.visibility));
  }
  // intérieur des narines : paroi chaude au bord, sombre au fond
  if (drawn && cav > 0) return mix(c, mix(pal.ink, pal.lip, 0.12), smooth(0.08, 0.14, cav));   // narine dessinée : UNE forme pleine à bord net
  if (cav > 0) {
    const wall = mix(mix(shadow, pal.ink, 0.45), pal.lip, 0.22), deep = mix(pal.ink, pal.lip, 0.06);   // l'ouverture est la valeur la plus sombre du nez (sinon elle se lit comme une lèvre rose)
    c = mix(c, mix(wall, deep, smooth(0.3, 0.75, cav)), smooth(0.02, 0.3, cav));
    return c;
  }
  if (!lit) return c;
  if (drawn && lit.sh < 0.5) return c;   // aplat : aucun rebond dans l'ombre dessinée
  return lit.sh < 0.5 ? shadowMatter(spec, c, p, n, view, lit) : noseHighlights(spec, c, p, n, view, lit);
}

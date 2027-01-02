import type { HeadTurnSpec } from '../types';
import { noseVolume } from './mesh';
import type { Pt } from './curves';

/**
 * LECTURE DE LA POINTE DE FACE (`docs/NOSE-P3-TIP-READ.md`), pendant de `dorsum-read.ts`. De face, à l'échelle d'une tête, le contour de la pointe ne se
 * dessine pas : un animateur le dit avec le bord de l'ombre SOUS la pointe et avec l'ombre qu'elle porte (en V si elle est pointue, en U si elle est boulue,
 * à plat si le nez est épaté, en goutte si elle tombe, effacée si elle est relevée, en accolade si elle est fendue). La signature est MESURÉE sur le champ
 * déjà construit (aucun paramètre nouveau). Seuils et amplitudes : choix de dessin calibrés sur les 14 familles (graine 102), pas des mesures sur sujets.
 */
export interface TipRead {
  /** Chaque trait vaut 0 … 1 ; le nez droit de référence vaut 0 partout. */
  readonly point: number; readonly bulb: number; readonly flat: number; readonly hang: number; readonly upturn: number; readonly cleft: number;
}

const ramp = (a: number, b: number, v: number): number => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** Exposant du lobule : neutre à 1,8, pleinement pointu à 1,25. */
const EXP_NEUTRAL = 1.8, EXP_POINT = 1.25;
/** Demi-largeur de pointe ÷ demi-largeur aux ailes : courante, puis boulue. Un RAPPORT : il ne change pas avec la taille du nez du personnage. */
const HALF_PLAIN = 0.42, HALF_BULB = 0.52;
/** Demi-largeur aux ailes ÷ saillie de la pointe : nez saillant, puis large et peu saillant (épaté). Un personnage au nez large ET bas lit « plat » dans toutes ses familles. */
const FLAT_FROM = 0.37, FLAT_FULL = 0.43;
/** Hauteur de la pointe sous la base (U) : courante, relevée, tombante ; columelle (point médian) : courante, pendante. */
const TIP_UP_FROM = 0.034, TIP_UP_FULL = 0.046, TIP_DOWN_FROM = 0.033, TIP_DOWN_FULL = 0.027, COL_FROM = 0.015, COL_FULL = 0.003;
const CLEFT_FROM = 0.1, CLEFT_FULL = 0.45;

export function tipReadOf(m: { exp: number; half: number; wing: number; proj: number; below: number; columella: number; cleft: number }): TipRead {
  const cleft = ramp(CLEFT_FROM, CLEFT_FULL, m.cleft), bulb = ramp(HALF_PLAIN, HALF_BULB, m.half / m.wing) * (1 - cleft);
  const point = ramp(EXP_NEUTRAL, EXP_POINT, m.exp), hang = Math.max(ramp(TIP_DOWN_FROM, TIP_DOWN_FULL, m.below), ramp(COL_FROM, COL_FULL, m.columella));
  return {
    point, hang, bulb,
    // une pointe effilée, tombante ou boulue n'est pas plate, même sur un nez large : sa forme l'emporte en continu
    flat: ramp(FLAT_FROM, FLAT_FULL, m.wing / m.proj) * (1 - bulb) * (1 - Math.max(point, hang)),
    upturn: ramp(TIP_UP_FROM, TIP_UP_FULL, m.below),
    cleft,
  };
}

const CACHE = new WeakMap<object, TipRead>();
export function tipRead(spec: HeadTurnSpec): TipRead {
  const built = noseVolume(spec), seen = CACHE.get(built);
  if (seen) return seen;
  const F = built.field, A = F.anchors, base = spec.nose.baseY, w = A.wings[1]!;
  const out = tipReadOf({ exp: A.tipExp, half: A.tipHalf, wing: Math.abs(w.c.x) + w.ex, proj: spec.nose.tipZ - F.face(0, base), below: base - A.tip.y, columella: base - A.columella[1].y, cleft: A.cleft });
  CACHE.set(built, out);
  return out;
}

/** Bord de l'ombre SOUS la pointe : points de passage de gauche à droite (x absolu, y en repère tête), indices anguleux (locaux) et demi-largeur occupée (U). */
export function underTipEdge(r: TipRead, tip: { x: number; y: number }, half: number, ry: number): { pts: Pt[]; sharp: number[]; half: number } {
  const w = half * (1 - 0.3 * r.point + 0.25 * r.flat + 0.1 * r.bulb);
  // hauteurs en demi-hauteurs du lobule sous son centre : flancs et milieu
  const side = 0.46 - 0.06 * r.point + 0.18 * r.flat - 0.12 * r.bulb - 0.5 * r.upturn;
  const mid = 0.7 + 0.4 * r.point + 0.02 * r.flat + 0.5 * r.bulb + 0.55 * r.hang - 0.45 * r.upturn - 0.32 * r.cleft;
  const at = (dx: number, k: number): Pt => [tip.x + dx * w, tip.y + k * ry];
  const lobes = r.cleft > 0, flats = !lobes && r.flat > 0.5;
  // pointe fendue : deux rondeurs et une échancrure douce (un angle au milieu dessinait une couronne de dents)
  const pts = lobes ? [at(-1, side), at(-0.52, side + 0.34 * r.cleft), at(0, mid), at(0.52, side + 0.34 * r.cleft), at(1, side)]
    : flats ? [at(-1, side), at(-0.55, mid), at(0, mid), at(0.55, mid), at(1, side)]
    : [at(-1, side), at(0, mid), at(1, side)];
  // angle franc au milieu : la goutte d'une pointe tombante ou le V d'une pointe effilée (une courbe lisse l'arrondissait en U)
  const sharp = !lobes && !flats && Math.max(r.point, r.hang) > 0.3 ? [1] : [];
  return { pts, sharp, half: w };
}

/** Ombre portée SOUS le nez : hauteur (U, sous la base) ajoutée au croissant, à l'écart `dx` de l'axe de la pointe. `depth` = profondeur du croissant. */
export function castLobe(r: TipRead, dx: number, half: number, depth: number): number {
  const w = half * (1.15 - 0.35 * r.point + 0.4 * r.flat + 0.15 * r.bulb), d = Math.abs(dx) / w;
  if (d >= 1) return 0;
  // exposant du profil : 1 = triangle, 2 = arrondi, 6 = plat
  const q = 2 - 0.95 * Math.max(r.point, 0.7 * r.hang) + 4 * r.flat;
  // l'échancrure d'une pointe fendue se voit même relevée : sa part n'est pas effacée par le relèvement
  const amount = (0.25 + 1.25 * r.hang + 0.8 * r.point + 1.05 * r.bulb + 0.15 * r.flat) * (1 - r.upturn) + 0.7 * r.cleft;
  const notch = 1 - 0.85 * r.cleft * Math.exp(-((d / 0.3) ** 2));
  return depth * amount * (1 - d ** q) * notch;
}

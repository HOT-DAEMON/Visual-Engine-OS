import { clamp } from '../../core/math';
import type { Vec } from '../../geometry/eye/primitives';
import type { FaceParams } from '../../schema';
import { resolveExpression } from '../deform/expression';
import type { FaceLandmarks } from '../landmarks';
import { axisAt, halfWidthAt, rightSamples, type Outline } from '../outline';
import { catmullRom } from '../curve';
import { chinShape } from './structure';

/**
 * FORMES ANATOMIQUES DU MENTON (géométrie pure, repère de l'hôte, px). Lues par le rendu sculpté (`render/face/chin/`) ET par la vérification
 * (`verify/chin.ts`) : ce qui est contrôlé est exactement ce qui est peint.
 *
 * De haut en bas : ombre de la lèvre inférieure → sillon mentolabial (en ∩, il coiffe la houppe du menton) → éminence mentonnière (houppe du
 * muscle mentonnier, plus large pour un menton carré, en pointe pour un menton pointu) → tubercules mentonniers (les deux angles du menton carré)
 * → dessous du menton (le plan qui tourne vers le bas) ; sur les côtés, le sillon pré-jugal (bajoue) ; en dessous, le pli sous-mentonnier (double menton).
 */
export interface ChinForms {
  /** Décalage latéral de la ligne médiane à la hauteur y (menton dévié). */
  readonly axis: (y: number) => number;
  /** Hauteur sillon → bas du menton (px). */
  readonly h: number;
  readonly sulcus: readonly Vec[];
  readonly sublip: readonly Vec[];
  readonly pad: readonly Vec[];
  readonly padC: Vec;
  readonly padRx: number;
  readonly padRy: number;
  /** Croissant du dessous du menton (polygone fermé), côté contour puis côté intérieur. */
  readonly under: readonly Vec[];
  /** Trait de contour du bas (lumière réfléchie). */
  readonly rimLine: readonly Vec[];
  readonly tubercles: readonly [Vec, Vec];
  /** 0 = rond ou pointu … 1 = carré franc. */
  readonly squareness: number;
  readonly pointedness: number;
  readonly dimple: { readonly c: Vec; readonly rx: number; readonly ry: number };
  readonly groove: readonly Vec[];
  readonly cleft: readonly Vec[];
  readonly prejowl: { readonly left: readonly Vec[]; readonly right: readonly Vec[] };
  /** Ombre portée du menton sur le cou (polygone, avant découpe au cou). */
  readonly cast: readonly Vec[];
  /** Pli sous-mentonnier (double menton) : bord inférieur et surface ; `null` sous le seuil. */
  readonly fold: { readonly shape: readonly Vec[]; readonly edge: readonly Vec[]; readonly depth: number } | null;
  /** Fossettes de la contraction du muscle mentonnier (« peau d'orange »), vide au repos. */
  readonly pits: readonly { readonly c: Vec; readonly r: number }[];
  /** Intensité de la contraction (0–1). */
  readonly boss: number;
}

/** Seuil du tissu sous-mentonnier au-delà duquel un pli apparaît (double menton). En deçà, seule l'ombre change. */
export const FOLD_FROM = 0.2;
/** Profondeur maximale du pli sous le menton, fraction de H. */
export const FOLD_MAX = 0.062;

/** Profondeur (px) du double menton sous le bas du menton : tissu sous-mentonnier d'abord, graisse ensuite. */
export const foldDepth = (p: FaceParams, H: number): number => {
  const t = clamp((p.jaw.submental - FOLD_FROM) / (1 - FOLD_FROM), 0, 1);
  return t * (FOLD_MAX + 0.015 * p.softTissue.fat) * H;
};

const smooth = (pts: readonly Vec[], closed = false): Vec[] => catmullRom([...pts], closed, 8);

export function chinForms(p: FaceParams, lm: FaceLandmarks, outline: Outline = lm.outline): ChinForms {
  const { H } = lm;
  const ax = (y: number): number => axisAt(outline, y);
  const at = (x: number, y: number): Vec => ({ x: x + ax(y), y });
  // Une forme peinte reste DANS le contour : abscisse (relative à l'axe) ramenée à 94 % de la demi-largeur à sa hauteur.
  const hold = (q: Vec): Vec => {
    const max = 0.94 * halfWidthAt(outline, q.y);
    const dx = q.x - ax(q.y);
    return Math.abs(dx) <= max ? q : { x: ax(q.y) + Math.sign(dx) * max, y: q.y };
  };
  const shape = chinShape(p);
  const squareness = clamp((shape.flat - 0.55) / 0.35, 0, 1) * (1 - shape.pointedness);
  const pointedness = clamp(shape.pointedness, 0, 1);
  const sy = lm.chin.sulcusY;
  const bot = outline.bottomY;
  const h = bot - sy;
  const half = outline.chinHalf;
  const lipsB = lm.lips.bottomY;

  // Sillon mentolabial : arc en ∩ ; ses extrémités descendent et s'écartent autour de la houppe.
  const ws = Math.min(lm.lips.half * 0.98, half * 1.45);
  // Au-delà d'un menton moyen, les épaisseurs cessent de suivre la hauteur : sinon le sillon devient une moustache et le dessous un losange.
  const drop = 0.2 * Math.min(h, 0.13 * H);
  const sulcus = smooth([at(-ws, sy + drop), at(-ws * 0.62, sy + 0.35 * drop), at(0, sy), at(ws * 0.62, sy + 0.35 * drop), at(ws, sy + drop)]).map(hold);
  const sub = Math.min(sy - 0.004 * H, lipsB + 0.012 * H);
  const lh = lm.lips.half * 0.72;
  const sublip = smooth([at(-lh, sub - 0.006 * H), at(0, sub + 0.004 * H), at(lh, sub - 0.006 * H)]).map(hold);

  // Éminence : super-ellipse (carré → exposant élevé), pincée vers le bas pour un menton pointu.
  const top = sy + 0.16 * h;
  const low = bot - 0.07 * h;
  const cy = (top + low) / 2 + 0.03 * h;
  const ry = (low - top) / 2;
  const fill = 0.68 + 0.66 * p.chin.pad;
  const rx = Math.min(half * (0.92 + 0.22 * squareness - 0.22 * pointedness) * fill, 0.86 * halfWidthAt(outline, Math.min(cy, bot - 0.2 * h)));
  const n = 2 + 1.8 * squareness;
  const pad: Vec[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const x = Math.sign(c) * Math.abs(c) ** (2 / n) * rx;
    const y = cy + Math.sign(s) * Math.abs(s) ** (2 / n) * ry;
    const k = 1 - 0.5 * pointedness * Math.max(0, (y - cy) / ry) - 0.14 * Math.max(0, (cy - y) / ry);
    pad.push(hold(at(x * k, y)));
  }

  // Dessous du menton : bande qui suit le CONTOUR réel, épaisse au centre, effilée vers les angles de la mâchoire.
  const y0 = bot - 0.55 * h;
  const right = rightSamples(outline, 40).filter((q) => q.y >= y0);
  const edge: Vec[] = [...right.map((q) => at(q.x, q.y)), ...[...right].reverse().slice(1).map((q) => at(-q.x, q.y))];
  const xMax = Math.max(1e-6, right[0]?.x ?? half);
  const inner = [...edge].reverse().map((q) => {
    const u = clamp(Math.abs(q.x - ax(q.y)) / xMax, 0, 1);
    const th = (0.32 + 0.08 * squareness) * Math.min(h, 0.13 * H) * (1 - u ** 2);
    return { x: ax(q.y) + (q.x - ax(q.y)) * 0.95, y: q.y - th };
  });
  const rimLine = edge.filter((q) => q.y >= bot - 0.2 * h);

  const tx = rx * 0.9;
  const ty = bot - 0.24 * h;
  const tubercles: readonly [Vec, Vec] = [at(-tx, ty), at(tx, ty)];

  const dr = (0.013 + 0.028 * p.chin.dimple) * lm.W;
  const dimple = { c: at(0, sy + 0.52 * h), rx: dr * 0.85, ry: dr };
  const groove = smooth([at(0, sy + 0.18 * h), at(0, sy + 0.55 * h), at(0, bot - 0.08 * h)]);
  const cleft = smooth([at(0, sy + 0.3 * h), at(0.012 * half, sy + 0.62 * h), at(0, bot - 0.01 * h)]);

  // Sillon pré-jugal : naît sous la commissure, contourne la houppe et rejoint le bord de la mâchoire juste en dehors des tubercules.
  const jy = bot - 0.36 * h;
  const jx = Math.min(halfWidthAt(outline, jy) * 0.96, half * 1.45);
  const ny = lm.lips.cornerY + 0.6 * (sy - lm.lips.cornerY) + 0.04 * h;
  const side = (s: -1 | 1): Vec[] => smooth([at(s * Math.max(lm.lips.half * 1.04, half * 1.1), ny), at(s * Math.max(lm.lips.half * 0.98, half * 1.12), sy + 0.34 * h), at(s * jx, jy)]).map(hold);

  // Bord du contour (les deux côtés) à partir de la hauteur `from`, avec l'abscisse relative u ∈ [0, 1] de chaque point (0 = axe, 1 = extrémité).
  const hang = (from: number): { q: Vec; u: number }[] => {
    const r = rightSamples(outline, 40).filter((q) => q.y >= from);
    const max = Math.max(1e-6, r[0]?.x ?? half);
    return [...r.map((q) => ({ q: at(q.x, q.y), u: q.x / max })), ...[...r].reverse().slice(1).map((q) => ({ q: at(-q.x, q.y), u: q.x / max }))];
  };

  // Ombre portée sur le cou : croissant sous le contour, nul aux extrémités, d'autant plus profond que le menton avance.
  const dCast = H * (0.012 + 0.04 * p.chin.projection + 0.008 * p.jaw.submental) + lm.jaw.tissue.submentalTension * 0.008 * H;
  const shadowEdge = hang(bot - 1.3 * h);
  const cast = [...shadowEdge.map(({ q }) => ({ x: q.x, y: q.y - 0.012 * H })), ...[...shadowEdge].reverse().map(({ q, u }) => ({ x: q.x, y: q.y + dCast * Math.max(0, 1 - u ** 2) }))];

  // Double menton : repli de chair qui pend SOUS la mâchoire, parallèle au contour, plein au centre et fondu vers les angles.
  const depth = foldDepth(p, H);
  let fold: ChinForms['fold'] = null;
  if (depth > 0.004 * H) {
    const flesh = hang(bot - 1.15 * h);
    const lowEdge = flesh.map(({ q, u }) => ({ x: q.x, y: q.y + depth * Math.max(0, 1 - u ** 2) ** 0.8 }));
    fold = { edge: lowEdge, shape: [...lowEdge, ...[...flesh].reverse().map(({ q }) => ({ x: q.x, y: q.y - 0.02 * H }))], depth };
  }

  // Fronce du mentonnier : fossettes réparties en spirale dorée (déterministe), dans la houppe.
  const boss = resolveExpression(p, lm).chinBoss;
  const pits: { c: Vec; r: number }[] = [];
  if (boss > 0.05) {
    const count = Math.round(6 + 7 * boss);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt((i + 0.5) / count) * 0.82;
      const a = i * 2.39996323 + 0.7;
      pits.push({ c: at(Math.cos(a) * r * rx, cy - 0.2 * ry + Math.sin(a) * r * ry * 0.75), r: rx * (0.11 + 0.035 * ((i * 7) % 3)) });
    }
  }

  return {
    axis: ax, h, sulcus, sublip, pad, padC: at(0, cy), padRx: rx, padRy: ry, under: [...edge, ...inner], rimLine, tubercles, squareness, pointedness,
    dimple, groove, cleft, prejowl: { left: side(-1), right: side(1) }, cast, fold, pits, boss,
  };
}

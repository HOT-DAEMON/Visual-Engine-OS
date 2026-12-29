import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import type { Poly } from '../../poly';
import type { MouthGeo } from '../types';
import { yAtLine } from './oral-plus';
import type { Bulb, IsthmusGeo } from './types';

const gauss = (x: number, m: number, s: number): number => Math.exp(-(((x - m) / s) ** 2));
/**
 * ISTHME DU GOSIER en vue de face : paroi du pharynx, deux paires d'arcs, voile, luette, amygdales. Tout est inscrit dans la cavité (le rendu découpe
 * par son contour) et proportionné à la fente : lèvres jointes, rien n'existe.
 */
export function isthmusGeometry(p: FaceParams, lm: FaceLandmarks, base: MouthGeo): IsthmusGeo | null {
  const O = p.mouth.oral, I = O.isthmus;
  if (O.mode !== 'anatomical' || (I.fauces <= 0 && I.tonsils <= 0) || !base.cavity.length || base.gapPx < 0.05 * lm.H) return null;
  const N = base.closure.length, hm = base.halfWidth, up = base.cavity.slice(0, N), lo = base.cavity.slice(N).reverse();
  const yU = yAtLine(up, 0), yL = yAtLine(lo, 0), h = yL - yU, top = yU + h * (0.34 - 0.18 * I.velum), foot = yU + 0.94 * h;
  /** Arc de demi-largeur `W`, clé à `yTop` : deux arceaux de part et d'autre de la luette, piliers qui descendent à la base de la langue. */
  const arc = (W: number, yTop: number): Vec[] => Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI, c = -Math.cos(a), s = Math.max(0, Math.sin(a)), side = Math.abs(c);
    return { x: hm * W * Math.sign(c) * side ** 0.75, y: foot - (foot - yTop) * s ** 0.42 - h * 0.05 * gauss(side, 0.45, 0.24) + h * 0.03 * gauss(side, 0, 0.13) };
  });
  const band = (outer: Vec[], inner: Vec[]): Poly => [...outer, ...[...inner].reverse()];
  const rim = arc(0.5, top), rimBack = arc(0.34, top + 0.07 * h);
  const len = h * (0.1 + 0.26 * I.uvula), w = hm * 0.045 * (0.8 + 0.5 * I.uvula), y0 = top - 0.02 * h;
  const uvula: Poly = [[-0.7, 0], [-0.75, 0.45], [-1, 0.72], [-0.62, 0.96], [0, 1], [0.62, 0.96], [1, 0.72], [0.75, 0.45], [0.7, 0]].map(([x, t]) => ({ x: x! * w, y: y0 + t! * len }));
  const tonsil = (s: -1 | 1): Bulb => ({ c: { x: s * hm * (0.43 - 0.06 * I.tonsils), y: yU + 0.6 * h }, rx: hm * (0.03 + 0.09 * I.tonsils), ry: h * (0.06 + 0.13 * I.tonsils), rotDeg: s * 8 });
  return {
    presence: I.fauces,
    wall: { c: { x: 0, y: yU + 0.56 * h }, rx: hm * 0.3, ry: h * 0.34, rotDeg: 0 },
    velum: band(up.map((q) => ({ x: q.x * 0.86, y: q.y - 1 })), arc(0.66, top - 0.13 * h)),
    front: band(arc(0.68, top - 0.14 * h), rim), rim,
    back: band(arc(0.42, top - 0.02 * h), rimBack), rimBack,
    uvula,
    tonsils: I.tonsils > 0.05 ? [tonsil(-1), tonsil(1)] : [],
  };
}

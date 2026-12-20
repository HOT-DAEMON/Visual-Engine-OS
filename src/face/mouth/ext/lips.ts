import { mulberry32 } from '../../../core/prng';
import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import { catmullRom } from '../../curve';
import type { FaceLandmarks } from '../../landmarks';
import type { NoseGeometry } from '../../nose';
import type { Poly } from '../../poly';
import type { MouthGeo } from '../types';
import type { Bulb, CommissureRelief, LipAnatomy } from './types';
import { furrowSlant, lowerRegionOffset, tensionEffects, transitionRegions } from './lips-plus';
import { resolveVis } from './visibility';

/** Sillon mentolabial EFFECTIF : il ne peut pas être au-dessus du bord bas de la lèvre (lèvre épaisse + bouche très ouverte : le sillon descend avec elle). */
export const sulcusEff = (lm: FaceLandmarks, base: MouthGeo): number => Math.max(lm.chin.sulcusY, base.lowerLipBottomY + 4 * (lm.W / 300));
const gauss = (x: number, s: number): number => Math.exp(-((x / s) ** 2));
const bell = (u: number, k: number): number => Math.max(0, 1 - u * u) ** k;
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
const seg = (top: readonly Vec[], bot: readonly Vec[], a: number, b: number): Poly => [...top.slice(a, b + 1), ...bot.slice(a, b + 1).reverse()];
/** Ordonnée d'une polyligne ordonnée en x, à l'abscisse x (interpolation linéaire, bornée aux extrémités). */
function yAt(line: readonly Vec[], x: number): number {
  const n = line.length;
  if (x <= (line[0] as Vec).x) return (line[0] as Vec).y;
  for (let i = 1; i < n; i++) {
    const a = line[i - 1] as Vec, b = line[i] as Vec;
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
  }
  return (line[n - 1] as Vec).y;
}

/**
 * Anatomie avancée des lèvres. Elle S'AJOUTE aux deux polygones de `mouthGeometry` sans les modifier : chaque écart (roulement, affaissement, plénitude
 * des régions, hauteur du vermillon) est un décalage du bord EXTERNE exprimé en fraction de l'épaisseur locale de la lèvre, puis matérialisé par deux
 * bandes peintes — la PEAU qui avale le vermillon (décalage < 0) ou du VERMILLON en plus (décalage > 0). L'épaisseur de la lèvre ne devient donc jamais négative.
 * Le philtrum, ses crêtes et la gouttière viennent de `nose.regions.philtrum` (déjà existants) : ici on ne fait que les RACCORDER aux pics de l'arc.
 */
export function lipAnatomy(p: FaceParams, lm: FaceLandmarks, base: MouthGeo, nose: NoseGeometry): LipAnatomy {
  const L = p.mouth.lips;
  const U = lm.W / 300;
  const N = base.closure.length, mid = (N - 1) / 2, hm = base.halfWidth;
  const upTop = base.upperLip.slice(0, N), upBot = base.upperLip.slice(N).reverse();
  const loTop = base.lowerLip.slice(0, N), loBot = base.lowerLip.slice(N).reverse();
  const u = base.closure.map((_, i) => (2 * i) / (N - 1) - 1);
  const near = (x: number): number => base.closure.reduce((b, q, i) => (Math.abs(q.x - x) < Math.abs((base.closure[b] as Vec).x - x) ? i : b), 0);
  const iPL = near(base.cupid.peakLeft.x), iPR = near(base.cupid.peakRight.x);
  const iLL = Math.round(mid - 0.35 * mid), iLR = Math.round(mid + 0.35 * mid);
  const regions = { upper: { left: seg(upTop, upBot, 0, iPL), center: seg(upTop, upBot, iPL, iPR), right: seg(upTop, upBot, iPR, N - 1) }, lower: { left: seg(loTop, loBot, 0, iLL), center: seg(loTop, loBot, iLL, iLR), right: seg(loTop, loBot, iLR, N - 1) } };
  // Décalage relatif du bord externe (− = avalé par la peau, + = vermillon en plus).
  const R = L.regions, V = L.vermilion;
  const roll = L.roll;
  const rollK = (ui: number): number => (roll > 0 ? -0.8 * roll * (0.55 + 0.45 * bell(ui, 0.5)) : -roll * 0.45 * (0.55 + 0.45 * bell(ui, 0.5)));
  const T = tensionEffects(L.tension);
  const heightK = (V.height - 0.5) * 0.9 + T.height;
  const ru = u.map((ui) => {
    const cw = gauss(ui, 0.24);
    const lat = (ui < 0 ? R.lateralLeft : R.lateralRight) - 0.5;
    return clamp(rollK(ui) + heightK + 0.8 * ((R.center - 0.5) * cw + lat * (1 - cw) * bell(ui, 0.6)), -0.85, 0.7);
  });
  const rl = u.map((ui) => clamp(rollK(ui) + heightK + lowerRegionOffset(ui, L) + L.sag * (0.45 + 0.7 * Math.abs(ui)) * (L.sag > 0 ? 1 : 0), -0.85, 0.9));
  const thU = upTop.map((q, i) => Math.max(0, (upBot[i] as Vec).y - q.y));
  const thL = loTop.map((q, i) => Math.max(0, (loBot[i] as Vec).y - q.y));
  const upperBorder = upTop.map((q, i) => ({ x: q.x, y: q.y - (ru[i] as number) * (thU[i] as number) }));
  const lowerBorder = loBot.map((q, i) => ({ x: q.x, y: q.y + (rl[i] as number) * (thL[i] as number) }));
  const shifted = (line: readonly Vec[], r: readonly number[], th: readonly number[], sgn: 1 | -1, pos: boolean): Vec[] => line.map((q, i) => ({ x: q.x, y: q.y + sgn * (pos ? Math.max(0, r[i] as number) : Math.min(0, r[i] as number)) * (th[i] as number) }));
  const skinOver = { upper: [...upTop, ...shifted(upTop, ru, thU, -1, false).reverse()], lower: [...loBot, ...shifted(loBot, rl, thL, 1, false).reverse()] };
  const vermilionExtra = { upper: [...shifted(upTop, ru, thU, -1, true), ...[...upTop].reverse()], lower: [...loBot, ...shifted(loBot, rl, thL, 1, true).reverse()] };
  const shape = { upper: [...upperBorder, ...[...upBot].reverse()], lower: [...loTop, ...[...lowerBorder].reverse()] };
  // Muqueuse humide : bande le long de la ligne de fermeture, côté lèvre inférieure (plus large quand la lèvre est retroussée).
  const mu = loTop.map((_, i) => Math.max(0, -roll * 0.35 + V.wet * 0.12) * (thL[i] as number) * bell(u[i] as number, 0.7));
  const mucosa: Poly = mu.some((m) => m > 0.15) ? [...loTop, ...loTop.map((q, i) => ({ x: q.x, y: q.y + (mu[i] as number) })).reverse()] : [];
  // Raccord philtrum → arc de Cupidon.
  const ph = nose.regions.philtrum;
  const foot = (c: readonly Vec[]): Vec => c[c.length - 1] as Vec;
  const link = (f: Vec, pk: Vec): Vec[] => catmullRom([f, { x: (f.x + pk.x) / 2, y: (f.y + pk.y) / 2 - 0.4 * U }, pk], false, 5);
  const philtral = { leftFoot: foot(ph.columns.left), rightFoot: foot(ph.columns.right), peakLeft: base.cupid.peakLeft, peakRight: base.cupid.peakRight, linkLeft: link(foot(ph.columns.left), base.cupid.peakLeft), linkRight: link(foot(ph.columns.right), base.cupid.peakRight) };
  // Lèvre fendue : fissure de la peau (du sillon sous-nasal à la lèvre) + échancrure de la lèvre (jusqu'à la ligne de fermeture) + cicatrice.
  let cleft: LipAnatomy['cleft'] = null;
  const cv = resolveVis(L.vis.cleft);
  if (L.cleft.amount > 0.02 && cv.present) {
    const x0 = L.cleft.offset * Math.abs(philtral.rightFoot.x);
    const yLip = yAt(upTop, x0), yClose = yAt(base.closure, x0);
    const top = yLip - L.cleft.amount * 0.85 * ph.lengthPx;
    const w = (0.03 + 0.06 * L.cleft.amount) * hm * (0.6 + 0.8 * cv.amp * 0.5);
    cleft = {
      x: x0,
      fissure: [{ x: x0, y: top }, { x: x0 + w * 0.5, y: top + 0.35 * (yLip - top) }, { x: x0 + w * 0.8, y: (top + yLip) / 2 }, { x: x0 + w, y: yLip }, { x: x0 - w, y: yLip }, { x: x0 - w * 0.8, y: (top + yLip) / 2 }, { x: x0 - w * 0.5, y: top + 0.35 * (yLip - top) }],
      notch: [{ x: x0 - w, y: yLip }, { x: x0 + w, y: yLip }, { x: x0 + w * 0.45, y: yClose }, { x: x0 - w * 0.45, y: yClose }],
      scar: [{ x: x0 + w * 1.1, y: yLip }, { x: x0 + w * 0.9, y: (top + yLip) / 2 + 0.2 * (yLip - top) }, { x: x0 + w * 0.4, y: top + 0.25 * (yLip - top) }],
    };
  }
  // Reliefs sous-labiaux : sillon mentolabial + relief central + deux bosses latérales indépendantes.
  const S = { ...L.sublabial, bumpLeft: clamp(L.sublabial.bumpLeft * T.sublabial, 0, 1), bumpRight: clamp(L.sublabial.bumpRight * T.sublabial, 0, 1), center: clamp(L.sublabial.center * T.sublabial, 0, 1) }, sY = sulcusEff(lm, base), cH = lm.chin.half;
  const gapY = Math.max(2 * U, sY - base.lowerLipBottomY);
  const bump = (side: -1 | 1, v: number): Bulb => ({ c: { x: side * 0.3 * cH, y: base.lowerLipBottomY + 0.42 * gapY }, rx: cH * (0.1 + 0.08 * S.roundness) * (0.5 + v), ry: gapY * (0.14 + 0.16 * v) * (0.7 + 0.6 * S.roundness), rotDeg: -side * 12 });
  const sulcus = catmullRom([{ x: -0.62 * cH, y: sY - 0.15 * gapY }, { x: -0.3 * cH, y: sY + 0.04 * gapY }, { x: 0, y: sY + 0.08 * gapY }, { x: 0.3 * cH, y: sY + 0.04 * gapY }, { x: 0.62 * cH, y: sY - 0.15 * gapY }], false, 5);
  const sublabial = { sulcus, center: { c: { x: 0, y: base.lowerLipBottomY + 0.4 * gapY }, rx: 0.17 * cH, ry: 0.2 * gapY * (0.6 + S.center), rotDeg: 0 }, bumpLeft: bump(-1, S.bumpLeft), bumpRight: bump(1, S.bumpRight) };
  // Sillons verticaux (déterministes).
  const fv = resolveVis(L.vis.furrows);
  const rnd = mulberry32(L.furrows.seed);
  const furrow = (upper: boolean): Vec[][] => {
    const n = fv.present ? Math.round(3 + L.furrows.density * 13) : 0, FL = L.furrows.length * T.furrowLength;
    return Array.from({ length: n }, (_, k) => {
      const x = (-0.84 + (1.68 * (k + 0.5)) / n + (rnd() - 0.5) * 0.48 * L.furrows.irregularity) * hm;
      const i = near(x), th = (upper ? thU : thL)[i] as number;
      const b = upper ? (upperBorder[i] as Vec) : (lowerBorder[i] as Vec);
      const len = Math.min(0.9 * th, th * (0.3 + 0.55 * FL) * (0.75 + 0.5 * rnd() * L.furrows.irregularity));
      const slant = furrowSlant(x / hm, len, L.furrows.orientation);
      const wig = (rnd() - 0.5) * 0.8 * U * L.furrows.irregularity;
      const dir = upper ? 1 : -1;
      return [{ x: b.x, y: b.y }, { x: b.x + wig + slant * 0.5, y: b.y + dir * len * 0.55 }, { x: b.x - wig * 0.5 + slant, y: b.y + dir * len }];
    });
  };
  const C = p.mouth.commissure, pinch = clamp(C.pinch + T.pinch, -1, 1);
  const corner = (c: Vec, side: -1 | 1): CommissureRelief => ({
    c, side,
    shadow: { c: { x: c.x + side * (1.2 + 1.6 * Math.max(0, pinch)) * U, y: c.y + 0.6 * U }, rx: (3.6 + 3.4 * C.depth) * U * (1 + 0.5 * Math.max(0, pinch)), ry: (1.4 + 1.1 * C.depth) * U * (1 - 0.35 * Math.max(0, -pinch)), rotDeg: side * 18 },
    dimple: C.dimple > 0.04 ? { c: { x: c.x + side * (3.4 + 1.6 * C.dimple) * U, y: c.y - 0.5 * U }, rx: (1 + 1.2 * C.dimple) * U, ry: (0.9 + 0.9 * C.dimple) * U, rotDeg: 0 } : null,
    creases: C.crease > 0.04 ? [0, 1].map((k) => [{ x: c.x + side * 1.6 * U, y: c.y - 0.2 * U + k * 1.6 * U }, { x: c.x + side * (3 + 2 * C.crease) * U, y: c.y + (1.2 + k * 1.8) * U }, { x: c.x + side * (4.6 + 3 * C.crease) * U, y: c.y + (3 + k * 2.4) * U }]) : [],
    highlight: { c: { x: c.x - side * 3.2 * U, y: c.y - 1.8 * U }, rx: 2.4 * U, ry: 1 * U, rotDeg: -side * 10 },
  });
  return { regions, shape, tubercle: { c: base.cupid.tubercle, rx: 0.07 * hm * (0.6 + 0.8 * R.tubercleVolume), ry: 0.018 * lm.H * (0.5 + R.tubercleVolume), rotDeg: 0 }, vermilion: { upperBorder, lowerBorder, inner: [...base.closure] }, skinOver, vermilionExtra, mucosa, philtral, cleft, sublabial, furrows: { upper: furrow(true), lower: furrow(false) }, transition: transitionRegions(u, upperBorder, lowerBorder, L.transition), commissures: { left: corner(base.corners.left, -1), right: corner(base.corners.right, 1) } };
}

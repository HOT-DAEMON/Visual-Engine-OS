import type { Vec } from '../../../geometry/eye/primitives';
import type { FaceParams } from '../../../schema';
import type { FaceLandmarks } from '../../landmarks';
import type { MouthGeo } from '../types';
import { sulcusEff } from './lips';
import type { Bulb, TongueContact, TongueOut } from './types';
import { resolveVis } from './visibility';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
export function yAtLine(line: readonly Vec[], x: number): number {
  if (x <= (line[0] as Vec).x) return (line[0] as Vec).y;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as Vec, b = line[i] as Vec;
    if (x <= b.x) return a.y + ((b.y - a.y) * (x - a.x)) / Math.max(1e-9, b.x - a.x);
  }
  return (line[line.length - 1] as Vec).y;
}

/**
 * Position de repos CALCULÉE de la langue (docs/MOUTH-ENGINE-ORAL-2.md). `floor` : inchangée. `teeth` : la pointe monte jusqu'à toucher le bord de l'arcade
 * supérieure (derrière les incisives : elles sont peintes devant). `palate` : le dos monte jusqu'au contact du palais (arqué). La hauteur de la langue est
 * recalculée pour que le contact SOIT réel (pas un décor) ; elle est bornée à 95 % de la fente, la langue ne perce donc jamais le palais.
 * Retourne la hauteur de la langue, l'arche (palais) et le contact (point, nature), ou `null` pour `floor`.
 */
export function tongueReach(position: 'floor' | 'teeth' | 'palate', upperEdge: readonly Vec[], palateDepth: number, xc: number, y0: number, gap: number): { height: number; arch: number; contact: TongueContact } | null {
  if (position === 'floor') return null;
  const top = yAtLine(upperEdge, xc);
  const reachY = position === 'teeth' ? top + 0.12 * gap : top + (0.18 + 0.35 * palateDepth) * gap + 0.04 * gap;
  const height = clamp(y0 - reachY, 0.2 * gap, 0.95 * gap);
  return { height, arch: position === 'palate' ? 0.16 : 0, contact: { kind: position, c: { x: xc, y: y0 - height } } };
}

/** Demi-largeur de la cavité à l'ordonnée `y` (là où elle est ouverte entre la voûte et le plancher). */
function cavityHalfWidthAt(upperEdge: readonly Vec[], lowerEdge: readonly Vec[], y: number): number {
  let w = 0;
  upperEdge.forEach((q, i) => { if (q.y < y && (lowerEdge[i] as Vec).y > y) w = Math.max(w, Math.abs(q.x)); });
  return w;
}

/**
 * Langue SORTIE au-delà des lèvres : la racine reste dans la cavité (sur le plancher), le corps passe par-dessus la lèvre inférieure et la pointe descend vers
 * le sillon mentolabial (jamais au-delà du menton). Largeur bornée à celle de la cavité à la racine ; une légère échancrure marque la pointe.
 * Exige une bouche ouverte (fente ≥ 3 % de la hauteur du visage) : lèvres jointes, la langue ne peut pas sortir (`null`).
 */
export function tongueOutGeometry(p: FaceParams, lm: FaceLandmarks, base: MouthGeo): TongueOut | null {
  const O = p.mouth.oral, T = O.tongue, V = resolveVis(O.vis.tongue);
  if (O.mode !== 'anatomical' || T.out < 0.02 || !V.present || !base.cavity.length || base.gapPx < 0.03 * lm.H) return null;
  const N = base.closure.length, U = lm.W / 300;
  const upperEdge = base.cavity.slice(0, N), lowerEdge = base.cavity.slice(N).reverse();
  const xc = T.twist * 0.18 * base.halfWidth;
  // La racine remonte jusque derrière les incisives supérieures (la langue sort ENTRE les arcades) ; son sommet est un dôme caché par les dents du haut.
  const yRoot = yAtLine(upperEdge, xc) + 0.2 * base.gapPx;
  const sY = sulcusEff(lm, base);
  const yMax = base.lowerLipBottomY + 0.9 * (sY - base.lowerLipBottomY) + 0.12 * (lm.chinY - sY);
  const tipY = yRoot + clamp(T.out, 0, 1) * Math.max(2 * U, yMax - yRoot);
  const W = Math.min(base.halfWidth * (0.2 + 0.28 * T.bodyWidth) * (0.9 + 0.2 * T.out), 0.82 * cavityHalfWidthAt(upperEdge, lowerEdge, yRoot));
  const M = 16, vs = Array.from({ length: M + 1 }, (_, i) => i / M);
  const hw = (v: number): number => W * (0.86 + 0.18 * Math.sin(Math.PI * Math.min(1, v * 0.9))) * Math.max(0, 1 - v ** 2.6) ** 0.5;
  const cx = (v: number): number => xc + T.twist * W * 0.4 * v * v + T.curl * W * 0.25 * Math.sin(Math.PI * v);
  const cy = (v: number): number => yRoot + (tipY - yRoot) * v ** 0.92;
  const notch = (v: number): number => 0.07 * (tipY - yRoot) * Math.max(0, (v - 0.9) / 0.1) ** 2 * (0.4 + 0.6 * T.groove);
  const dome = 0.1 * base.gapPx, cap = Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (i / 6); return { x: cx(0) + hw(0) * Math.cos(a), y: yRoot - dome * Math.sin(a) }; });
  const body = [...vs.map((v) => ({ x: cx(v) - hw(v), y: cy(v) })), ...[...vs].reverse().map((v) => ({ x: cx(v) + hw(v), y: cy(v) })), ...cap.slice(1, -1)];
  const line = (f: number, a: number, b: number): Vec[] => vs.filter((v) => v >= a && v <= b).map((v) => ({ x: cx(v) + f * hw(v), y: cy(v) - (f === 0 ? notch(v) : 0) }));
  const tip = { x: cx(1), y: cy(1) };
  const onLip: Bulb = { c: { x: xc, y: base.lowerLipBottomY - 0.5 * (base.lowerLipBottomY - yRoot) }, rx: W * 1.05, ry: Math.max(0.8 * U, 0.12 * (tipY - yRoot)), rotDeg: 0 };
  const onChin: Bulb = { c: { x: tip.x - Math.sign(1) * 0, y: tip.y + 0.12 * (tipY - yRoot) }, rx: W * 0.95, ry: Math.max(0.9 * U, 0.1 * (tipY - yRoot)), rotDeg: 0 };
  return { body, groove: line(0, 0.04, 0.96), borderLeft: line(-0.84, 0.08, 0.94), borderRight: line(0.84, 0.08, 0.94), tip, root: { x: xc, y: yRoot }, shadowOnLip: onLip, shadowOnChin: onChin, amount: T.out };
}

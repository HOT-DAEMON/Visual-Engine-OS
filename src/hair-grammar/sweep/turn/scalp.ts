import type { P2 } from '../../puff/kit';
import { LQ } from '../../repr/palette-lacquer';
import { clipBy, weld, type Vert } from './clip';
import type { V3 } from './space';
import type { Paint } from './turn';

/**
 * CUIR CHEVELU. Les racines sont partout en arrière de la ligne de cheveux : une tête renversée laisse pendre les longueurs loin du crâne, mais le crâne lui-même reste de la chevelure, jamais de la peau.
 * Cette couche est peinte SOUS toutes les pièces, sur l'ellipsoïde du mannequin : de face et debout le dessin la recouvre entièrement.
 */
/** Ligne de cheveux : hauteur t en fonction de l'avant (sin a : +1 front, 0 au-dessus de l'oreille, −1 nuque). */
const LINE: readonly (readonly [number, number])[] = [[-1, 0.74], [-0.55, 0.72], [-0.25, 0.62], [0, 0.5], [0.5, 0.25], [0.8, 0.12], [1, 0.07]];
export function hairline(a: number): number {
  const f = Math.sin(a); let i = 1; while (i < LINE.length - 1 && f > LINE[i]![0]) i++;
  const [f0, t0] = LINE[i - 1]!, [f1, t1] = LINE[i]!;
  return t0 + ((t1 - t0) * (f - f0)) / (f1 - f0);
}
/** Point et normale du crâne (mêmes rayons que le mannequin), `a` = azimut (π/2 devant). */
export function skull(t: number, a: number, lift = 1): { p: V3; n: V3 } {
  const k = Math.sqrt(Math.max(0, 1 - ((t - 0.47) / 0.47) ** 2)); const x = 0.33 * k * Math.cos(a), z = 0.37 * k * Math.sin(a);
  const n: V3 = [x / 0.33 ** 2, (t - 0.47) / 0.47 ** 2, z / 0.37 ** 2]; const m = Math.hypot(n[0], n[1], n[2]) || 1;
  return { p: [x * lift, 0.47 + (t - 0.47) * lift, z * lift - 0.02], n: [n[0] / m, n[1] / m, n[2] / m] };
}

/** `see(p, n)` : [x écran, y écran, orientation, lumière]. */
export type See = (p: V3, n: V3) => Vert;

const area = (p: readonly P2[]): number => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]!; s += p[i]![0] * q[1] - q[0] * p[i]![1]; } return s; };
const AROUND = 48, ALONG = 14;

export function scalpPaints(see: See, sweep: 1 | -1, opacity: number): Paint[] {
  if (opacity <= 0) return [];
  const at = (t: number, a: number): Vert => { const s = skull(t, a); return see(s.p, s.n); };
  const piece = (quads: Vert[][], keep?: (v: Vert) => number): P2[][] => weld(quads.flatMap((q) => {
    let v = clipBy(q, (x) => x[2]!); if (keep && v.length >= 3) v = clipBy(v, keep);
    if (v.length < 3) return [];
    const p = v.map((x) => [x[0]!, x[1]!] as P2); return [area(p) < 0 ? p.reverse() : p];
  }));
  const grid: Vert[][] = [];
  for (let i = 0; i < AROUND; i++) {
    const a0 = (i / AROUND) * 2 * Math.PI, a1 = ((i + 1) / AROUND) * 2 * Math.PI;
    // bord à dents douces : les petits cheveux de la lisière, jamais un bonnet découpé au compas
    const h = (a: number, k: number): number => hairline(a) + 0.014 * Math.sin(k * 2.4) + 0.008 * Math.sin(k * 5.3);
    const v = (j: number, a: number, k: number): Vert => at(0.001 + (h(a, k) * j) / ALONG, a);
    for (let j = 0; j < ALONG; j++) grid.push([v(j, a0, i), v(j, a1, i + 1), v(j + 1, a1, i + 1), v(j + 1, a0, i)]);
  }
  /** Fil le long d'un méridien (des racines vers la calotte), effilé aux deux bouts. */
  const strand = (a: number, width: number, from: number, to: number, bend: number): Vert[][] => {
    const n = 12; const top = hairline(a) * to;
    const side = (k: number, e: number): Vert => { const u = k / n; const w = width * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, u))); return at(from + (top - from) * u, a + bend * u * u + e * w); };
    return Array.from({ length: n }, (_, k) => [side(k, -1), side(k, 1), side(k + 1, 1), side(k + 1, -1)]);
  };
  const flow = (i: number): number => (i / 17) * 2 * Math.PI + 0.13 * Math.sin(i * 7.1);
  const dark = Array.from({ length: 17 }, (_, i) => strand(flow(i), 0.035 + 0.02 * Math.abs(Math.sin(i * 3.7)), 0.03, 0.9 - 0.2 * Math.abs(Math.sin(i * 1.9)), 0.22 * sweep * Math.sin(i * 2.3))).flat();
  const light = Array.from({ length: 17 }, (_, i) => strand(flow(i) + 0.17, 0.018, 0.1 + 0.06 * Math.abs(Math.sin(i * 4.1)), 0.62, 0.18 * sweep * Math.sin(i * 2.3))).flat();
  // reflet en nappe : une couronne déchirée à mi-hauteur, seulement du côté éclairé
  const crown: Vert[][] = [];
  for (let i = 0; i < AROUND * 2; i++) {
    const a0 = (i / (AROUND * 2)) * 2 * Math.PI, a1 = ((i + 1) / (AROUND * 2)) * 2 * Math.PI;
    const up = (k: number): number => 0.2 - 0.035 * Math.abs(Math.sin(k * 1.7)) - 0.02 * Math.abs(Math.sin(k * 0.6));
    const low = (k: number): number => 0.25 + 0.05 * Math.abs(Math.sin(k * 2.9)) * Math.abs(Math.sin(k * 0.45));
    // jamais sous la lisière : devant, la couronne passait sur le FRONT nu (une bande rosée dès 10° de rotation)
    const held = (t: number, a: number): number => Math.min(t, hairline(a) - 0.012);
    crown.push([at(held(up(i), a0), a0), at(held(up(i + 1), a1), a1), at(held(low(i + 1), a1), a1), at(held(low(i), a0), a0)]);
  }
  const o = (k: number): number => k * opacity; const group = 'base/body';
  return [
    { kind: 'scalp', group, polys: piece(grid), gray: LQ.mid + 22, opacity },
    { kind: 'scalp-shade', group, polys: piece(grid, (v) => 0.35 - v[3]!), gray: LQ.deep + 6, opacity: o(0.8) },
    { kind: 'scalp-strand', group, polys: piece(dark), gray: LQ.deep, opacity: o(0.55) },
    { kind: 'scalp-light', group, polys: piece(light, (v) => v[3]! - 0.1), gray: LQ.lit, opacity: o(0.6) },
    { kind: 'scalp-sheen', group, polys: piece(crown, (v) => v[3]! - 0.38), gray: LQ.halo - 14, opacity: o(0.85) },
  ];
}

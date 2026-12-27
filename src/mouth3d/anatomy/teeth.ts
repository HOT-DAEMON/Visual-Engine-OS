import { clamp, gauss, noise, rad, smooth, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Arch, Placed } from './arch';
import type { Kind } from './tooth-table';

const NP = 28, NV = 11;
/** Exposant de section (carré arrondi), amincissement vers le bord et cusps par type. */
const SECTION: Record<Kind, { p: number; thin: number }> = { central: { p: 3.4, thin: 0.76 }, lateral: { p: 3.1, thin: 0.74 }, canine: { p: 2.3, thin: 0.55 }, premolar: { p: 2.6, thin: 0.2 }, molar: { p: 3.4, thin: 0.05 } };

/** Hauteur retirée au bord libre (mm) en fonction de la position dans la section (`u` mésio-distal, `q` vestibulo-lingual, ∈ [−1, 1]). */
function edgeCut(t: Placed, u: number, q: number): number {
  const S = t.spec, h = t.h, au = Math.abs(u);
  // MÉSIAL (vers la ligne médiane) : bord presque droit, les voisines se TOUCHENT ; distal : angle arrondi et fuyant.
  const distal = u * t.side > 0 ? 1.7 : 0.45, flare = u * t.side > 0 ? 1.25 : 0.2;
  let cut: number;
  if (t.kind === 'central' || t.kind === 'lateral') cut = h * (0.2 * t.corner * distal * au ** 5 + 0.34 * t.taper * au ** 1.3 * flare) - 0.28 * S.relief * (1 - S.wear) * Math.cos(2.6 * Math.PI * u) * (1 - au ** 4);
  else if (t.kind === 'canine') cut = h * (0.17 + 0.26 * t.taper) * au ** 1.15 * (u * t.side > 0 ? 1.15 : 0.9);
  else if (t.kind === 'premolar') cut = h * (0.13 * (1 - q * q) + 0.12 * au ** 2 + 0.2 * t.taper * au);
  else cut = h * (0.09 * (1 - q * q) + 0.07 * (1 - Math.cos(2 * Math.PI * u)) * 0.5 + 0.08 * au ** 4 + 0.2 * t.taper * au);
  // Usure : les reliefs s'effacent vers un plan d'usure commun.
  cut = cut * (1 - S.wear) + h * 0.2 * S.wear;
  if (S.chip > 0) {
    const jag = 0.16 * noise(u * 5, t.fdi, 7);
    if (S.chipKind === 'corner') cut += S.chip * h * clamp((u * S.chipSide - 0.05) / 0.95, 0, 1) * (0.42 + jag);
    else if (S.chipKind === 'edge') cut += S.chip * h * (0.24 + 1.4 * jag);
    else cut += S.chip * h * 0.55 * Math.max(0, 1 - Math.abs(u - 0.18 * S.chipSide) / 0.34);
  }
  if (S.form === 'notched') cut += h * 0.17 * gauss(u, 0, 0.34);
  if (S.form === 'geminated') cut += h * 0.13 * gauss(u, 0, 0.09);
  return Math.min(cut, 0.8 * h);
}

/** Couronne : lofte de sections en carré arrondi du collet (v = 0, avec 18 % de racine sous la gencive) au bord libre (v = 1), fermée par la face incisive / occlusale. */
export function toothMesh(t: Placed): Mesh {
  const S = t.spec, K = S.form === 'peg' ? { p: 2, thin: 0.6 } : SECTION[t.kind], dir = t.upper ? 1 : -1, y0 = t.edgeY - dir * t.h;
  const turn = rad(S.turn) * t.side, ct = Math.cos(turn), st = Math.sin(turn), torque = Math.tan(rad(S.torque + (t.pos <= 2 ? 6 : 0))), tip = Math.tan(rad(S.tip)) * t.side;
  const place = (a: number, b: number, hy: number): V3 => {
    const a2 = a * ct - b * st + tip * (hy - t.h * 0.3), b2 = a * st + b * ct + torque * (hy - t.h * 0.35);
    return v(t.c.x + t.tg.x * a2 * t.side ** 2 + t.n.x * b2, y0 + dir * hy, t.c.z + t.tg.z * a2 + t.n.z * b2);
  };
  const rows: Vert[][] = [];
  const ring = (vv: number, s: number, cap: number): Vert[] => Array.from({ length: NP }, (_, j) => {
    const phi = (j / NP) * 2 * Math.PI, c = Math.cos(phi), sn = Math.sin(phi);
    const ex = Math.sign(c) * Math.abs(c) ** (2 / K.p), ez = Math.sign(sn) * Math.abs(sn) ** (2 / K.p);
    const vc = clamp(vv, 0, 1);
    // Côté mésial des incisives : presque pas de rétrécissement, sinon un triangle noir s'ouvre entre les centrales.
    const keep = t.pos <= 2 && c * t.side < 0 ? 0.18 : 1, form = S.form === 'peg' ? 1 - 0.55 * smooth(vc * 1.1) : S.form === 'notched' ? 1 + 0.07 * Math.sin(Math.PI * vc) - 0.18 * smooth((vc - 0.55) / 0.45) : 1;
    const w = t.w * (0.76 + 0.24 * smooth(vc * 1.7)) * (1 - 0.3 * t.taper * keep * smooth((vc - 0.35) / 0.65)) * (1 - 0.035 * keep * smooth((vc - 0.8) / 0.2)) * form;
    const th = t.t * (0.84 + 0.16 * Math.sin(Math.PI * vc)) * (1 - K.thin * smooth((vc - 0.3) / 0.7));
    const a = ex * (w / 2) * s;
    const bulge = ez > 0 ? (0.55 + 0.7 * S.curvature) * Math.sin(Math.PI * vc) * ez * (1 - Math.abs(ex) ** 4) : (t.pos <= 3 ? 1.1 * Math.sin(Math.PI * vc) * -ez * (1 - Math.abs(ex)) : 0);
    let relief = 0;
    if (ez > 0 && S.form === 'geminated') relief -= 1.1 * gauss(ex, 0, 0.1) * smooth(vc * 2.5);
    if (ez > 0 && S.form === 'hypoplastic') relief -= 0.55 * smooth((noise(ex * 3.5, vc * 9, t.fdi) - 0.55) / 0.2) * gauss(vc, 0.55, 0.3);
    const b = (ez * (th / 2) + bulge + relief * ez) * s;
    const hy = vv * (t.h - edgeCut(t, ex * s, ez * s)) + cap;
    return { p: place(a, b, hy), u: (ex * s + 1) / 2, v: vc, occ: (0.62 + 0.38 * smooth(vv * 2.6)) * (1 - 0.055 * (t.pos - 1)) };
  });
  for (let i = 0; i <= NV; i++) rows.push(ring(-0.18 + 1.18 * (i / NV), 1, 0));
  for (const s of [0.82, 0.55, 0.27, 0.001]) rows.push(ring(1, s, (1 - s) * 0.12));
  const mid = place(0, 0, t.h * 0.45);
  return grid(`tooth-${t.fdi}`, MAT.enamel, rows, () => mid, { wrap: true, tag: t.fdi, tint: S.color });
}

export const teethMeshes = (a: Arch): Mesh[] => a.teeth.filter((t) => !t.spec.missing).map(toothMesh);

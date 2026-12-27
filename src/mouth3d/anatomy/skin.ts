import { clamp, gauss, lerp, noise, smooth, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Actions } from '../pose/actions';
import type { Mandible } from '../pose/mandible';
import type { Mouth3D } from '../schema';
import type { LipRig } from './lip-rig';
import type { LipMeshes } from './lips';
import { vis } from '../vis';
import { cleftX } from './lip-rig';

/** Surface de la face au repos (z en fonction de x, y), mm, et limites de la pièce de peau : fournies par l'hôte (tête rotative) ou par défaut. */
export interface FaceSurface { readonly z: (x: number, y: number) => number; readonly top: number; readonly bottom: number; readonly halfW: number; readonly relief: number; /** Part suivie par la mandibule ; absente : `jawWeight` (gros plan). */ readonly weight?: (x: number, y: number, z: number) => number }
export const defaultSurface = (halfW = 76): FaceSurface => ({ z: (x, y) => -2.4 - (x * x) / 78 - Math.max(0, y - 20) ** 2 / 90 - Math.max(0, -y - 14) ** 2 / 520, top: -66, bottom: 68, halfW, relief: 1 });

/** Part d'un tissu au repos qui suit la mandibule : nulle au-dessus de la fente, pleine sur le menton, atténuée sur les joues et vers l'arrière. */
export const jawWeight = (x: number, y: number, z = 0): number => smooth((y + 3) / 14) * (1 - 0.55 * smooth((Math.abs(x) - 18) / 24)) * smooth((z + 56) / 44);

/**
 * TÊTE ENTIÈRE : tout ce qui est SOUS la ligne commissure → condyle suit la mandibule d'un bloc (la rotation réduit d'elle-même le déplacement près de l'articulation).
 * Atténuer en x ou en z laissait le menton pendre seul et ouvrait une encoche entre la mâchoire et le cou.
 */
export const mandibleWeight = (x: number, y: number, z = 0): number => {
  const line = lerp(0, -22, clamp((-z - 12) / 80, 0, 1)), below = smooth((y - line + 3) / lerp(14, 30, clamp((-z - 12) / 60, 0, 1)));
  return below * smooth((z + 112) / 30) * (1 - 0.25 * smooth((Math.abs(x) - 40) / 24) * (1 - smooth((y - 4) / 16)));
};

const distSeg = (x: number, y: number, P: readonly (readonly [number, number])[]): { d: number; t: number } => {
  let d = Infinity, t = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1]!, [bx, by] = P[i]!, dx = bx - ax, dy = by - ay, u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1), e = Math.hypot(x - ax - u * dx, y - ay - u * dy);
    if (e < d) { d = e; t = (i - 1 + u) / (P.length - 1); }
  }
  return { d, t };
};

/** MASSÉTER : saillie (mm) à l'angle de la mâchoire, volume propre + contraction au serrage. Partagée par la pièce de peau et la tête hôte. */
export const masseterSwell = (q: Mouth3D, x: number, y: number, z = -55): number =>
  (3 * (q.cheeks.masseter - 0.3) + 3.5 * q.jaw.clench * (0.35 + q.cheeks.masseter)) * gauss(Math.abs(x), 46, 11) * gauss(y, 8, 15) * gauss(z, -55, 34);

/** Reliefs péri-oraux (déplacement vers l'avant, mm) et assombrissement des plis, en coordonnées AU REPOS. */
export function perioral(q: Mouth3D, A: Actions, rig: LipRig, restBorder: { top: number; bottom: number }): (x: number, y: number) => { dz: number; dy: number; occ: number } {
  const C = q.cheeks, M = A.m, hw = rig.halfW;
  const Vp = vis(q, 'philtrum'), Vn = vis(q, 'nasolabial'), Vm = vis(q, 'mentolabial'), Vc = vis(q, 'cleft'), Vk = vis(q, 'commissure');
  const Cl = q.lips.cleft, cx = cleftX(q.lips), depth = q.lips.cornerDepth - 0.5;
  return (x, y) => {
    const i = x < 0 ? 0 : 1, sx = i ? 1 : -1, ax = Math.abs(x), asym = 1 + C.asymmetry * sx * 0.7;
    const sm = A.smile[i], sn = A.sneer[i], fr = A.frown[i];
    let dz = 0, occ = 1;
    // Philtrum : deux crêtes, une gouttière, qui s'éteignent sous le nez.
    const ph = C.philtrum * Vp.geo * smooth((restBorder.top + 1 - y) / 2) * smooth((y + 20) / 5);
    dz += ph * (0.85 * gauss(ax, 4.4, 1.7) - 0.8 * gauss(x, 0, 2.5)); occ -= 0.07 * ph * Vp.light * gauss(x, 0, 2.5);
    // Sillon nasogénien : de l'aile du nez vers l'extérieur de la commissure, renflement de la joue en dehors.
    const nl = Vn.geo * clamp((C.nasolabial + 0.85 * sm + 0.9 * sn) * asym, 0, 2), f = distSeg(ax, y, [[15, -19], [hw + 3, -11], [hw + 7.5, -1], [hw + 8, 8 - 3 * sm]]), fade = 1 - smooth((f.t - 0.72) / 0.28);
    const outer = distSeg(ax - 4.5, y + 1.5, [[15, -19], [hw + 3, -11], [hw + 7.5, -1], [hw + 8, 8]]);
    dz += nl * fade * (-1.1 * gauss(f.d, 0, 1.7) + 1.1 * gauss(outer.d, 0, 4.2)); occ -= 0.11 * nl * fade * Vn.light * gauss(f.d, 0, 1.5);
    // Sillon mentolabial et coussinet du menton.
    const ml = Vm.geo * C.mentolabial * (1 + 0.6 * M.mentalis), yml = restBorder.bottom + 4.8 - 2.2 * (ax / hw) ** 2;
    dz += -2.1 * ml * gauss(y - yml, 0, 2.6) * gauss(x, 0, hw * 0.72); occ -= 0.12 * ml * Vm.light * gauss(y - yml, 0, 2) * gauss(x, 0, hw * 0.6);
    // Menton : coussinet, avancé ou fuyant.
    dz += (3.2 + 4.6 * C.chin) * gauss(x, 0, 14) * gauss(y, restBorder.bottom + 17, 8.5);
    if (M.mentalis > 0) { const chin = gauss(x, 0, 13) * gauss(y, restBorder.bottom + 13, 7.5), pit = noise(x / 2.3, y / 2.3, 5); dz += M.mentalis * chin * (2 - 3.2 * smooth((0.55 - pit) * 3)); occ -= 0.2 * M.mentalis * chin * smooth((0.55 - pit) * 3); }
    // Joues : pommette (grand zygomatique), gonflement, creusement, graisse.
    const cheek = gauss(ax, hw + 13, 12) * gauss(y, -2, 15);
    dz += 3.6 * sm * gauss(ax, hw + 8, 10) * gauss(y, -15, 9) + (8 * q.cheeks.puff - 5.5 * q.cheeks.hollow + 2.4 * (C.fat - 0.5)) * cheek * asym;
    dz += 3 * q.cheeks.puff * gauss(x, 0, hw) * gauss(y, restBorder.top - 5, 7); occ -= 0.14 * q.cheeks.hollow * cheek;
    // Joue tendue bouche grande ouverte et plaquée par le buccinateur ; masséter à l'angle.
    dz += -(2 * smooth((q.jaw.open - 0.35) / 0.65) + 3.5 * M.buccinator) * cheek + masseterSwell(q, x, y);
    // Coussinet graisseux de la pommette : le grand zygomatique le TIRE vers le haut et le dehors (la peau glisse, pas seulement le relief).
    const dy = -3.2 * sm * (0.6 + 0.8 * C.fat) * gauss(ax, hw + 11, 9) * gauss(y, -5, 11);
    // Fossette, pli « de marionnette », couronne de l'orbiculaire en moue.
    const cy = rig.cornerY[i], dim = gauss(Math.hypot(ax - hw - 4.5, y - cy), 0, 1.9) * C.dimple * (0.35 + 0.65 * sm);
    dz -= 2.3 * dim; occ -= 0.24 * dim;
    const mar = distSeg(ax, y, [[hw + 0.5, cy + 1], [hw + 2, cy + 9], [hw, cy + 17]]);
    dz -= 1.4 * fr * gauss(mar.d, 0, 1.7) * (1 - mar.t); occ -= 0.14 * fr * gauss(mar.d, 0, 1.5) * (1 - mar.t);
    // Rides rayonnantes : à peine marquées sur une peau jeune, profondes avec l'âge (sillons nasogéniens et labiaux en témoignent).
    const furrow = clamp(0.12 + 0.7 * q.cheeks.nasolabial + 0.45 * q.lips.furrows - 0.1, 0.1, 1);
    if (M.pucker + M.press > 0) { const ring = gauss(Math.hypot(x / (hw + 5), y / 15), 1, 0.3), rays = Math.sin(Math.atan2(y, x) * 26) * (M.pucker ** 2 * 0.32 + M.press ** 2 * 0.18) * furrow; dz += ring * (1.8 * M.pucker + rays); occ -= 0.08 * ring * Math.max(0, -rays); }
    // Commissures creusées ou effacées.
    const kd = Vk.geo * depth * gauss(Math.hypot(ax - hw - 0.8, y - cy), 0, 2);
    dz -= 3 * kd; occ -= 0.4 * kd * Vk.light;
    // Fente labiale : cicatrice en léger relief de la lèvre à la narine, bordée de deux creux.
    if (Cl.amount > 0 && Vc.geo > 0) {
      const top = restBorder.top + 1, t = clamp((top - y) / Math.max(1, top + 19), 0, 1), lx = cx * (1 - 0.25 * t), along = smooth((top + 2 - y) / 3) * smooth((y + 21) / 3);
      const k = Cl.scar * Math.min(1, Cl.amount * 2) * along * Vc.geo;
      dz += k * (0.75 * gauss(x, lx, 0.8) - 0.35 * gauss(Math.abs(x - lx), 1.8, 0.7)); occ -= 0.16 * k * Vc.ink * gauss(Math.abs(x - lx), 1.3, 0.55);
    }
    return { dz, dy, occ };
  };
}

const NT = 36;
/**
 * Pièce de peau péri-orale : anneaux tendus de la jonction du vermillon (bord interne, exactement celui des lèvres) jusqu'à une ellipse posée sur la surface hôte.
 * Étanche par construction. `posed` = lèvres de la pose ; `rest` = lèvres mâchoire close (repère des reliefs et des poids mandibulaires).
 */
export function skinMesh(q: Mouth3D, A: Actions, rig: LipRig, posed: LipMeshes, rest: LipMeshes, J: Mandible, S: FaceSurface): { mesh: Mesh; outer: V3[] } {
  const loop = (l: LipMeshes): V3[] => [...l.border.upper, ...l.border.lower.slice(1, -1).reverse()];
  const P = loop(posed), R = loop(rest), mid = rest.border.upper.length >> 1;
  const top = rest.border.upper[mid]!.y, bottom = rest.border.lower[mid]!.y, yMid = (top + bottom) / 2;
  const fx = perioral(q, A, rig, { top, bottom });
  const rx = Math.max(S.halfW, rig.halfW + 10), up = yMid - S.top, dn = S.bottom - yMid;
  const weight = S.weight ?? jawWeight, move = (x: number, y: number, z: number): V3 => J.move(v(x, y, z), weight(x, y, z));
  const rows: Vert[][] = Array.from({ length: NT + 1 }, () => []);
  const outer: V3[] = [];
  P.forEach((p, k) => {
    const r = R[k]!, th = Math.atan2((r.y - yMid) / Math.max(1, (bottom - top) / 2), r.x / rig.halfW), ox = rx * Math.cos(th), oy = yMid + Math.sin(th) * (Math.sin(th) < 0 ? up : dn);
    const d0 = move(r.x, r.y, r.z), off = { x: p.x - d0.x, y: p.y - d0.y, z: p.z - d0.z };
    for (let i = 0; i <= NT; i++) {
      const t = (i / NT) ** 1.6, x = lerp(r.x, ox, t), y = lerp(r.y, oy, t), stick = 1 - smooth(t / 0.55);
      const f = fx(x, y), w = smooth(t / 0.14) * (1 - smooth((t - 0.72) / 0.28));
      const zr = S.z(x, y) + (r.z - S.z(r.x, r.y)) * stick + f.dz * w * S.relief;
      const m = move(x, y + f.dy * w, zr), s = 1 - smooth(t / 0.55);
      rows[i]!.push({ p: v(m.x + off.x * s, m.y + off.y * s, m.z + off.z * s), u: k / P.length, v: t, occ: 1 - (1 - f.occ) * w });
    }
    outer.push(rows[NT]![k]!.p);
  });
  return { mesh: grid('skin', MAT.skin, rows, (i, j) => { const p = rows[i]![j]!.p; return v(p.x * 0.4, p.y * 0.7, p.z - 30); }, { wrap: true }), outer };
}

import { clamp, gauss, lerp, smooth, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Mandible } from '../pose/mandible';
import type { Arch } from './arch';
import type { LipRig } from './lip-rig';
import type { LipMeshes } from './lips';

/**
 * Sac buccal : part des deux fonds de vestibule (bord exact des muqueuses : aucune fuite possible), se gonfle pour envelopper les arcades
 * (joues internes) et se referme sur l'oropharynx. L'occlusion croît avec la profondeur.
 */
export function cavityMesh(rig: LipRig, lips: LipMeshes, J: Mandible): Mesh {
  const loop = [...lips.root.upper, ...lips.root.lower.slice(1, -1).reverse()], nU = lips.root.upper.length;
  const back = J.move(v(0, 10, -68), 0.5), N = 14;
  const rows: Vert[][] = Array.from({ length: N + 1 }, (_, r) => {
    const t = r / N, bulge = Math.sin(Math.PI * Math.min(1, t * 1.04)) ** 0.55;
    return loop.map((p, k) => {
      const s = clamp(p.x / rig.halfW, -1, 1), sg = k < nU ? -1 : 1, dy = sg * Math.sqrt(Math.max(0, 1 - s * s));
      // Les joues passent À L'EXTÉRIEUR des arcades : la paroi s'écarte d'abord (derrière la peau), puis ne converge qu'au-delà des molaires.
      // (Se resserrer tout de suite la faisait traverser la denture : en 3/4, la moitié éloignée de la langue et des dents disparaissait.)
      const cheek = s * Math.abs(s) ** 0.35 * 36, wide = lerp(p.x, cheek, smooth((t - 0.04) / 0.4));
      const x = lerp(wide, back.x + 9 * s, smooth((t - 0.62) / 0.38));
      const y = lerp(p.y, back.y + 6 * dy, smooth(t)) + (sg < 0 ? 11 : 13) * bulge * dy;
      const z = lerp(p.z, back.z, t ** 1.1) - (1.5 + 5 * Math.abs(s) ** 3) * bulge;
      return { p: v(x, y, z), u: k / loop.length, v: t, occ: lerp(0.66, 0.12, smooth(t * 1.45)) };
    });
  });
  // Fond : dernier anneau resserré sur un point.
  rows.push(rows[N]!.map((q) => ({ ...q, p: v(back.x, back.y, back.z - 3), occ: 0.02 })));
  // Les normales regardent VERS L'INTÉRIEUR du sac : la référence « extérieure » est au-delà de la paroi.
  return grid('cavity', MAT.cavity, rows, (i, j) => { const p = rows[i]![j]!.p; return v(p.x * 1.6, p.y * 1.6, p.z - 25); }, { wrap: true });
}

/** Palais : voûte tendue de la face linguale de l'arcade supérieure à la ligne médiane, raphé et rugosités lisibles au rendu (u, v) ; puis luette. */
export function palateMeshes(A: Arch): Mesh[] {
  const NI = 40, NJ = 9, lo = A.reach[0], hi = A.reach[1];
  const rows: Vert[][] = Array.from({ length: NJ + 1 }, (_, j) => Array.from({ length: NI + 1 }, (_, i) => {
    const arc = lerp(lo, hi, i / NI), f = A.at(arc), t = j / NJ, inner = 6;
    const ax = f.p.x - f.n.x * inner, az = f.p.z - f.n.z * inner, mz = Math.min(az - 9, -48) - 4 * Math.abs(i / NI - 0.5);
    const s = Math.sin((Math.PI / 2) * t);
    // Voûte dure qui monte, puis voile qui redescend vers la luette.
    return { p: v(ax * (1 - t), -7.5 - 10.5 * Math.sin(Math.PI * t * 0.82) + 7 * t ** 4, lerp(az, mz, s)), u: i / NI, v: t, occ: 0.8 - 0.42 * t - 0.1 * gauss(i / NI, 0.5, 0.5) * t };
  }));
  // Luette : courte, à bout ARRONDI, haute dans le voile — visible seulement bouche grande ouverte.
  const uv: Vert[][] = Array.from({ length: 9 }, (_, i) => Array.from({ length: 12 }, (_, j) => {
    const t = i / 8, b = (j / 12) * 2 * Math.PI, r = t < 0.7 ? 1.7 + 0.9 * t : 2.33 * Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2));
    return { p: v(r * Math.cos(b), -12 + t * 9, -55 + r * Math.sin(b)), u: j / 12, v: t, occ: 0.5 };
  }));
  return [grid('palate', MAT.palate, rows, () => v(0, -45, -25)), grid('uvula', MAT.palate, uv, (i) => v(0, -12 + (i / 8) * 9, -55), { wrap: true })];
}

/** Plancher buccal sous la langue, porté par la mandibule. */
export function floorMesh(A: Arch, J: Mandible): Mesh {
  const NI = 30, NJ = 6, lo = A.reach[0], hi = A.reach[1];
  const rows: Vert[][] = Array.from({ length: NJ + 1 }, (_, j) => Array.from({ length: NI + 1 }, (_, i) => {
    const f = A.at(lerp(lo, hi, i / NI)), t = j / NJ, ax = f.p.x - f.n.x * 4, az = f.p.z - f.n.z * 4;
    const p: V3 = v(ax * (1 - t * 0.9), lerp(15, 21, Math.sin((Math.PI / 2) * t)), lerp(az, -40, t * 0.8));
    return { p: J.move(p), u: i / NI, v: t, occ: 0.7 - 0.35 * t };
  }));
  return grid('floor', MAT.cavity, rows, () => J.move(v(0, 60, -25)));
}

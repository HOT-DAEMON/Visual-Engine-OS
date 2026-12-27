import { clamp, gauss, lerp, v } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Mouth3D } from '../schema';

/**
 * ISTHME DU GOSIER, ce qu'on voit en disant « ah » : voile du palais (mobile), luette, deux paires de piliers (palato-glosses devant,
 * palato-pharyngiens derrière), amygdales dans leur loge et paroi postérieure du pharynx. `velum` 0 = abaissé (voyelles nasales, m, n), 1 = relevé.
 */
const velumEdgeY = (P: Mouth3D['palate']): number => lerp(4.5, -5.5, P.velum);

export function pharynxMeshes(P: Mouth3D['palate']): Mesh[] {
  const edge = velumEdgeY(P), out: Mesh[] = [];
  // ARCS du gosier : une MEMBRANE continue (voile en haut, pilier sur les côtés) percée de l'isthme ; son bord roulé accroche la lumière.
  // Devant : palato-glosse, large. Derrière : palato-pharyngien, plus étroit — on l'aperçoit entre les premiers.
  const arc = (name: string, W: number, top: number, z: number, spread: number): Mesh => {
    const NI = 44, K = [[-1.6, 0, 0.62], [1.5, 0.07, 1], [1.9, 0.18, 0.95], [0, 0.36, 0.7], [1, 0.68, 0.66], [7, 1, 0.45]] as const;
    const rows: Vert[][] = K.map(([dz, t, occ]) => Array.from({ length: NI + 1 }, (_, i) => {
      const a = (i / NI) * Math.PI, c = -Math.cos(a), h = Math.sin(a), side = Math.abs(c);
      // Bord de l'isthme : deux arceaux de part et d'autre de la luette, piliers qui s'évasent vers la base de la langue.
      const xi = W * Math.sign(c) * side ** 0.72, yi = 32 - (32 - top) * h ** 0.38 - 1.8 * gauss(side, 0.42, 0.24) + 1.2 * gauss(side, 0, 0.12);
      return { p: v(lerp(xi, c * (W + spread), t), lerp(yi, 32 - 48 * h ** 0.55, t), z - 5 * h * (1 - t) + dz), u: i / NI, v: t, occ: occ * (0.55 + 0.45 * h ** 0.4) };
    }));
    return grid(name, MAT.palate, rows, (i, j) => { const p = rows[i]![j]!.p; return v(p.x, p.y, p.z - 20); });
  };
  out.push(arc('fauces-front', 16.5, edge, -55, 13), arc('fauces-back', 11.5, edge + 1.5, -66, 10));
  // Luette : bout ARRONDI, pend au milieu du bord libre.
  const len = 5 + 8 * P.uvula, uv: Vert[][] = Array.from({ length: 9 }, (_, i) => Array.from({ length: 12 }, (_, j) => {
    const t = i / 8, b = (j / 12) * 2 * Math.PI, r = (1.3 + 1.2 * P.uvula) * (t < 0.65 ? 0.72 + 0.43 * t : Math.sqrt(Math.max(0.0001, 1 - ((t - 0.65) / 0.35) ** 2)));
    return { p: v(r * Math.cos(b), edge - 2.2 + t * len, -59.5 + r * Math.sin(b)), u: j / 12, v: t, occ: 0.9 };
  }));
  out.push(grid('uvula', MAT.palate, uv, (i) => v(0, edge - 2.2 + (i / 8) * len, -59.5), { wrap: true }));
  // Amygdales : capitonnées, dans la loge entre les deux piliers ; absentes sous 0,05.
  if (P.tonsils > 0.05) for (const s of [-1, 1]) {
    const R = 2.5 + 5 * P.tonsils, c = v(s * (16.5 - 3.5 * P.tonsils), 8, -58);
    const rows: Vert[][] = Array.from({ length: 9 }, (_, i) => Array.from({ length: 14 }, (_, j) => {
      const a = (i / 8) * Math.PI, b = (j / 14) * 2 * Math.PI, k = R * (1 + 0.09 * Math.sin(5 * a) * Math.cos(4 * b));
      return { p: v(c.x + 0.62 * k * Math.sin(a) * Math.cos(b), c.y - k * Math.cos(a), c.z + 0.9 * k * Math.sin(a) * Math.sin(b)), u: j / 14, v: i / 8, occ: 0.72 };
    }));
    out.push(grid(`tonsil-${s < 0 ? 'l' : 'r'}`, MAT.palate, rows, () => c, { wrap: true }));
  }
  // Paroi postérieure : légèrement bombée, s'assombrit vers le haut (nasopharynx) et le bas (larynx).
  const wall: Vert[][] = Array.from({ length: 9 }, (_, j) => Array.from({ length: 13 }, (_, i) => {
    const u = (i / 12) * 2 - 1, t = j / 8;
    return { p: v(u * 21, lerp(-13, 34, t), -73 + 7 * u * u - 1.5 * gauss(u, 0, 0.35)), u: i / 12, v: t, occ: clamp(0.56 - 1.1 * (t - 0.45) ** 2, 0.12, 0.6) };
  }));
  out.push(grid('pharynx', MAT.palate, wall, (i, j) => { const p = wall[i]![j]!.p; return v(p.x, p.y, p.z - 20); }));
  return out;
}

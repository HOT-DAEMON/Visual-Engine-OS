import { sectionAt, surfaceZ } from '../sections';
import type { HeadTurnSpec, V3 } from '../types';
import { noseVolume } from './mesh';

/** MESURES sur le maillage du nez volumétrique (pures), lues par `verify.ts` et par les tests qui injectent des défauts. */
export interface Topology { readonly holes: number; readonly nonManifold: number; readonly parts: number }

/** Arêtes de bord AU-DESSUS de la peau (trous visibles), arêtes partagées par plus de deux faces, et nombre de morceaux de plus de 0,5 % des faces. */
export function topology(P: readonly V3[], T: readonly (readonly [number, number, number])[], raised: (p: V3) => number): Topology {
  const use = new Map<number, number>(), n = P.length, parent = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]!]!; i = parent[i]!; } return i; };
  for (const t of T) for (let e = 0; e < 3; e++) { const a = t[e]!, b = t[(e + 1) % 3]!, k = a < b ? a * n + b : b * n + a; use.set(k, (use.get(k) ?? 0) + 1); parent[find(a)] = find(b); }
  let holes = 0, nonManifold = 0;
  for (const [k, c] of use) { if (c > 2) nonManifold++; else if (c === 1) { const a = Math.floor(k / n), b = k - a * n; if (raised(P[a]!) > 0.0015 && raised(P[b]!) > 0.0015) holes++; } }
  const size = new Map<number, number>(); for (const t of T) { const r = find(t[0]); size.set(r, (size.get(r) ?? 0) + 1); }
  return { holes, nonManifold, parts: [...size.values()].filter((c) => c > T.length * 0.005).length };
}

export interface VolumeMetrics {
  readonly topo: Topology;
  /** Écart maximal (U) entre la ligne médiane du maillage et le profil du crâne, au-dessus de la pointe. */
  readonly profileGap: number; readonly tipGap: number;
  /** Plus petite hauteur au-dessus de la peau d'un sommet de cavité (≤ 0 : la peau du visage apparaîtrait dans la narine). */
  readonly cavityFloor: number; readonly cavityCount: readonly [number, number]; readonly septum: number; readonly cavityOuter: number;
  /** Demi-emprise de face du relief (U). */
  readonly halfWidth: number;
}

/**
 * Distance (U) du point (y, z) à la polyligne du profil (nœuds `[y, z, …]`). Un écart en z à y fixé n'est pas une distance : sur un ressaut presque horizontal (racine d'une ensellure,
 * supra-pointe) une tolérance de moins d'un voxel en y devient un écart en z de plusieurs fois plus (pente 7 : 0,0014 U en y = 0,0101 U en z).
 */
export function distToProfile(k: readonly (readonly number[])[], y: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < k.length; i++) {
    const ay = k[i]![0]!, az = k[i]![1]!, dy = k[i + 1]![0]! - ay, dz = k[i + 1]![1]! - az, t = Math.max(0, Math.min(1, ((y - ay) * dy + (z - az) * dz) / (dy * dy + dz * dz || 1)));
    best = Math.min(best, Math.hypot(y - (ay + dy * t), z - (az + dz * t)));
  }
  return best;
}

export function volumeMetrics(spec: HeadTurnSpec): VolumeMetrics {
  const { mesh, field } = noseVolume(spec), r = spec.nose.regions!, up = (p: V3): number => p.z - field.face(p.x, p.y);
  let cavityFloor = Infinity, l = 0, rr = 0, innerL = -Infinity, innerR = Infinity, cavityOuter = 0, halfWidth = 0, tipZ = -Infinity;
  const mid = new Map<number, { y: number; z: number }>(), y0 = spec.nose.rootY + 0.07, y1 = field.anchors.tip.y - Math.max(0.035, 1.15 * field.anchors.tipHalf), step = 0.008, k = r.knots;
  mesh.P.forEach((p, i) => {
    const cav = mesh.UV![i]![0]; tipZ = Math.max(tipZ, p.z);
    if (up(p) > 0.006) halfWidth = Math.max(halfWidth, Math.abs(p.x));
    if (cav > 0.45) { cavityFloor = Math.min(cavityFloor, up(p)); cavityOuter = Math.max(cavityOuter, Math.abs(p.x)); const mx = field.anchors.columella[2].x; if (p.x < mx) { l++; innerL = Math.max(innerL, p.x); } else { rr++; innerR = Math.min(innerR, p.x); } }
    // sommet le plus AVANCÉ de chaque tranche de hauteur (les sommets derrière, sous la peau, ne sont pas la surface) ; son écart est lu NORMALEMENT au profil
    if (p.y >= y0 && p.y <= y1 && Math.abs(p.x - field.anchors.ridgeX(p.y)) < 0.005) { const b = Math.round((p.y - y0) / step), q = mid.get(b); if (!q || p.z > q.z) mid.set(b, { y: p.y, z: p.z }); }
  });
  let profileGap = 0; for (const q of mid.values()) profileGap = Math.max(profileGap, distToProfile(k, q.y, q.z));
  return { topo: topology(mesh.P, mesh.T, up), profileGap, tipGap: Math.abs(tipZ - spec.nose.tipZ), cavityFloor, cavityCount: [l, rr], septum: innerR - innerL, cavityOuter, halfWidth };
}

/** Débordement (U) du nez hors du contour de la joue au lacet donné (côté x < 0, symétrisé pour les deux ailes). */
export function volumeOverflow(spec: HeadTurnSpec, yawDeg: number): number {
  const { mesh, field } = noseVolume(spec), a = (yawDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), edge = new Map<number, number>();
  const cheek = (y: number): number => {
    const k = Math.round(y / 0.004); let v = edge.get(k);
    if (v === undefined) { const sec = sectionAt(spec, k * 0.004); v = Infinity; for (let i = 0; i <= 40; i++) { const x = -sec.a * (i / 40); v = Math.min(v, x * c - surfaceZ(sec, x, true) * s); } edge.set(k, v); }
    return v;
  };
  let out = 0;
  const front = Math.max(...field.anchors.wings.map((g) => g.c.z + g.ez));   // au-delà : c'est le lobule, dont la saillie hors de la joue à 30° est voulue
  for (const p of mesh.P) {
    if (p.y < field.anchors.wings[0]!.c.y - 0.02 || Math.abs(p.x) < field.anchors.tipHalf || p.z > front) continue;
    out = Math.max(out, cheek(p.y) - (-Math.abs(p.x) * c - p.z * s));
  }
  return out;
}

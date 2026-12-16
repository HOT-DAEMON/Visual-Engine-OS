import type { V3 } from '../types';

/** PRIMITIVES de distance signée (négative à l'intérieur), pures. */
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** Union lisse (congé de rayon k) ; `smax` = intersection lisse. */
export const smin = (a: number, b: number, k: number): number => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); };
export const smax = (a: number, b: number, k: number): number => -smin(-a, -b, k);

/** Ellipsoïde à axes alignés (approximation bornée d'Inigo Quilez : k0·(k0−1)/k1). */
export function sdEllipsoid(x: number, y: number, z: number, rx: number, ry: number, rz: number): number {
  const a = x / rx, b = y / ry, c = z / rz, k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt((a * a) / (rx * rx) + (b * b) / (ry * ry) + (c * c) / (rz * rz));
  return k1 > 1e-12 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
}
/**
 * Cône arrondi à section ELLIPTIQUE : rayon latéral ra→rb (axe x), étiré de `k` d'avant en arrière (perpendiculairement à l'axe, dans le plan sagittal y-z).
 * Distance approchée, rendue 1-lipschitzienne par le facteur min(1, k).
 */
export function sdCapsuleAP(px: number, py: number, pz: number, a: V3, b: V3, ra: number, rb: number, k: number): number {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, qx = px - a.x, qy = py - a.y, qz = pz - a.z;
  const t = clamp((qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1), dx = qx - bx * t, dy = qy - by * t, dz = qz - bz * t;
  const ln = Math.hypot(by, bz) || 1, ny = bz / ln, nz = -by / ln, qn = dy * ny + dz * nz;
  const lat2 = dx * dx + dy * dy + dz * dz - qn * qn;
  return (Math.sqrt(Math.max(0, lat2) + (qn / k) ** 2) - (ra + (rb - ra) * t)) * Math.min(1, k);
}
/** Cône arrondi le long d'un segment a→b, rayon ra→rb (approximation suffisante pour des rayons proches). */
export function sdCapsule(px: number, py: number, pz: number, a: V3, b: V3, ra: number, rb: number): number {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, qx = px - a.x, qy = py - a.y, qz = pz - a.z;
  const t = clamp((qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1), dx = qx - bx * t, dy = qy - by * t, dz = qz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}

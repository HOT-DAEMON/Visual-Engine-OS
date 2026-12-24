/** Mathématiques du moteur de bouche volumétrique. Repère bouche, en MILLIMÈTRES : x vers la droite de l'image, y vers le BAS, z vers l'AVANT ; origine au stomion au repos. */
export interface V3 { x: number; y: number; z: number }
export const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
export const add = (a: V3, b: V3): V3 => v(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub = (a: V3, b: V3): V3 => v(a.x - b.x, a.y - b.y, a.z - b.z);
export const mul = (a: V3, k: number): V3 => v(a.x * k, a.y * k, a.z * k);
export const mix3 = (a: V3, b: V3, t: number): V3 => v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
export const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: V3, b: V3): V3 => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const len = (a: V3): number => Math.hypot(a.x, a.y, a.z);
export const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
export const gauss = (x: number, m: number, s: number): number => Math.exp(-(((x - m) / s) ** 2));
export const rad = (d: number): number => (d * Math.PI) / 180;

/** Bruit de valeur 2D déterministe (0–1). */
export function noise(x: number, y: number, seed = 1): number {
  const h = (i: number, j: number): number => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const i = Math.floor(x), j = Math.floor(y), fx = smooth(x - i), fy = smooth(y - j);
  return lerp(lerp(h(i, j), h(i + 1, j), fx), lerp(h(i, j + 1), h(i + 1, j + 1), fx), fy);
}

/** Catmull-Rom sur des nœuds 2D (ou 3D aplatis) : `t` ∈ [0, 1] sur toute la chaîne. */
export function spline(P: readonly V3[], t: number): V3 {
  const n = P.length - 1, u = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i;
  const a = P[Math.max(0, i - 1)] as V3, b = P[i] as V3, c = P[i + 1] as V3, d = P[Math.min(n, i + 2)] as V3, f2 = f * f, f3 = f2 * f;
  const k = (p0: number, p1: number, p2: number, p3: number): number => 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (3 * p1 - p0 - 3 * p2 + p3) * f3);
  return v(k(a.x, b.x, c.x, d.x), k(a.y, b.y, c.y, d.y), k(a.z, b.z, c.z, d.z));
}

/** Orientation de vue : roulis (Z), puis lacet (Y), puis tangage (X) — même convention que `head-turntable/math.ts`. */
export interface Pose3 { yaw: number; pitch: number; roll: number }
export function orient(p: V3, q: Pose3): V3 {
  const r = rad(q.roll), a = rad(q.yaw), b = rad(q.pitch), cr = Math.cos(r), sr = Math.sin(r), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const x = p.x * cr - p.y * sr, y = p.x * sr + p.y * cr, x1 = x * ca - p.z * sa, z1 = x * sa + p.z * ca;
  return v(x1, y * cb - z1 * sb, y * sb + z1 * cb);
}
/** Inverse de `orient` : exprime une direction de la caméra (la gravité) dans le repère de la tête. */
export function unorient(c: V3, q: Pose3): V3 {
  const r = rad(q.roll), a = rad(q.yaw), b = rad(q.pitch), cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(r), sr = Math.sin(r);
  const y = c.y * cb + c.z * sb, z1 = -c.y * sb + c.z * cb, x = c.x * ca + z1 * sa, z = -c.x * sa + z1 * ca;
  return v(x * cr + y * sr, -x * sr + y * cr, z);
}

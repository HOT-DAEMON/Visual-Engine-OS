/** BRUIT DÉTERMINISTE (aucun `Math.random`) : mêmes graines ⇒ mêmes marques d'une image à l'autre, d'une vue à l'autre. */
export function hash(a: number, b = 0, c = 0, d = 0): number {
  let h = 2166136261 ^ Math.imul(a | 0, 374761393);
  h = Math.imul(h ^ (b | 0), 668265263); h = Math.imul(h ^ (c | 0), 2246822519); h = Math.imul(h ^ (d | 0), 3266489917);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
export const strHash = (s: string): number => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, x: number): number => { const t = clamp01((x - a) / (b - a || 1e-9)); return t * t * (3 - 2 * t); };
const fade = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** Bruit de valeur 3D lissé, dans [-1, 1]. Aucune fermeture locale : cette fonction est appelée des millions de fois par portrait. */
export function noise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const a = hash(xi, yi, zi, seed), b = hash(xi + 1, yi, zi, seed), c = hash(xi, yi + 1, zi, seed), d = hash(xi + 1, yi + 1, zi, seed);
  const near = a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v;
  if (w === 0) return 2 * near - 1;
  const e = hash(xi, yi, zi + 1, seed), f = hash(xi + 1, yi, zi + 1, seed), g = hash(xi, yi + 1, zi + 1, seed), h = hash(xi + 1, yi + 1, zi + 1, seed);
  const far = e + (f - e) * u + (g + (h - g) * u - e - (f - e) * u) * v;
  return 2 * (near + (far - near) * w) - 1;
}
export function fbm(x: number, y: number, z: number, seed: number, octaves = 3): number {
  let a = 0.5, f = 1, s = 0, n = 0;
  for (let i = 0; i < octaves; i++) { s += a * noise3(x * f, y * f, z, seed + i * 17); n += a; a *= 0.55; f *= 2.03; }
  return s / n;
}

export interface Cell { readonly d1: number; readonly d2: number; readonly id: number; readonly dx: number; readonly dy: number }
/** Cellules (Worley 2D) : distances aux deux germes les plus proches, pour pores, écailles, réseaux. */
export function cells(x: number, y: number, seed: number): Cell {
  const xi = Math.floor(x), yi = Math.floor(y);
  let d1 = 9, d2 = 9, id = 0, dx = 0, dy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, px = cx + 0.1 + 0.8 * hash(cx, cy, seed, 1), py = cy + 0.1 + 0.8 * hash(cx, cy, seed, 2), d = Math.hypot(x - px, y - py);
    if (d < d1) { d2 = d1; d1 = d; id = hash(cx, cy, seed, 3); dx = x - px; dy = y - py; } else if (d < d2) d2 = d;
  }
  return { d1, d2, id, dx, dy };
}

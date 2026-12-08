import type { Ribbon } from '../ribbon';

/**
 * OUTILS COMMUNS des familles de boucles (couronne, touffes jumelles…). Tout est écrit dans le repère de tête normalisé (s, t) des descripteurs
 * (s = abscisse depuis l'axe du visage, t = 0 au sommet du crâne, 1 au menton ; unité = hauteur de tête), puis converti en (u, v) du profil par `toUVOf`.
 * Rien ici n'est propre à une coupe : une famille fournit son cadre (axe, sommet), ses anneaux et ses plages ; le kit fournit les primitives.
 */
export type P2 = readonly [number, number];
export type UV = (s: number, t: number) => readonly [number, number];
export interface Frame { readonly axisU: number; readonly crownV: number }

export const lerp = (a: number, b: number, x: number): number => a + (b - a) * x;
export const clamp = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
export const toUVOf = (f: Frame): UV => (s, t) => [f.axisU + s, f.crownV + t];

/** Point dans un anneau (règle pair-impair). */
export const inside = (ring: readonly P2[], p: P2): boolean => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i] as P2; const b = ring[j] as P2; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** Distance d'un point au bord d'un anneau (garde les boucles dans la masse avec une marge). */
export const edgeDist = (ring: readonly P2[], p: P2): number => { let d = Infinity; for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; const vx = b[0] - a[0]; const vy = b[1] - a[1]; const L = vx * vx + vy * vy || 1e-9; const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L)); d = Math.min(d, Math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy)); } return d; };
/** Abscisses des croisements d'un anneau avec la droite t = const, triées. */
export function crossings(ring: readonly P2[], t: number): number[] {
  const xs: number[] = [];
  for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; if ((a[1] - t) * (b[1] - t) > 0 || a[1] === b[1]) continue; xs.push(a[0] + ((t - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
  return xs.sort((p, q) => p - q);
}

/** Spirale d'Archimède (rayon décroissant) à largeur décroissante : une boucle. `shade` décale le gris (lumière, creux entre deux festons). */
export function spiral(id: number, uv: UV, c: P2, r: number, turns: number, dir: 1 | -1, a0: number, shade = 0): Ribbon {
  const n = Math.max(10, Math.round(turns * 18)); const pts: [number, number, number][] = []; const gray: number[] = [];
  for (let i = 0; i <= n; i++) { const f = i / n; const rr = r * (1 - 0.82 * f); const a = a0 + dir * f * turns * Math.PI * 2; const [u, v] = uv(c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)); pts.push([r4(u), r4(v), r4(Math.max(0.005, 0.026 * (1 - 0.7 * f) * (r / 0.04) ** 0.5))]); gray.push(Math.round(clamp(lerp(55, 150, f) + shade, 25, 215))); }
  return { id, role: 'hair', p: pts, g: gray };
}

/** Boucle PENDANTE (ringlet) : hélice amortie qui descend de (s0, t0) sur `len`, plus fine et plus claire vers la pointe. Sa largeur d'oscillation `amp` se resserre de moitié. */
export function ringlet(id: number, uv: UV, s0: number, t0: number, len: number, amp: number, turns: number, phase: number, shade = 0): Ribbon {
  const n = Math.max(16, Math.round(turns * 14)); const pts: [number, number, number][] = []; const gray: number[] = [];
  for (let i = 0; i <= n; i++) { const f = i / n; const [u, v] = uv(s0 + amp * Math.sin(phase + f * turns * Math.PI * 2) * (1 - 0.55 * f), t0 + len * f); pts.push([r4(u), r4(v), r4(lerp(0.03, 0.009, f))]); gray.push(Math.round(clamp(lerp(60, 150, f) + shade, 25, 215))); }
  return { id, role: 'hair', p: pts, g: gray };
}

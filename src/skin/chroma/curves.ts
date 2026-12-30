import { sOf, tOf } from './chart';
import { hash, noise3 } from './noise';

/** COURBES ANATOMIQUES en millimètres de peau : rides, vaisseaux, cicatrices, larmes. `w` = demi-largeur, `d` = profondeur / force. */
export interface Curve { readonly pts: readonly (readonly [number, number])[]; readonly w: number; readonly d: number; readonly box: readonly [number, number, number, number] }
export function curve(pts: readonly (readonly [number, number])[], w: number, d: number): Curve {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), m = w * 3;
  return { pts, w, d, box: [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m] };
}
/** Distance au trait et abscisse (0 … 1) du point le plus proche ; `null` loin de la boîte. */
export function near(c: Curve, s: number, t: number): { d: number; u: number } | null {
  if (s < c.box[0] || t < c.box[1] || s > c.box[2] || t > c.box[3]) return null;
  let best = Infinity, u = 0;
  const n = c.pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = c.pts[i]!, [bx, by] = c.pts[i + 1]!, vx = bx - ax, vy = by - ay;
    const k = Math.max(0, Math.min(1, ((s - ax) * vx + (t - ay) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(s - ax - k * vx, t - ay - k * vy);
    if (d < best) { best = d; u = (i + k) / n; }
  }
  return { d: best, u };
}
/** Courbe lissée par un arc quadratique entre trois points anatomiques (θ, v), avec ondulation naturelle. */
export function arc(a: readonly [number, number], m: readonly [number, number], b: readonly [number, number], w: number, d: number, wobble: number, seed: number, n = 14): Curve {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = (k: 0 | 1): number => (1 - u) * (1 - u) * a[k] + 2 * u * (1 - u) * (2 * m[k] - (a[k] + b[k]) / 2) + u * u * b[k];
    pts.push([sOf(q(0)) + wobble * noise3(u * 5, seed, 0, 11), tOf(q(1)) + wobble * noise3(u * 5, seed, 1, 12)]);
  }
  return curve(pts, w, d);
}

/** Lignes de rides par ensemble anatomique (symétriques sauf bruit) ; directions = plis d'expression (perpendiculaires aux fibres musculaires). */
export function wrinkleCurves(set: string, seed: number): Curve[] {
  const out: Curve[] = [];
  const both = (f: (s: 1 | -1) => Curve): void => { out.push(f(-1), f(1)); };
  if (set === 'forehead') [0.195, 0.245, 0.292].forEach((v, i) => out.push(arc([-34, v + 0.008], [0, v - 0.006 + 0.004 * i], [34, v + 0.008], 0.9, 1 - 0.18 * i, 2.2, seed + i, 24)));
  if (set === 'glabella') both((s) => arc([s * 4.2, 0.325], [s * 3.4, 0.355], [s * 4.6, 0.39], 0.75, 1, 0.6, seed + s));
  if (set === 'crowsFeet') for (const [i, dv] of [-0.03, 0.002, 0.034].entries()) both((s) => arc([s * 37, 0.443 + dv * 0.4], [s * 43, 0.445 + dv * 0.75], [s * 49, 0.446 + dv * 1.25], 0.6, i === 1 ? 1 : 0.75, 0.5, seed + i * 3 + s));
  if (set === 'underEye') both((s) => arc([s * 13, 0.482], [s * 23, 0.502], [s * 35, 0.482], 0.65, 0.8, 0.5, seed + s));
  if (set === 'nasolabial') both((s) => arc([s * 12.5, 0.61], [s * 21, 0.675], [s * 22.5, 0.775], 1.9, 1, 0.5, seed + s));
  if (set === 'marionette') both((s) => arc([s * 21, 0.785], [s * 22, 0.835], [s * 25, 0.885], 1, 0.85, 0.6, seed + s));
  if (set === 'perioral') for (let i = -3; i <= 3; i++) if (i !== 0) out.push(arc([i * 3.6, 0.688], [i * 3.9, 0.706], [i * 4.3, 0.724], 0.4, 0.6, 0.4, seed + i));
  if (set === 'neckRings') [1.17, 1.28].forEach((v, i) => out.push(arc([-42, v - 0.03], [0, v + 0.015], [42, v - 0.03], 1.1, 0.9 - 0.2 * i, 2, seed + i, 24)));
  return out;
}

/** Télangiectasies : arborescences qui partent des ailes du nez et des pommettes (marche aléatoire ramifiée, déterministe). */
export function vesselTrees(amount: number, seed: number): Curve[] {
  const out: Curve[] = [], roots: readonly (readonly [number, number, number])[] = [[13, 0.61, -0.2], [-13, 0.61, 3.3], [30, 0.575, 0.3], [-30, 0.575, 2.8], [3, 0.57, 1.2], [-4, 0.555, 1.9], [44, 0.56, 0.9], [-44, 0.56, 2.2], [24, 0.625, -0.6], [-24, 0.625, 3.7]];
  const grow = (s: number, t: number, a: number, len: number, w: number, depth: number, k: number): void => {
    const pts: [number, number][] = [[s, t]];
    for (let i = 0; i < 5; i++) { a += (hash(seed, k, i, depth) - 0.5) * 1.5; s += Math.cos(a) * len; t += Math.sin(a) * len; pts.push([s, t]); if (depth > 0 && i % 2 === 1) grow(s, t, a + (hash(seed, k, i, 9) < 0.5 ? -0.9 : 0.9), len * 0.6, w * 0.7, depth - 1, k * 7 + i + 1); }
    out.push(curve(pts, w, 1));
  };
  const n = Math.round(roots.length * Math.min(1, amount * 1.2));
  for (let i = 0; i < n; i++) grow(sOf(roots[i]![0]), tOf(roots[i]![1]), roots[i]![2], 1.4 + 1.1 * amount, 0.18 + 0.14 * amount, 2, i + 1);
  return out;
}

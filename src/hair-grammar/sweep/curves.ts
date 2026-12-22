import type { P2 } from '../puff/kit';

/** Primitives de surface de la famille « nappe balayée » : Béziers échantillonnées et LENTILLES (deux bouts en pointe, donc aucun bout carré possible). */
export type Cubic = readonly [P2, P2, P2, P2];
export const bez = (c: Cubic, u: number): P2 => {
  const v = 1 - u; const a = v * v * v; const b = 3 * v * v * u; const d = 3 * v * u * u; const e = u * u * u;
  return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
};
export const sample = (c: Cubic, n = 18): P2[] => Array.from({ length: n + 1 }, (_, i) => bez(c, i / n));
/** Enchaîne des cubiques sans doubler les points de raccord. */
export const chain = (...cs: readonly Cubic[]): P2[] => cs.flatMap((c, i) => sample(c).slice(i ? 1 : 0));
const normal = (c: Cubic, u: number): P2 => {
  const a = bez(c, Math.max(0, u - 0.01)); const b = bez(c, Math.min(1, u + 0.01)); const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / m, (b[0] - a[0]) / m];
};
/** Lentille le long d'une épine : largeur `w · sin(πu^skew)^0.9`, nulle aux deux bouts ; `skew` < 1 déplace le ventre vers la racine. */
export function lens(c: Cubic, w: number, skew = 0.8, n = 22): P2[] {
  const L: P2[] = []; const R: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; const p = bez(c, u); const q = normal(c, u); const h = (w / 2) * Math.max(0, Math.sin(Math.PI * u ** skew)) ** 0.9;
    L.push([p[0] + q[0] * h, p[1] + q[1] * h]); R.push([p[0] - q[0] * h, p[1] - q[1] * h]);
  }
  return [...L, ...R.slice(1, -1).reverse()];
}
/** Décalage d'un anneau vers l'intérieur de `d` (normales aux sommets) : laisse un liseré d'encre autour de la nappe. `d` fonction du point = épaisseur de trait VARIABLE (passe 48). */
export function inset(ring: readonly P2[], d: number | ((p: P2) => number)): P2[] {
  let area = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; area += a[0] * b[1] - b[0] * a[1]; }
  const k = area > 0 ? 1 : -1;
  return ring.map((p, i) => {
    const a = ring[(i - 1 + ring.length) % ring.length] as P2; const b = ring[(i + 1) % ring.length] as P2; const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const e = typeof d === 'number' ? d : d(p);
    return [p[0] - (k * e * (b[1] - a[1])) / m, p[1] + (k * e * (b[0] - a[0])) / m] as P2;
  });
}

/** Pointe EN CROCHET entre `a` (ventre, qui bombe vers l'extérieur) et `b` (côté vers lequel la pointe se recourbe). La pointe est bornée strictement entre les deux abscisses : les deux bords ne se recoupent pas. */
export function hookTip(a: P2, tip: P2, b: P2, d: 1 | -1): { path: P2[]; tip: P2 } {
  const lo = a[0] + d * 0.035; const hi = b[0] - d * 0.016;
  const s = d > 0 ? Math.max(Math.min(tip[0], hi), Math.min(lo, hi)) : Math.min(Math.max(tip[0], hi), Math.max(lo, hi)); const t: P2 = [s, tip[1]];
  const reach = Math.min(0.055, Math.abs(s - a[0]) * 0.8);
  const path = chain([a, [a[0] + d * 0.006, a[1] + (t[1] - a[1]) * 0.62], [s - d * reach, t[1] + 0.006], t], [t, [s - d * reach * 0.2, t[1] - 0.045], [b[0] - d * 0.006, t[1] + (b[1] - t[1]) * 0.55], b]);
  return { path, tip: t };
}

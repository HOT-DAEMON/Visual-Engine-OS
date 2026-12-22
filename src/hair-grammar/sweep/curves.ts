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
/** Bande de reflet « déchirée » (réf. 05) : bord haut lisse le long de l'épine, bord bas en dents anguleuses INÉGALES qui descendent avec le flux. */
export function torn(c: Cubic, w: number, teeth: number, g: () => number): { ring: P2[]; depths: number[] } {
  const top: P2[] = []; const low: P2[] = []; const depths: number[] = [];
  const taper = (u: number): number => Math.max(0, Math.sin(Math.PI * u)) ** 0.6;
  for (let i = 0; i <= 24; i++) { const u = i / 24; const p = bez(c, u); top.push([p[0], p[1] - 0.22 * w * taper(u)]); }
  for (let i = 0; i < teeth; i++) {
    const a = (i + 0.15 + 0.2 * g()) / teeth; const b = (i + 0.65 + 0.3 * g()) / teeth; const d = w * (0.35 + 0.95 * g()) * taper(b);
    const pa = bez(c, Math.min(1, a)); const pb = bez(c, Math.min(1, b)); depths.push(d);
    low.push([pa[0], pa[1] + 0.12 * w * taper(a)], [pb[0], pb[1] + d]);
  }
  return { ring: [...top, ...low.reverse()], depths };
}
/** Décalage d'un anneau vers l'intérieur de `d` (normales aux sommets) : laisse un liseré d'encre autour de la nappe. */
export function inset(ring: readonly P2[], d: number): P2[] {
  let area = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i] as P2; const b = ring[(i + 1) % ring.length] as P2; area += a[0] * b[1] - b[0] * a[1]; }
  const k = area > 0 ? 1 : -1;
  return ring.map((p, i) => {
    const a = ring[(i - 1 + ring.length) % ring.length] as P2; const b = ring[(i + 1) % ring.length] as P2; const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (k * d * (b[1] - a[1])) / m, p[1] + (k * d * (b[0] - a[0])) / m] as P2;
  });
}

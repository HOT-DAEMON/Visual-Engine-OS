import type { P2 } from '../../puff/kit';

/** Sommet en cours de découpe : position dessinée (s, t) et valeurs portées (position projetée, orientation, lumière). */
export type Vert = readonly number[];

/** Découpe de Sutherland-Hodgman d'un polygone par le demi-espace `f ≥ 0` (valeurs interpolées sur les arêtes). */
export function clipBy(poly: readonly Vert[], f: (v: Vert) => number): Vert[] {
  const out: Vert[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!; const fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const k = fa / (fa - fb); out.push(a.map((x, j) => x + k * (b[j]! - x))); }
  }
  return out;
}

/** Anneau allégé (Douglas-Peucker) : la forme ne bouge pas de plus de `tol`, le calcul est bien plus court. */
function simplify(r: readonly P2[], tol: number): P2[] {
  const keep = new Uint8Array(r.length); const mid = r.length >> 1; keep[0] = keep[mid] = keep[r.length - 1] = 1;
  const todo: [number, number][] = [[0, mid], [mid, r.length - 1]];
  while (todo.length) {
    const [i, j] = todo.pop()!; const a = r[i]!, b = r[j]!; const dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy); let far = -1, best = tol;
    for (let k = i + 1; k < j; k++) { const p = r[k]!; const d = m < 1e-9 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / m; if (d > best) { best = d; far = k; } }
    if (far >= 0) { keep[far] = 1; todo.push([i, far], [far, j]); }
  }
  return r.filter((_, i) => keep[i]);
}

/**
 * Morceaux CONVEXES d'un anneau dessiné, assez petits pour que la surface cachée les courbe sans corde visible : bandes horizontales coupées à chaque sommet (trapèzes, règle « non nul »), puis colonnes de pas `step`.
 * Une découpe directe d'un contour concave laissait des ponts d'aire nulle en travers du visage, que le trait d'encre rendait visibles.
 */
export function cells(source: readonly P2[], step: number): P2[][] {
  const out: P2[][] = []; if (source.length < 3) return out;
  const ring = simplify(source, 0.0012);
  const all = ring.map((p) => p[1]); const lo = Math.min(...all), hi = Math.max(...all);
  const ys = [...all]; for (let j = Math.ceil(lo / step); j * step < hi; j++) ys.push(j * step);
  ys.sort((a, b) => a - b);
  const edges = ring.map((a, i) => [a, ring[(i + 1) % ring.length]!] as const).filter(([a, b]) => a[1] !== b[1]);
  let y0 = ys[0]!;
  for (const y1 of ys) {
    if (y1 - y0 < 0.0025) continue;
    const mid = (y0 + y1) / 2;
    const hit = edges.filter(([a, b]) => (a[1] - mid) * (b[1] - mid) < 0).map(([a, b]) => {
      const x = (y: number): number => a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
      return { m: x(mid), top: x(y0), low: x(y1), w: b[1] > a[1] ? 1 : -1 };
    }).sort((p, q) => p.m - q.m);
    let wind = 0; let from = hit[0];
    for (const e of hit) {
      if (wind === 0) from = e;
      wind += e.w;
      if (wind !== 0) continue;
      const l = from!, r = e; const quad: Vert[] = [[l.top, y0], [r.top, y0], [r.low, y1], [l.low, y1]];
      const x0 = Math.min(l.top, l.low), x1 = Math.max(r.top, r.low);
      for (let i = Math.floor(x0 / step); i * step < x1; i++) {
        const c = clipBy(clipBy(quad, (v) => v[0]! - i * step), (v) => (i + 1) * step - v[0]!);
        if (c.length >= 3) out.push(c.map((v) => [v[0]!, v[1]!] as P2));
      }
    }
    y0 = y1;
  }
  return out;
}

/**
 * SOUDURE des morceaux voisins : deux arêtes parcourues en sens inverse s'annulent, il ne reste que les contours. Le nombre d'enroulement est le même partout, donc l'image est la même,
 * en bien plus léger et sans filets entre morceaux.
 */
export function weld(polys: readonly (readonly P2[])[]): P2[][] {
  const ids = new Map<number, number>(); const pts: P2[] = [];
  const id = (p: P2): number => { const k = (Math.round(p[0] * 2000) + 1e5) * 1e6 + Math.round(p[1] * 2000) + 1e5; let i = ids.get(k); if (i === undefined) { i = pts.length; ids.set(k, i); pts.push(p); } return i; };
  const out: Map<number, number>[] = [];
  const bump = (a: number, b: number, n: number): void => { const m = (out[a] ??= new Map()); const v = (m.get(b) ?? 0) + n; if (v) m.set(b, v); else m.delete(b); };
  for (const poly of polys) {
    const v = poly.map(id);
    for (let i = 0; i < v.length; i++) { const a = v[i]!, b = v[(i + 1) % v.length]!; if (a === b) continue; if (out[b]?.get(a)) bump(b, a, -1); else bump(a, b, 1); }
  }
  const loops: P2[][] = [];
  out.forEach((m, start) => {
    while (m.size) {
      const loop: P2[] = [pts[start]!]; let at = start;
      for (;;) { const next = out[at]?.keys().next().value; if (next === undefined) break; bump(at, next, -1); if (next === start) break; loop.push(pts[next]!); at = next; }
      if (loop.length >= 3) loops.push(loop);
    }
  });
  return loops;
}

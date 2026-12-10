import type { Vec } from '../../geometry/eye/primitives';

/**
 * Supprime les boucles d'un polygone fermé : à chaque croisement franc de deux arêtes, la PLUS PETITE des deux boucles est remplacée par le point
 * de croisement. Le contour reste celui d'origine partout ailleurs. Chaque passe retire au moins un sommet : l'arrêt est garanti.
 */
export function deloop(poly: readonly Vec[]): Vec[] {
  let q = poly.filter((p, i) => { const n = poly[(i + 1) % poly.length] as Vec; return Math.hypot(n.x - p.x, n.y - p.y) > 1e-6; });
  const side = (a: Vec, b: Vec, c: Vec): number => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  for (let pass = 0; pass < poly.length; pass++) {
    let cut: Vec[] | null = null;
    search: for (let i = 0; i < q.length; i++) {
      for (let j = i + 2; j < q.length; j++) {
        if (i === 0 && j === q.length - 1) continue;
        const a = q[i]!, b = q[(i + 1) % q.length]!, c = q[j]!, d = q[(j + 1) % q.length]!;
        const s1 = side(a, b, c), s2 = side(a, b, d), s3 = side(c, d, a), s4 = side(c, d, b);
        if (s1 * s2 >= -1e-6 || s3 * s4 >= -1e-6) continue;
        const t = s3 / (s3 - s4);
        const x: Vec = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        cut = j - i <= q.length / 2 ? [...q.slice(0, i + 1), x, ...q.slice(j + 1)] : [x, ...q.slice(i + 1, j + 1)];
        break search;
      }
    }
    if (!cut) return q;
    q = cut;
  }
  return q;
}

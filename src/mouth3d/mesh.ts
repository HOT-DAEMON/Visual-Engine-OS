import { add, cross, mul, norm, sub, v, type V3 } from './math';

/** Matières : décident couleur, brillance et humidité au rendu. */
export const MAT = { skin: 1, vermilion: 2, mucosa: 3, enamel: 4, gum: 5, tongue: 6, palate: 7, cavity: 8, saliva: 9 } as const;
export type Mat = (typeof MAT)[keyof typeof MAT];

export interface Vert { p: V3; u: number; v: number; occ: number }
export interface Mesh {
  readonly name: string; readonly mat: Mat;
  P: V3[]; N: V3[]; readonly UV: [number, number][]; readonly occ: number[]; readonly T: [number, number, number][];
  /** Numéro de dent (FDI) ou 0 ; teinte propre éventuelle. */
  readonly tag: number; readonly tint: string | null;
}

/** Nappe réglée `rows[i][j]` ; normales = produit des tangentes, orientées à l'opposé de `inside(i, j)`. */
export function grid(name: string, mat: Mat, rows: Vert[][], inside: (i: number, j: number) => V3, o: { wrap?: boolean; tag?: number; tint?: string | null } = {}): Mesh {
  const ni = rows.length, nj = rows[0]!.length, wrap = o.wrap ?? false;
  const flat = rows.flat(), P = flat.map((q) => q.p), N: V3[] = [], T: [number, number, number][] = [];
  const at = (i: number, j: number): number => i * nj + (wrap ? (j + nj) % nj : Math.max(0, Math.min(nj - 1, j)));
  const ic = (i: number): number => Math.max(0, Math.min(ni - 1, i));
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const q = P[at(i, j)]!, du = sub(P[at(i, j + 1)]!, P[at(i, j - 1)]!), dv = sub(P[at(ic(i + 1), j)]!, P[at(ic(i - 1), j)]!);
    let n = norm(cross(du, dv));
    const out = sub(q, inside(i, j));
    // Point dégénéré (pointe de fuseau : commissure, pôle) : la normale est la direction sortante.
    if (n.x === 0 && n.y === 0 && n.z === 0) n = norm(out);
    else if (n.x * out.x + n.y * out.y + n.z * out.z < 0) n = v(-n.x, -n.y, -n.z);
    N.push(n);
  }
  for (let i = 0; i + 1 < ni; i++) for (let j = 0; j < (wrap ? nj : nj - 1); j++) T.push([at(i, j), at(i, j + 1), at(i + 1, j)], [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]);
  return { name, mat, P, N, T, UV: flat.map((q) => [q.u, q.v]), occ: flat.map((q) => q.occ), tag: o.tag ?? 0, tint: o.tint ?? null };
}

/** Tube à rayon variable le long d'une polyligne (filaments et gouttes de salive). */
export function tube(name: string, path: V3[], radius: (t: number) => number, o: { mat?: Mat; sides?: number } = {}): Mesh {
  const sides = o.sides ?? 9, rows: Vert[][] = path.map((p, i) => {
    const t = i / (path.length - 1), tg = norm(sub(path[Math.min(path.length - 1, i + 1)]!, path[Math.max(0, i - 1)]!));
    const a = norm(cross(tg, Math.abs(tg.z) < 0.9 ? v(0, 0, 1) : v(1, 0, 0))), b = norm(cross(tg, a)), r = radius(t);
    return Array.from({ length: sides }, (_, j) => { const f = (j / sides) * 2 * Math.PI; return { p: add(p, add(mul(a, r * Math.cos(f)), mul(b, r * Math.sin(f)))), u: j / sides, v: t, occ: 1 }; });
  });
  return grid(name, o.mat ?? MAT.saliva, rows, (i) => path[i]!, { wrap: true });
}

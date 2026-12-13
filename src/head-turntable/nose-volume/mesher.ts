/**
 * POLYGONISATION d'un champ de distance par TÉTRAÈDRES MARCHANTS (6 par cube) : surface fermée par construction (chaque arête partagée par deux triangles),
 * sans table de cas. Recherche en bande étroite : un bloc dont le centre est loin de la surface n'est pas échantillonné finement. Pur, déterministe.
 */
export interface Iso { readonly P: number[]; readonly T: [number, number, number][] }
const TETS = [[0, 5, 1, 6], [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6]] as const;
const CORNER = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] as const;
const BLOCK = 4;

export function marchTetrahedra(f: (x: number, y: number, z: number) => number, box: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }, h: number): Iso {
  const nx = Math.ceil((box.x1 - box.x0) / h) + 1, ny = Math.ceil((box.y1 - box.y0) / h) + 1, nz = Math.ceil((box.z1 - box.z0) / h) + 1;
  const val = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number): number => (k * ny + j) * nx + i;
  const X = (i: number): number => box.x0 + i * h, Y = (j: number): number => box.y0 + j * h, Z = (k: number): number => box.z0 + k * h;
  const margin = BLOCK * h * 1.9;   // rayon du bloc × facteur de Lipschitz (congés et ellipsoïdes approchés ≤ 1,9)
  for (let bk = 0; bk < nz; bk += BLOCK) for (let bj = 0; bj < ny; bj += BLOCK) for (let bi = 0; bi < nx; bi += BLOCK) {
    const c = f(X(bi + BLOCK / 2), Y(bj + BLOCK / 2), Z(bk + BLOCK / 2)), far = Math.abs(c) > margin;
    for (let k = bk; k < Math.min(nz, bk + BLOCK); k++) for (let j = bj; j < Math.min(ny, bj + BLOCK); j++) for (let i = bi; i < Math.min(nx, bi + BLOCK); i++) {
      const border = i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1;
      const d = border ? Math.max(h, far ? c : f(X(i), Y(j), Z(k))) : far ? c : f(X(i), Y(j), Z(k));
      val[id(i, j, k)] = d === 0 ? 1e-9 : d;
    }
  }
  const P: number[] = [], T: [number, number, number][] = [], edges = new Map<number, number>(), total = nx * ny * nz;
  const vert = (a: number, b: number): number => {
    const key = a < b ? a * total + b : b * total + a; let v = edges.get(key);
    if (v !== undefined) return v;
    const t = val[a]! / (val[a]! - val[b]!), at = (n: number): [number, number, number] => [X(n % nx), Y(((n / nx) | 0) % ny), Z((n / (nx * ny)) | 0)];
    const p = at(a), q = at(b); v = P.length / 3; P.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); edges.set(key, v);
    return v;
  };
  const n = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { const o = CORNER[c]!; n[c] = id(i + o[0], j + o[1], k + o[2]); if (val[n[c]!]! < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    for (const tet of TETS) {
      const v = [n[tet[0]]!, n[tet[1]]!, n[tet[2]]!, n[tet[3]]!], in_ = v.filter((q) => val[q]! < 0), out = v.filter((q) => val[q]! >= 0);
      if (!in_.length || !out.length) continue;
      if (in_.length === 1) T.push([vert(in_[0]!, out[0]!), vert(in_[0]!, out[1]!), vert(in_[0]!, out[2]!)]);
      else if (out.length === 1) T.push([vert(out[0]!, in_[0]!), vert(out[0]!, in_[1]!), vert(out[0]!, in_[2]!)]);
      else { const a = vert(in_[0]!, out[0]!), b = vert(in_[0]!, out[1]!), c = vert(in_[1]!, out[1]!), d = vert(in_[1]!, out[0]!); T.push([a, b, c], [a, c, d]); }
    }
  }
  return { P, T };
}

/** Grille EXACTE et lâche du champ (pas `h`), lue en trilinéaire : sert aux rayons d'ombre propre (rapide, sans palier de bloc). Positif hors de la boîte. */
export function sampledField(f: (x: number, y: number, z: number) => number, box: { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }, h: number): (x: number, y: number, z: number) => number {
  const nx = Math.ceil((box.x1 - box.x0) / h) + 1, ny = Math.ceil((box.y1 - box.y0) / h) + 1, nz = Math.ceil((box.z1 - box.z0) / h) + 1, val = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[(k * ny + j) * nx + i] = f(box.x0 + i * h, box.y0 + j * h, box.z0 + k * h);
  return (x, y, z) => {
    const a = (x - box.x0) / h, b = (y - box.y0) / h, c = (z - box.z0) / h, i = Math.floor(a), j = Math.floor(b), k = Math.floor(c);
    if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return 1;
    const u = a - i, v = b - j, w = c - k, q = (k * ny + j) * nx + i, mix = (s: number, t: number, r: number): number => s + (t - s) * r, row = (o: number): number => mix(val[o]!, val[o + 1]!, u);
    return mix(mix(row(q), row(q + nx), v), mix(row(q + nx * ny), row(q + nx * ny + nx), v), w);
  };
}

import type { V3 } from '../math';
import type { Mesh } from '../mesh';

/** Tampon géométrique : profondeur (mm, grand = proche), maillage (indice + 1), normale caméra, position bouche, (u, v), occlusion cuite. */
export interface GB { readonly w: number; readonly h: number; readonly depth: Float32Array; readonly id: Int16Array; readonly N: Float32Array; readonly P: Float32Array; readonly uv: Float32Array; readonly occ: Float32Array }
export interface Camera {
  /** Point bouche → (x, y) en pixels et z = profondeur en mm ; `iw` = 1 / w en perspective (absent : orthographique). */
  readonly project: (p: V3) => V3 & { readonly iw?: number };
  /** Pixel + profondeur → point en repère caméra (lu par la carte d'ombres). Absent : projection orthographique centrée sur `project(0)`. */
  readonly unproject?: (x: number, y: number, depth: number) => V3;
  /** Direction bouche → caméra. */
  readonly dir: (n: V3) => V3;
}

/** `gate(i)` : masque écran imposé au maillage `i` (les pixels hors masque sont ignorés, ce qui est derrière reste visible). */
export function rasterize(meshes: readonly Mesh[], cam: Camera, w: number, h: number, gate?: (i: number) => Int16Array | null): GB {
  const n = w * h;
  const g: GB = { w, h, depth: new Float32Array(n).fill(-Infinity), id: new Int16Array(n), N: new Float32Array(n * 3), P: new Float32Array(n * 3), uv: new Float32Array(n * 2), occ: new Float32Array(n) };
  meshes.forEach((m, mi) => {
    const S = m.P.map(cam.project), N = m.N.map(cam.dir), mask = gate?.(mi) ?? null;
    for (const [i0, i1, i2] of m.T) {
      const a = S[i0]!, b = S[i1]!, c = S[i2]!;
      const den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
      if (!(Math.abs(den) > 1e-9)) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))), x1 = Math.min(w - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
      const y0 = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))), y1 = Math.min(h - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const qx = x + 0.5, qy = y + 0.5;
        const l0 = ((b.y - c.y) * (qx - c.x) + (c.x - b.x) * (qy - c.y)) / den, l1 = ((c.y - a.y) * (qx - c.x) + (a.x - c.x) * (qy - c.y)) / den, l2 = 1 - l0 - l1;
        if (l0 < -1e-6 || l1 < -1e-6 || l2 < -1e-6) continue;
        // Perspective : les attributs varient linéairement dans l'espace, pas dans l'image — poids corrigés par 1/w.
        let m0 = l0, m1 = l1, m2 = l2;
        if (a.iw !== undefined) { const q0 = l0 * a.iw, q1 = l1 * b.iw!, q2 = l2 * c.iw!, s = q0 + q1 + q2; m0 = q0 / s; m1 = q1 / s; m2 = q2 / s; }
        const z = m0 * a.z + m1 * b.z + m2 * c.z, k = y * w + x;
        if (z <= g.depth[k]! || (mask !== null && !mask[k])) continue;
        g.depth[k] = z; g.id[k] = mi + 1;
        const na = N[i0]!, nb = N[i1]!, nc = N[i2]!, pa = m.P[i0]!, pb = m.P[i1]!, pc = m.P[i2]!, ua = m.UV[i0]!, ub = m.UV[i1]!, uc = m.UV[i2]!;
        g.N[3 * k] = m0 * na.x + m1 * nb.x + m2 * nc.x; g.N[3 * k + 1] = m0 * na.y + m1 * nb.y + m2 * nc.y; g.N[3 * k + 2] = m0 * na.z + m1 * nb.z + m2 * nc.z;
        g.P[3 * k] = m0 * pa.x + m1 * pb.x + m2 * pc.x; g.P[3 * k + 1] = m0 * pa.y + m1 * pb.y + m2 * pc.y; g.P[3 * k + 2] = m0 * pa.z + m1 * pb.z + m2 * pc.z;
        g.uv[2 * k] = m0 * ua[0] + m1 * ub[0] + m2 * uc[0]; g.uv[2 * k + 1] = m0 * ua[1] + m1 * ub[1] + m2 * uc[1];
        g.occ[k] = m0 * m.occ[i0]! + m1 * m.occ[i1]! + m2 * m.occ[i2]!;
      }
    }
  });
  return g;
}

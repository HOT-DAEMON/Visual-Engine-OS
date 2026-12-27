import { clamp, lerp, noise, spline, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Mouth3D } from '../schema';
import type { Arch, Placed } from './arch';

const NS = 150, NR = 26;
export interface GumSample { readonly arc: number; readonly margin: number; readonly front: number; readonly tooth: Placed; /** Bosse radiculaire sous la gencive attachée (0–1). */ readonly root: number }

/**
 * Feston gingival à l'abscisse d'arc `a` : collet de la dent voisine + recouvrement, papille qui monte entre deux dents (moyenne pondérée des deux dents,
 * donc continue) ; dent absente : crête édentée plate. `margin` est une ordonnée ; `front` la face vestibulaire contre laquelle s'applique le bord.
 */
export function gumAt(G: Mouth3D['gums'], A: Arch, a: number): GumSample {
  const dir = A.upper ? 1 : -1;
  const scallop = clamp(G.scallop + 0.7 * (0.5 - G.thickness), 0, 1);
  let sw = 0, m = 0, f = 0, root = 0, best = A.teeth[0]!, bd = Infinity;
  for (const t of A.teeth) {
    const q = (a - t.arc) / (t.w / 2), aq = Math.abs(q);
    if (aq < bd) { bd = aq; best = t; }
    if (aq > 2.6) continue;
    const w = Math.exp(-((q / 0.95) ** 6)) + 1e-9, qc = Math.min(1, aq), yc = t.edgeY - dir * t.h;
    const rec = clamp(G.recession + t.spec.recession, 0, 1), cover = t.h * (0.05 + 0.09 * G.margin - 0.3 * rec) * (1 + 0.8 * G.irregularity * (noise(t.fdi, 3, 11) - 0.5));
    const pap = t.h * 0.3 * G.papilla * (1 + 0.6 * G.papillaAsym * t.side * (q > 0 ? 1 : -0.3)) * (1 - 0.6 * rec);
    const y = t.spec.missing ? yc + dir * t.h * 0.16 : yc + dir * (cover + pap * qc ** (1.6 + 2.4 * scallop));
    if (!t.spec.missing) root = Math.max(root, Math.exp(-((q / 0.55) ** 2)) * (t.pos === 3 ? 1.5 : 1));
    const front = (t.t * 0.84) / 2 + (t.spec.missing ? -0.8 : 0) + t.spec.buccal * 0.6 - 0.7 * qc ** 3;
    sw += w; m += w * y; f += w * front;
  }
  return { arc: a, margin: m / sw, front: f / sw, tooth: best, root };
}

/** Gencive d'une arcade : bord marginal roulé, gencive attachée, fond de vestibule ; la face linguale ferme le volume. */
export function gumMesh(G: Mouth3D['gums'], A: Arch): Mesh {
  const dir = A.upper ? 1 : -1, rows: Vert[][] = [], centres: V3[] = [];
  const lo = A.reach[0] - 1.5, hi = A.reach[1] + 1.5;
  for (let i = 0; i <= NS; i++) {
    const s = gumAt(G, A, lerp(lo, hi, i / NS)), fr = A.at(s.arc), T = s.tooth.t / 2, swell = 1 + 0.9 * G.inflammation;
    const at = (b: number, depth: number, occ: number): { p: V3; occ: number } => ({ p: v(fr.p.x + fr.n.x * b, s.margin - dir * depth, fr.p.z + fr.n.z * b), occ });
    const roll = (0.25 + 0.75 * G.margin) * swell * (0.55 + 0.9 * G.thickness), sul = 1 - 0.45 * G.sulcus, emin = 1.15 * s.root * (1 - G.thickness) * (1 - 0.6 * G.inflammation);
    const K = [
      at(-T - 0.3, G.attached + 3, 0.5), at(-T * 0.75, 0.5, 0.65), at(0, 1.1, 0.4),
      at(s.front + 0.12, 0, sul), at(s.front + 0.35 + roll * 0.55, 0.75, 0.95), at(s.front + 0.45 + roll * 0.25, 1.9, 0.9),
      // Sillon gingival LIBRE : une vraie gorge sépare le bourrelet marginal de la gencive attachée.
      at(s.front + 0.45 - 0.7 * G.sulcus, 2.8, 1 - 0.3 * G.sulcus),
      at(s.front + 0.75 + emin, 2.2 + G.attached * 0.6, 1), at(s.front - 0.4, G.attached + 3.4, 0.7), at(s.front - 3.2, G.attached + 5.5, 0.45),
    ];
    const pts = K.map((k) => k.p);
    rows.push(Array.from({ length: NR + 1 }, (_, r) => {
      const t = r / NR, p = spline(pts, t), k = Math.min(K.length - 2, Math.floor(t * (K.length - 1)));
      return { p, u: i / NS, v: t, occ: lerp(K[k]!.occ, K[k + 1]!.occ, t * (K.length - 1) - k) };
    }));
    centres.push(v(fr.p.x, s.margin - dir * (G.attached * 0.6 + 2), fr.p.z));
  }
  return grid(A.upper ? 'gum-upper' : 'gum-lower', MAT.gum, rows, (i) => centres[i]!);
}

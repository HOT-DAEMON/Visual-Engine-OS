import { spline, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { LipRig, LipStation } from './lip-rig';

export const LIP_NS = 80;
const NV = 16, NM = 8;
/** Abscisses resserrées vers les commissures (la pointe doit rester lisse). */
export const stations = (): number[] => Array.from({ length: LIP_NS + 1 }, (_, i) => { const t = (2 * i) / LIP_NS - 1; return 0.35 * t + 0.65 * Math.sin((Math.PI / 2) * t); });

/**
 * Section sagittale d'une lèvre : jonction peau–vermillon (liseré), corps bombé, sommet, bord de contact, muqueuse humide, fond de vestibule.
 * `dir` = −1 pour la supérieure (elle s'étend vers le haut), +1 pour l'inférieure. Les reliefs s'annulent avec l'épaisseur (commissures en pointe).
 */
function section(c: LipStation, upper: boolean): { out: V3[]; inn: V3[] } {
  const dir = upper ? -1 : 1, T = upper ? c.tU : c.tL, y = upper ? c.yU : c.yL, z = upper ? c.zU : c.zL;
  const Tc = Math.min(1, T / 6) ** 0.7, P = (upper ? c.pU : c.pL) * Tc, ev = c.ev;
  const at = (dy: number, dz: number): V3 => v(c.x, y + dir * dy, z + dz);
  const A = at(T * (1 + 0.1 * ev), -1.1 * Tc);
  const out = upper
    ? [A, at(0.72 * T, 0.66 * P + 0.3 * ev), at(0.44 * T, 0.98 * P + 1.1 * ev * Tc), at(0.16 * T, 0.95 * P + 0.9 * ev * Tc), at(0, 0.46 * P)]
    : [A, at(0.79 * T, 0.68 * P - 0.2 * ev), at(0.5 * T, 1.05 * P + 0.9 * ev * Tc), at(0.19 * T, 1.0 * P + 1.2 * ev * Tc), at(0, 0.5 * P)];
  const inn = [out[4]!, at(0.06 * T, -3.2 * Tc), at(0.45 * T + 0.3 * Tc, -5.4 * Tc), at(0.8 * T + 0.5 * Tc, -6.6 * Tc)];
  return { out, inn };
}

export interface LipMeshes { readonly meshes: Mesh[]; /** Bords de contact (fente), de la commissure gauche à la droite. */ readonly contact: { upper: V3[]; lower: V3[] }; /** Jonctions peau–vermillon et fonds de vestibule, de la commissure gauche à la droite. */ readonly border: { upper: V3[]; lower: V3[] }; readonly root: { upper: V3[]; lower: V3[] } }

export function lipMeshes(rig: LipRig): LipMeshes {
  const meshes: Mesh[] = [];
  const contact = { upper: [] as V3[], lower: [] as V3[] };
  const border = { upper: [] as V3[], lower: [] as V3[] }, root = { upper: [] as V3[], lower: [] as V3[] };
  for (const upper of [true, false]) {
    const ss = stations(), verm: Vert[][] = [], muc: Vert[][] = [], inside: V3[] = [];
    for (const s of ss) {
      const c = rig.at(s), { out, inn } = section(c, upper), T = upper ? c.tU : c.tL, dir = upper ? -1 : 1, u = (s + 1) / 2;
      verm.push(Array.from({ length: NV + 1 }, (_, r) => { const t = r / NV; return { p: spline(out, t), u, v: t, occ: (t > 0.86 ? 1 - 1.5 * (t - 0.86) : 1) * (1 - 0.22 * Math.abs(s) ** 4) }; }));
      muc.push(Array.from({ length: NM + 1 }, (_, r) => { const t = r / NM; return { p: spline(inn, t), u, v: t, occ: 0.66 - 0.45 * t }; }));
      (upper ? contact.upper : contact.lower).push(out[4]!);
      (upper ? border.upper : border.lower).push(out[0]!); (upper ? root.upper : root.lower).push(inn[3]!);
      inside.push(v(c.x, (upper ? c.yU : c.yL) + dir * T * 0.45, (upper ? c.zU : c.zL) - 2.6));
    }
    const tag = upper ? 1 : 2;
    meshes.push(grid(upper ? 'lip-upper' : 'lip-lower', MAT.vermilion, verm, (i) => inside[i]!, { tag }));
    meshes.push(grid(upper ? 'mucosa-upper' : 'mucosa-lower', MAT.mucosa, muc, (i) => inside[i]!, { tag }));
  }
  return { meshes, border, root, contact };
}

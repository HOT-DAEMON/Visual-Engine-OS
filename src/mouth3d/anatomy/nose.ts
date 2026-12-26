import { gauss, lerp, smooth, spline, v, type V3 } from '../math';
import { grid, MAT, type Mesh, type Vert } from '../mesh';
import type { Actions } from '../pose/actions';
import type { Mouth3D } from '../schema';

/** Profil sagittal médian (ordonnée mm sous le stomion, saillie mm, demi-largeur mm) : racine → arête → pointe → columelle → point sous-nasal. */
const PROFILE = [[-68, 0.4, 7], [-52, 4.5, 7.4], [-39, 9, 9.5], [-31, 13.6, 14.5], [-27, 15.4, 17.4], [-24.4, 13.6, 17.6], [-22.8, 8.4, 14.5], [-21.6, 3.4, 9], [-20.4, 0, 6.5]] as const;
const NI = 56, NJ = 44, TIP = 4 / 8;

export interface NoseSpec { readonly halfAlar: number; readonly baseY: number; readonly tipY: number; readonly tipZ: number }

/**
 * NEZ en relief sur la surface de la face (gros plan uniquement : avec une tête hôte, c'est la sienne). Bords à saillie nulle = raccord invisible ;
 * sous la pointe la surface replonge vers la lèvre : on voit les narines et la columelle de face. Muscles : le retroussement (sneer) remonte l'aile,
 * le sourire l'évase ; une fente labiale large aplatit l'aile du même côté.
 */
export function noseMesh(q: Mouth3D, A: Actions, base: (x: number, y: number) => number): { mesh: Mesh; spec: NoseSpec } {
  const N = q.nose, wk = 0.8 + 0.4 * N.width, pk = 0.5 + 0.82 * N.projection, C = q.lips.cleft;
  const ys = PROFILE.map((p) => v(p[0], p[1] * pk, p[2] * wk));
  const rows: Vert[][] = Array.from({ length: NI + 1 }, (_, i) => {
    const t = i / NI, s = spline(ys, t), alar = gauss(t, TIP + 0.09, 0.13), ball = gauss(t, TIP, 0.14), under = smooth((t - 0.66) / 0.16);
    return Array.from({ length: NJ + 1 }, (_, j) => {
      const u = (j / NJ) * 2 - 1, side = u < 0 ? 0 : 1, au = Math.abs(u);
      const sn = A.sneer[side], sm = A.smile[side], cl = C.amount * smooth((u < 0 ? -C.offset : C.offset) * 2);
      const x = u * s.z * (1 + alar * (0.08 * sm + 0.1 * sn + 0.18 * cl));
      // Section : arête arrondie ; à la base, lobule central + deux ailes séparées par le sillon alaire ; bord à pente nulle.
      const ridge = Math.max(0, 1 - au * au) ** 1.8;
      const lobes = (0.72 + 0.28 * N.tip) * gauss(u, 0, 0.36 - 0.08 * ball * N.tip) + 0.56 * gauss(au, 0.66, 0.17) * (1 - 0.35 * cl) - 0.08 * gauss(au, 0.43, 0.07);
      const edge = smooth((1 - au) / 0.2) * smooth(t / 0.16) * smooth((1 - t) / 0.05);
      const d = s.y * lerp(ridge, lobes, smooth((t - 0.3) / 0.2)) * edge;
      const y = s.x - alar * au * (2.1 * sn + 0.5 * sm);
      // Narines : deux ombres en amande sous la pointe, de part et d'autre de la columelle.
      const nostril = gauss(au * s.z, 6.8 * wk, 3) * gauss(t, 0.845, 0.052);
      const groove = 0.16 * gauss(au, 0.86, 0.06) * alar;
      const occ = Math.max(0.04, 1 - 1.55 * nostril - groove - 0.18 * under * (1 - smooth((t - 0.93) / 0.07)));
      return { p: v(x, y, base(x, y) + d + 0.25), u: (u + 1) / 2, v: 1, occ };
    });
  });
  const tipZ = base(0, -27) + 15.4 * pk;
  return { mesh: grid('nose', MAT.skin, rows, (i, j) => { const p = rows[i]![j]!.p; return v(p.x * 0.3, p.y, p.z - 30); }), spec: { halfAlar: 17.6 * wk, baseY: -20.4, tipY: -27, tipZ } };
}

/** Arrière de la tête en gros plan : le bord de la pièce de peau se referme en calotte ARRONDIE (de profil on lit un volume, pas un tube). */
export function shellMesh(outer: readonly V3[]): Mesh {
  const n = outer.length, cy = outer.reduce((s, p) => s + p.y, 0) / n, back = -96, N = 9;
  const rows: Vert[][] = Array.from({ length: N + 1 }, (_, i) => outer.map((p, k) => {
    const t = i / N, a = (Math.PI / 2) * t * 0.97, c = Math.cos(a) ** 0.75, s = Math.sin(a);
    return { p: v(p.x * c, cy + (p.y - cy) * c, lerp(p.z, back, s)), u: k / n, v: 1, occ: 1 - 0.42 * t };
  }));
  return grid('shell', MAT.skin, rows, (i, j) => { const p = rows[i]![j]!.p; return v(p.x * 0.3, cy + (p.y - cy) * 0.3, -40); }, { wrap: true });
}

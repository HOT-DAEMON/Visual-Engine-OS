import type { Vec } from '../../../geometry/eye/primitives';
import type { MouthGeo } from '../types';

/**
 * T6, première tranche : les LÈVRES en volume. Le maillage est construit à partir des contours 2D du moteur (aucune forme redessinée) :
 * à lacet/tangage/roulis nuls, la projection redonne exactement ces contours. La profondeur `z` (+ = vers l'observateur) vient de deux termes anatomiques :
 * l'arcade dentaire (les commissures reculent) et le bourrelet de chaque lèvre (section arrondie, nulle aux deux bords).
 * Portée : lèvres seules. Dents, langue, cavité creusée et intégration au head-turntable ne sont PAS traités ici.
 */
export interface Vec3 { readonly x: number; readonly y: number; readonly z: number }
export interface LipQuad { readonly pts: readonly [Vec3, Vec3, Vec3, Vec3]; readonly lip: 'upper' | 'lower' }
export interface LipMeshOptions {
  /** Recul des commissures, fraction de la demi-largeur (arcade dentaire). */
  readonly arch?: number;
  /** Projection du bourrelet, fraction de l'épaisseur locale. */
  readonly bulge?: number;
}
const ROWS = 8;

export function lipMesh(m: MouthGeo, o: LipMeshOptions = {}): LipQuad[] {
  const arch = o.arch ?? 0.55, bulge = o.bulge ?? 0.75;
  const n = m.closure.length, hw = Math.max(1, m.halfWidth);
  const quads: LipQuad[] = [];
  for (const lip of ['upper', 'lower'] as const) {
    const poly = lip === 'upper' ? m.upperLip : m.lowerLip;
    const first = poly.slice(0, n), second = poly.slice(n).reverse();
    // v = 0 : bord externe en haut de l'écran (supérieure) ou bord de fente (inférieure) ; v = 1 : l'autre bord.
    const grid: Vec3[][] = first.map((a, i) => {
      const b = second[i] as Vec, th = Math.abs(b.y - a.y);
      // La supérieure avance un peu plus que l'inférieure (profil normal de classe I).
      const k = bulge * (lip === 'upper' ? 1.08 : 1);
      return Array.from({ length: ROWS + 1 }, (_, r) => {
        const v = r / ROWS, x = a.x + (b.x - a.x) * v, y = a.y + (b.y - a.y) * v;
        const s = Math.min(1, Math.abs(x) / hw);
        return { x, y, z: -arch * hw * s * s + k * Math.min(th, 0.55 * hw) * Math.sin(Math.PI * v) ** 0.8 };
      });
    });
    for (let i = 0; i + 1 < n; i++) for (let r = 0; r < ROWS; r++) {
      const c = grid[i] as Vec3[], d = grid[i + 1] as Vec3[];
      quads.push({ lip, pts: [c[r] as Vec3, d[r] as Vec3, d[r + 1] as Vec3, c[r + 1] as Vec3] });
    }
  }
  return quads;
}

export interface Pose { readonly yaw: number; readonly pitch: number; readonly roll: number }
/** Rotation (degrés) autour d'un pivot : lacet (Y), puis tangage (X), puis roulis (Z). */
export function rotate(q: Vec3, pose: Pose, pivot: Vec3): Vec3 {
  const rad = Math.PI / 180, cy = Math.cos(pose.yaw * rad), sy = Math.sin(pose.yaw * rad), cp = Math.cos(pose.pitch * rad), sp = Math.sin(pose.pitch * rad), cr = Math.cos(pose.roll * rad), sr = Math.sin(pose.roll * rad);
  const x = q.x - pivot.x, y = q.y - pivot.y, z = q.z - pivot.z;
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
  return { x: pivot.x + x1 * cr - y2 * sr, y: pivot.y + x1 * sr + y2 * cr, z: pivot.z + z2 };
}
/** Pivot de la tête, ramené à la bouche : derrière l'arcade. */
export const lipPivot = (m: MouthGeo): Vec3 => ({ x: 0, y: (m.closure[(m.closure.length - 1) / 2] as Vec).y, z: -1.2 * m.halfWidth });

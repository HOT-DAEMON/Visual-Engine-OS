import { clamp, rad, smooth, v, type V3 } from '../math';
import type { Mouth3D } from '../schema';

/** Condyles (ATM) par rapport au stomion, mm : 52 de part et d'autre, 32 au-dessus, 92 en arrière. */
export const CONDYLE = { x: 52, y: -32, z: -92 } as const;

export interface Mandible {
  /** Déplacement rigide d'un point mandibulaire ; `w` ∈ [0, 1] = part suivie (tissus mous). */
  readonly move: (p: V3, w?: number) => V3;
  readonly angleDeg: number; readonly glide: number;
  /** Descente du bord incisif inférieur (mm, ≥ 0 hors serrage). */
  readonly drop: number;
}

/**
 * Trajectoire d'ouverture en deux temps (enveloppe de Posselt simplifiée) : (1) rotation pure autour de l'axe condylien jusqu'à ≈ 25 % de la course ; (2) rotation + translation des condyles
 * en bas et en avant le long de l'éminence. Propulsion = translation des deux condyles ; latéralité = pivot autour du condyle travaillant ; serrage = légère rotation de fermeture.
 */
export function mandible(J: Mouth3D['jaw']): Mandible {
  const th = rad(27 * J.open ** 0.95 - 0.5 * J.clench), glide = smooth((J.open - 0.22) / 0.78);
  const ty = 7 * glide + 4 * Math.max(0, J.protrude), tz = 11 * glide + 9 * J.protrude;
  const lat = rad(4.5 * J.lateral), side = J.lateral >= 0 ? 1 : -1, c = Math.cos(th), s = Math.sin(th);
  const full = (p: V3): V3 => {
    const y = p.y - CONDYLE.y, z = p.z - CONDYLE.z;
    let x = p.x, ny = y * c + z * s + CONDYLE.y, nz = -y * s + z * c + CONDYLE.z;
    if (lat !== 0) {
      const px = side * CONDYLE.x, dx = x - px, dz = nz - CONDYLE.z, cl = Math.cos(lat), sl = Math.sin(lat);
      x = px + dx * cl + dz * sl; nz = CONDYLE.z - dx * sl + dz * cl; ny += Math.abs(J.lateral);
    }
    return v(x, ny + ty, nz + tz);
  };
  const move = (p: V3, w = 1): V3 => { if (w <= 0) return p; const q = full(p), k = clamp(w, 0, 1); return v(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k); };
  const incisor = v(0, -0.5, -10);
  return { move, angleDeg: (th * 180) / Math.PI, glide, drop: full(incisor).y - incisor.y };
}

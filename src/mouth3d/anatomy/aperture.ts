import { v, type V3 } from '../math';
import { grid, MAT, type Mesh } from '../mesh';

/** Membrane virtuelle tendue entre les deux bords de contact des lèvres : la SEULE fenêtre par laquelle un tissu interne peut être vu de l'extérieur. */
export function apertureMesh(upper: readonly V3[], lower: readonly V3[]): Mesh {
  const rows = [0, 0.5, 1].map((t) => upper.map((a, i) => { const b = lower[i]!; return { p: v(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t), u: i / upper.length, v: t, occ: 1 }; }));
  return grid('aperture', MAT.cavity, rows, (i, j) => { const p = rows[i]![j]!.p; return v(p.x, p.y, p.z - 20); });
}
/** Matières / pièces internes : soumises à la fenêtre. La langue tirée en sort légitimement. */
export function isInternal(m: Mesh, tongueOut: number): boolean {
  if (m.mat === MAT.cavity || m.mat === MAT.palate || m.mat === MAT.enamel || m.mat === MAT.gum) return true;
  if (m.mat === MAT.tongue) return tongueOut < 0.03;
  return m.mat === MAT.saliva && /^(string|stub|bead|pool)/.test(m.name);
}

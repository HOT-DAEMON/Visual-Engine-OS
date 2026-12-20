import { v3 } from '../math';
import { PART, type Mesh } from '../mesh';
import type { HeadTurnSpec, V3 } from '../types';
import { pruneCreases } from './creases';
import { marchTetrahedra, sampledField } from './mesher';
import { noseField, type NoseField } from './sdf';

/** Pas de la grille (U) : 0,0019 U ≈ 2 px à 1 000 px/U (rendu 900 px sur-échantillonné 2×). */
export const VOXEL = 0.0019;
/**
 * Couture au visage : on garde les triangles dont un sommet dépasse cette hauteur. Négative : le bord PLONGE sous la peau. Positive, elle laissait un jour d'un pixel là où
 * le maillage de la tête passe sous la surface analytique (nasion), que le trait encrait en points.
 */
export const SEAM_H = -0.0016;

export interface NoseVolumeMesh { readonly mesh: Mesh; readonly field: NoseField; readonly sample: (x: number, y: number, z: number) => number }
const MEMO = new WeakMap<object, { sig: string; out: NoseVolumeMesh }>();

/** Hauteur (U) sous laquelle un fragment détaché est invisible (affleurant sous la peau). */
export const BURIED_H = 0.0005;
/** Retire les fragments DÉTACHÉS entièrement enfouis (racine d'une ensellure : le pied de la pyramide s'y coupe sous la peau). Un morceau qui dépasse reste, et la règle `vol.nose.parts` le signale. */
export function dropBuried(T: readonly [number, number, number][], n: number, height: (i: number) => number): [number, number, number][] {
  const parent = Int32Array.from({ length: n }, (_, i) => i), find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]!]!; i = parent[i]!; } return i; };
  for (const t of T) { parent[find(t[0])] = find(t[1]); parent[find(t[1])] = find(t[2]); }
  const top = new Map<number, number>();
  for (const t of T) for (const i of t) { const r = find(i); top.set(r, Math.max(top.get(r) ?? -Infinity, height(i))); }
  return T.filter((t) => top.get(find(t[0]))! > BURIED_H);
}

/**
 * Surface unique du nez volumétrique. Attributs par sommet : normale = gradient du champ (lisse, exacte) ; `uv[0]` = profondeur DANS une cavité narinaire
 * (0 = peau, → 1 au fond) ; `uv[1]` = ouverture au ciel (occlusion ambiante calculée sur le champ : 1 = dégagé, sillons et jonctions < 1).
 */
export function noseVolume(spec: HeadTurnSpec): NoseVolumeMesh {
  const r = spec.nose.regions!, D = r.volume!, sig = JSON.stringify([r, spec.nose.tipZ, spec.nose.baseY, spec.rows]), hit = MEMO.get(spec.nose);
  if (hit && hit.sig === sig) return hit.out;
  const field = noseField(spec, r, D), f = field.sdf, iso = marchTetrahedra(f, field.box, VOXEL);
  const above = (i: number): boolean => iso.P[3 * i + 2]! - field.face(iso.P[3 * i]!, iso.P[3 * i + 1]!) > SEAM_H;
  // seuls les sommets des triangles gardés sont conservés (normales et occlusion calculées une fois chacun)
  const map = new Int32Array(iso.P.length / 3).fill(-1), keep: number[] = [];
  const T = dropBuried(iso.T.filter((t) => above(t[0]) || above(t[1]) || above(t[2])), iso.P.length / 3, (i) => iso.P[3 * i + 2]! - field.face(iso.P[3 * i]!, iso.P[3 * i + 1]!)).map((t) => t.map((i) => { if (map[i]! < 0) { map[i] = keep.length; keep.push(i); } return map[i]!; }) as [number, number, number]);
  const P: V3[] = [], N: V3[] = [], UV: [number, number][] = [], e = VOXEL * 0.6;
  for (const s of keep) {
    const x = iso.P[3 * s]!, y = iso.P[3 * s + 1]!, z = iso.P[3 * s + 2]!;
    let nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let occ = 0;
    for (const [h, w] of [[0.005, 0.5], [0.01, 0.3], [0.018, 0.2]] as const) occ += w * Math.max(0, Math.min(1, 1 - f(x + nx * h, y + ny * h, z + nz * h) / h));
    const c = field.cavity(x, y, z), inside = c.d < 0.0022 && c.t > -0.05;
    P.push(v3(x, y, z)); N.push(v3(nx, ny, nz)); UV.push([inside ? Math.max(0, Math.min(1, 0.22 + c.deep / 0.026)) * Math.max(0, Math.min(1, (0.0022 - c.d) / 0.0018)) : 0, 1 - occ]);
  }
  { const a = field.anchors; pruneCreases(P, T, UV, { x: a.tip.x, y: a.tip.y, z: a.tip.z, half: a.tipHalf, ry: a.tipRy }); }   // un pli a une longueur et une profondeur, et la couture des dômes n'en est pas un (`creases.ts`)
  const out = { mesh: { id: PART.nose, P, N, T, UV } satisfies Mesh, field, sample: sampledField(f, field.box, VOXEL * 2) };
  MEMO.set(spec.nose, { sig, out });
  return out;
}

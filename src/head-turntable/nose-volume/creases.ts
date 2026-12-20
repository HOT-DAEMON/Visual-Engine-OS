import type { V3 } from '../types';
import { CREASE_LO } from './core';

/**
 * LONGUEUR ET PROFONDEUR D'UN PLI : sur le maillage, les sommets d'occlusion ≥ `CREASE_LO` forment des zones connexes. Mesuré sur 3 familles (`docs/NOSE-VOLUME-LIGHTS.md` §3) :
 * les sillons profonds (sillons alaires : 0,044 à 0,049 U ; jonction à la joue : 0,26 à 0,27 U sur droit et charnu) creusent à 0,81 – 0,98 ; les jointures sans anatomie (dômes sous le lobule : 0,007 – 0,009 U, occlusion 0,22 – 0,24)
 * et les filets du raccord nez-joue (0,12 U de long mais 0,21 de profondeur) sont courts ou peu profonds. Une zone de pli plus courte que `CREASE_MIN_EXTENT` ou moins profonde que `CREASE_MIN_PEAK` n'est PAS un pli.
 */
export const CREASE_MIN_EXTENT = 0.015, CREASE_MIN_PEAK = 0.26;
/** Sillon profond : zone creusée à 0,6 d'occlusion au moins (sillons alaires : 0,81 sur droit et charnu). Une zone moins profonde peut n'être qu'une couture. */
export const CREASE_DEEP = 0.6;
/**
 * COUTURE DES DÔMES : mesuré sur 14 familles, les zones peu profondes qui couvrent le devant de la pointe (charnu, aquilin, bifide) sont centrées sur la pronasale (|dx| ≤ 0,06 demi-largeur du lobule, |dy| ≤ 0,09 demi-hauteur, sommet à +0,001 U du point de pointe) ;
 * les vrais sillons lobule-aile sont à au moins 1,07 demi-largeur. Sous une peau épaisse, ces coutures se lisaient en deux taches de part et d'autre du reflet.
 */
export interface TipFront { readonly x: number; readonly y: number; readonly z: number; readonly half: number; readonly ry: number }
const TIP_CENTER = 0.5, TIP_FRONT_Z = 0.004;

/** Zone de pli : sommets connexes d'occlusion ≥ `CREASE_LO`, avec son étendue (U) et sa profondeur au creux (occlusion maximale). */
export interface CreaseZone { readonly vertices: readonly number[]; readonly extent: number; readonly peak: number }

export function creaseZones(P: readonly V3[], T: readonly (readonly number[])[], UV: readonly (readonly [number, number])[]): CreaseZone[] {
  const crease = (i: number): boolean => 1 - UV[i]![1] >= CREASE_LO, par = P.map((_, i) => i);
  const find = (i: number): number => { while (par[i] !== i) { par[i] = par[par[i]!]!; i = par[i]!; } return i; };
  for (const t of T) for (let a = 0; a < 3; a++) { const i = t[a]!, j = t[(a + 1) % 3]!; if (crease(i) && crease(j)) par[find(i)] = find(j); }
  const comp = new Map<number, number[]>();
  for (let i = 0; i < P.length; i++) if (crease(i)) { const r = find(i), c = comp.get(r); if (c) c.push(i); else comp.set(r, [i]); }
  return [...comp.values()].map((vertices) => {
    let peak = 0; const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const i of vertices) { peak = Math.max(peak, 1 - UV[i]![1]); const p = P[i]!; lo[0] = Math.min(lo[0]!, p.x); hi[0] = Math.max(hi[0]!, p.x); lo[1] = Math.min(lo[1]!, p.y); hi[1] = Math.max(hi[1]!, p.y); lo[2] = Math.min(lo[2]!, p.z); hi[2] = Math.max(hi[2]!, p.z); }
    return { vertices, extent: Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!), peak };
  });
}

/**
 * Retire de `UV[1]` (ouverture au ciel, 1 = dégagé) l'occlusion des zones de pli trop courtes ou trop peu profondes : elle est ramenée juste sous le seuil des plis (continuité de l'occlusion, aucun saut).
 * Retire aussi les zones peu profondes centrées sur le devant de la pointe (`TipFront`). Retourne le nombre de sommets assainis.
 */
export function pruneCreases(P: readonly V3[], T: readonly (readonly number[])[], UV: [number, number][], tip: TipFront): number {
  let pruned = 0;
  for (const z of creaseZones(P, T, UV)) {
    if (z.extent >= CREASE_MIN_EXTENT && z.peak >= CREASE_MIN_PEAK && !(z.peak < CREASE_DEEP && onTipFront(P, z, tip))) continue;
    for (const i of z.vertices) UV[i]![1] = 1 - (CREASE_LO - 0.005);
    pruned += z.vertices.length;
  }
  return pruned;
}

/** Le centre de la zone (boîte englobante) est sur la pronasale et son sommet affleure le point de pointe. */
function onTipFront(P: readonly V3[], z: CreaseZone, tip: TipFront): boolean {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const i of z.vertices) { const p = P[i]!; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z1 = Math.max(z1, p.z); }
  return Math.abs((x0 + x1) / 2 - tip.x) <= TIP_CENTER * tip.half && Math.abs((y0 + y1) / 2 - tip.y) <= TIP_CENTER * tip.ry && z1 >= tip.z - TIP_FRONT_Z;
}

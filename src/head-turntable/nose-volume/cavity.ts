import type { V3 } from '../types';

/** CAVITÉS NARINAIRES : leur description, la mesure de la paroi qui les entoure, et leur ajustement pour qu'aucune ne perce la peau (pur). */
export interface Nostril3d { readonly side: -1 | 1; readonly c: V3; readonly u: V3; readonly w: V3; readonly d: V3; readonly long: number; readonly short: number; readonly depth: number }

/** Épaisseur minimale de paroi autour d'une cavité (U). */
export const WALL = 0.0018, MIN_DEPTH = 0.0075, SHRINK_FLOOR = 0.6;
/** Plus petite épaisseur de peau autour de la cavité `n` (U), sondée sur sa paroi latérale (du tiers à son fond). Négative : la cavité débouche. */
export function nostrilWall(body: (x: number, y: number, z: number) => number, n: Nostril3d): number {
  let wall = Infinity;
  for (const f of [0.6, 0.8, 1]) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI, sc = 1 - 0.4 * f, cu = Math.cos(a) * n.long * sc, cw = Math.sin(a) * n.short * sc, t = f * n.depth;
    wall = Math.min(wall, -body(n.c.x + n.d.x * t + n.u.x * cu + n.w.x * cw, n.c.y + n.d.y * t + n.u.y * cu + n.w.y * cw, n.c.z + n.d.z * t + n.u.z * cu + n.w.z * cw));
  }
  return wall;
}

/**
 * AUCUNE CAVITÉ NE PERCE LA PAROI. Sur les nez peu projetés la paroi manque vers l'AVANT : l'ouverture est d'abord RECULÉE (sans atteindre la joue, `zMin`), puis raccourcie en profondeur,
 * et seulement enfin rétrécie, jamais sous `SHRINK_FLOOR` de sa taille (sinon la narine disparaissait).
 */
export function fitNostrils(body: (x: number, y: number, z: number) => number, nostrils: readonly [Nostril3d, Nostril3d], place: (x: number, z: number) => V3, zMin: (x: number) => number): [Nostril3d, Nostril3d] {
  const fit = (n: Nostril3d): Nostril3d => {
    let m = n;
    for (let i = 0; i < 24 && nostrilWall(body, m) < WALL; i++) {
      const z = m.c.z - 0.0025;
      if (z - m.long > zMin(m.c.x)) m = { ...m, c: place(m.c.x, z) };
      else if (m.depth > MIN_DEPTH) m = { ...m, depth: Math.max(MIN_DEPTH, m.depth * 0.86) };
      else m = { ...m, short: Math.max(n.short * SHRINK_FLOOR, m.short * 0.9), long: Math.max(n.long * SHRINK_FLOOR, m.long * 0.93) };
    }
    return m;
  };
  return [fit(nostrils[0]), fit(nostrils[1])];
}

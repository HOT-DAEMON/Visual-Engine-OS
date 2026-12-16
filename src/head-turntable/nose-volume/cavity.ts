import type { V3 } from '../types';

/** CAVITÉS NARINAIRES : leur description, la mesure de la paroi qui les entoure, et leur ajustement pour qu'aucune ne perce la peau (pur). */
export interface Nostril3d { readonly side: -1 | 1; readonly c: V3; readonly u: V3; readonly w: V3; readonly d: V3; readonly long: number; readonly short: number; readonly depth: number }

/** Épaisseur minimale de paroi autour d'une cavité (U). */
export const WALL = 0.0018, MIN_DEPTH = 0.0075, SHRINK_FLOOR = 0.6, SHRINK_LAST = 0.5;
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
 * et seulement enfin rétrécie, jamais sous `SHRINK_FLOOR` de sa taille (sinon la narine disparaissait). Un nez sain n'est jamais déplacé ni rétréci.
 * Si cette procédure échoue (grande narine sous une aile basse : la paroi latérale, côté aile, manque, et reculer l'amincit encore), on explore la grille des positions
 * (plus proches de la colonne, `xInner` donnant la limite côté colonne × reculs) avec profondeur et taille ajustées à position fixe, et on garde la position qui
 * conserve la plus grande ouverture avec une paroi suffisante (la profondeur est raccourcie, rétrécie ou, si la paroi en dépend, approfondie). En tout dernier recours le plancher de rétrécissement descend à `SHRINK_LAST` : une narine un peu plus petite vaut mieux qu'une peau percée.
 */
export function fitNostrils(body: (x: number, y: number, z: number) => number, nostrils: readonly [Nostril3d, Nostril3d], place: (x: number, z: number) => V3, zMin: (x: number) => number, xInner: (side: -1 | 1, short: number) => number): [Nostril3d, Nostril3d] {
  // à position fixe, trois stratégies. 0 : raccourcir la cavité puis rétrécir ; 1 : rétrécir puis raccourcir ; 2 : APPROFONDIR (≤ 1,6 × la profondeur prévue) puis rétrécir.
  // Raccourcir n'est pas toujours le bon sens : la paroi d'une cavité peu profonde est mince près de l'ouverture (là où se lit l'anneau du premier tiers), elle épaissit avec la profondeur.
  const size = (n0: Nostril3d, from: Nostril3d, floor: number, mode: 0 | 1 | 2): Nostril3d => {
    let m = n0;
    const cap = Math.min(0.045, Math.max(from.depth * 1.6, MIN_DEPTH));
    for (let i = 0; i < 40 && nostrilWall(body, m) < WALL; i++) {
      const shrunk = m.long <= from.long * floor + 1e-9;
      if (mode === 0 && m.depth > MIN_DEPTH || mode === 1 && shrunk && m.depth > MIN_DEPTH) m = { ...m, depth: Math.max(MIN_DEPTH, m.depth * 0.86) };
      else if (mode === 2 && m.depth < cap - 1e-9) m = { ...m, depth: Math.min(cap, m.depth * 1.16) };
      else if (!shrunk) m = { ...m, short: Math.max(from.short * floor, m.short * 0.9), long: Math.max(from.long * floor, m.long * 0.93) };
      else break;
    }
    return m;
  };
  const settle = (n: Nostril3d): Nostril3d => {
    let m = n;
    for (let i = 0; i < 40 && nostrilWall(body, m) < WALL; i++) {
      const z = m.c.z - 0.0025;
      if (z - m.long > zMin(m.c.x)) m = { ...m, c: place(m.c.x, z) };
      else if (m.depth > MIN_DEPTH) m = { ...m, depth: Math.max(MIN_DEPTH, m.depth * 0.86) };
      else m = { ...m, short: Math.max(n.short * SHRINK_FLOOR, m.short * 0.9), long: Math.max(n.long * SHRINK_FLOOR, m.long * 0.93) };
    }
    return m;
  };
  const fit = (n: Nostril3d): Nostril3d => {
    let best = settle(n), bw = nostrilWall(body, best);
    if (bw >= WALL && best.long >= n.long - 1e-9) return best;   // sain et non rétréci : jamais touché
    for (const floor of [SHRINK_FLOOR, SHRINK_LAST]) {
      if (bw >= WALL && best.long >= n.long - 1e-9) break;
      for (let k = 0; k < 40; k++) {
        const x = n.c.x - n.side * 0.002 * k;
        if (k > 0 && n.side * (x - xInner(n.side, n.short)) < 0) break;
        for (let j = 0; j < 40; j++) {
          const z = n.c.z - 0.0025 * j;
          if (j > 0 && !(z - n.long > zMin(x))) break;
          for (const mode of [0, 1, 2] as const) {
            const c = size({ ...n, c: place(x, z) }, n, floor, mode), w = nostrilWall(body, c), ok = w >= WALL, bestOk = bw >= WALL;
            if (ok && !bestOk || ok === bestOk && (ok ? c.long * c.short > best.long * best.short + 1e-9 : w > bw + 1e-6)) { best = c; bw = w; }
          }
        }
      }
    }
    return best;
  };
  return [fit(nostrils[0]), fit(nostrils[1])];
}

/**
 * MASQUE D'ENCRE EN REPÈRE DE TÊTE NORMALISÉ (docs/HAIR-DESCRIPTORS.md). Toutes les mesures de masse et de disposition (silhouette, lobes, frange, symétrie…) se lisent sur CE raster, qu'il vienne
 * d'une référence extraite (rubans + masses pleines + bandes de ton) ou d'une coiffure générée (lames des mèches) : deux sources, UNE seule chaîne de mesure — c'est ce qui rend les vecteurs comparables.
 * Repère (s, t) : s = abscisse depuis l'AXE du visage (droite positive), t = 0 au sommet du crâne, 1 au menton ; l'unité est la hauteur de tête (sommet → menton).
 * La grille est symétrique en s (le miroir est un retournement d'indices) et large : une chevelure de 1,5 H de demi-largeur y tient.
 */
export type ST = readonly [number, number];
export const GRID = { s0: -1.6, s1: 1.6, t0: -0.9, t1: 1.9, cell: 0.02 } as const;
export const GW = Math.round((GRID.s1 - GRID.s0) / GRID.cell);
export const GH = Math.round((GRID.t1 - GRID.t0) / GRID.cell);
export const sOf = (i: number): number => GRID.s0 + (i + 0.5) * GRID.cell;
export const tOf = (j: number): number => GRID.t0 + (j + 0.5) * GRID.cell;
export const CELL_AREA = GRID.cell * GRID.cell;

/** Crâne du moteur (DEFAULT_HEAD : demi-axes 0,45 × 0,46 ; sommet à t = 0 ⇒ centre à t = 0,46), gonflé d'une marge : hors de cette ellipse, l'encre n'est plus « sur le crâne ». */
export const SKULL = { cs: 0, ct: 0.46, rs: 0.45, rt: 0.46, margin: 0.07 } as const;
export const outsideSkull = (s: number, t: number): boolean => ((s - SKULL.cs) / (SKULL.rs + SKULL.margin)) ** 2 + ((t - SKULL.ct) / (SKULL.rt + SKULL.margin)) ** 2 > 1;

export interface Mask { readonly ink: Uint8Array }
export const newMask = (): Mask => ({ ink: new Uint8Array(GW * GH) });

/** Remplit l'union des anneaux (règle PAIR-IMPAIR par ensemble d'anneaux : un anneau dans un autre est un trou), puis l'ajoute au masque. `rings` = un seul objet (une bande de ton, une mèche). */
export function addRings(m: Mask, rings: readonly (readonly ST[])[]): void {
  for (let j = 0; j < GH; j++) {
    const tc = tOf(j); const xs: number[] = [];
    for (const ring of rings) {
      const n = ring.length; if (n < 3) continue;
      for (let k = 0; k < n; k++) {
        const a = ring[k] as ST; const b = ring[(k + 1) % n] as ST;
        if ((a[1] <= tc) === (b[1] <= tc)) continue;
        xs.push(a[0] + ((tc - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    if (xs.length < 2) continue;
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] as number - GRID.s0) / GRID.cell - 0.5)); const i1 = Math.min(GW - 1, Math.floor(((xs[k + 1] as number) - GRID.s0) / GRID.cell - 0.5));
      for (let i = i0; i <= i1; i++) m.ink[j * GW + i] = 1;
    }
  }
}

export const area = (m: Mask): number => { let c = 0; for (const v of m.ink) c += v; return c * CELL_AREA; };

/** Composantes 4-connexes d'un prédicat sur la grille : étiquettes (0 = hors prédicat) et aires (cellules). */
export function components(pred: (i: number, j: number) => boolean): { labels: Int32Array; sizes: number[]; sumT: number[] } {
  const labels = new Int32Array(GW * GH); const sizes: number[] = [0]; const sumT: number[] = [0]; const stack: number[] = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const p = j * GW + i; if (labels[p] || !pred(i, j)) continue;
    const id = sizes.length; sizes.push(0); sumT.push(0); labels[p] = id; stack.push(p);
    while (stack.length) {
      const q = stack.pop() as number; const qi = q % GW; const qj = (q - qi) / GW; sizes[id] = (sizes[id] as number) + 1; sumT[id] = (sumT[id] as number) + tOf(qj);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const ni = qi + di; const nj = qj + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        const np = nj * GW + ni; if (!labels[np] && pred(ni, nj)) { labels[np] = id; stack.push(np); }
      }
    }
  }
  return { labels, sizes, sumT };
}

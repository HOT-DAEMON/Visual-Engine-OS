import type { P2 } from '../../puff/kit';

/**
 * AUCUN LAMBEAU. Découpées à la limite du visible, quelques pointes perdent leur attache et flotteraient dans le vide (miettes sous la tête en plongée). Un animateur les efface : la chevelure est pochée sur une
 * grille grossière, ses îlots comptés, et les boucles qui tiennent tout entières dans un petit îlot sont retirées. La masse principale et les grandes mèches ne sont jamais touchées.
 */
const CELL = 0.011;
/** Aire (H²) au-dessous de laquelle un morceau détaché est une miette. */
export const SCRAP = 0.03;
/** Aire (H²) au-dessous de laquelle un trou fermé dans la masse est rebouché. */
const PINHOLE = 0.008;

export interface Islands { readonly small: number; readonly isScrap: (poly: readonly P2[]) => boolean }

/** Grille grossière autour d'un ensemble de boucles, et son pochage (règle pair-impair par boucle, réuni : seules les SURFACES relient, un fil plus fin que la grille ne tient pas une miette). */
function grid(polys: readonly (readonly P2[])[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!(x1 > x0) || !(y1 > y0) || x1 - x0 > 12 || y1 - y0 > 12) return undefined;
  x0 -= CELL; y0 -= CELL; const W = Math.ceil((x1 - x0) / CELL) + 2, H = Math.ceil((y1 - y0) / CELL) + 2;
  const mask = new Uint8Array(W * H);
  const stamp = (p: readonly P2[], value: 0 | 1): void => {
    let lo = Infinity, hi = -Infinity; for (const q of p) { if (q[1] < lo) lo = q[1]; if (q[1] > hi) hi = q[1]; }
    for (let j = Math.max(0, Math.floor((lo - y0) / CELL)); j <= Math.min(H - 1, Math.floor((hi - y0) / CELL)); j++) {
      const y = y0 + (j + 0.5) * CELL; const xs: number[] = [];
      for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k]! - x0) / CELL - 0.5)); i <= Math.min(W - 1, Math.floor((xs[k + 1]! - x0) / CELL - 0.5)); i++) mask[j * W + i] = value;
    }
  };
  /** Composantes (4-voisins) des cases valant `value` : étiquette de chaque case et taille de chaque composante. */
  const parts = (value: 0 | 1): { label: Int32Array; sizes: number[] } => {
    const label = new Int32Array(W * H); const sizes: number[] = [0]; const stack: number[] = [];
    for (let s = 0; s < mask.length; s++) {
      if (mask[s] !== value || label[s]) continue;
      const id = sizes.length; let count = 0; label[s] = id; stack.push(s);
      while (stack.length) {
        const c = stack.pop()!; count++; const i = c % W;
        for (const n of [i > 0 ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (n >= 0 && n < mask.length && mask[n] === value && !label[n]) { label[n] = id; stack.push(n); }
      }
      sizes.push(count);
    }
    return { label, sizes };
  };
  return { x0, y0, W, H, stamp, parts };
}

export function islands(front: readonly (readonly P2[])[], back: readonly (readonly P2[])[] = [], cover: readonly (readonly P2[])[] = []): Islands {
  const G = grid([...back, ...front]);
  if (!G) return { small: 0, isScrap: () => false };
  // l'envers passe SOUS le mannequin : là où la tête ou les épaules le couvrent, il ne rattache rien (une miette posée sur le vêtement tenait à une mèche invisible)
  for (const p of back) G.stamp(p, 1);
  for (const p of cover) G.stamp(p, 0);
  for (const p of front) G.stamp(p, 1);
  const { label, sizes } = G.parts(1);
  const largest = Math.max(...sizes); const scrap = sizes.map((n, id) => id > 0 && n < largest && n * CELL * CELL < SCRAP);
  const at = (q: P2): number => label[Math.floor((q[1] - G.y0) / CELL) * G.W + Math.floor((q[0] - G.x0) / CELL)] ?? 0;
  return { small: scrap.filter(Boolean).length, isScrap: (p) => p.some((q) => scrap[at(q)]) && p.every((q) => { const id = at(q); return id === 0 || scrap[id]!; }) };
}

/**
 * AUCUN PETIT JOUR. Entre des contours découpés, le papier perce par de minuscules trous cernés d'encre, au cœur de la masse. Ils sont rebouchés : un rectangle par ligne de grille, élargi de deux cases,
 * à peindre SUR les traits de l'envers et SOUS ses aplats (les marches des rectangles restent cachées). Un vrai vide (grand, ou ouvert sur le bord) n'est pas touché ; `solids` doit contenir aussi le mannequin, pour que le visage et le cou ne soient jamais pris.
 */
export function pinholes(solids: readonly (readonly P2[])[]): P2[][] {
  const G = grid(solids);
  if (!G) return [];
  for (const p of solids) G.stamp(p, 1);
  const { label, sizes } = G.parts(0);
  const open = new Set<number>(); for (let c = 0; c < label.length; c++) { const i = c % G.W, j = (c - i) / G.W; if (label[c] && (i === 0 || j === 0 || i === G.W - 1 || j === G.H - 1)) open.add(label[c]!); }
  const small = (c: number): boolean => { const id = label[c]!; return id > 0 && !open.has(id) && sizes[id]! * CELL * CELL < PINHOLE; };
  const out: P2[][] = [];
  for (let j = 0; j < G.H; j++) for (let i = 0; i < G.W; i++) {
    if (!small(j * G.W + i)) continue;
    let end = i; while (end + 1 < G.W && small(j * G.W + end + 1)) end++;
    const a = G.x0 + (i - 2) * CELL, b = G.x0 + (end + 3) * CELL, c = G.y0 + (j - 2) * CELL, d = G.y0 + (j + 3) * CELL;
    out.push([[a, c], [b, c], [b, d], [a, d]]); i = end;
  }
  return out;
}

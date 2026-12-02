/**
 * Itération 16 : couche de vérification GÉOMÉTRIQUE du haut du cou du corps sur les vues non dorsales. Question mesurée : le haut (plat) du cou du corps dépasse-t-il de la
 * silhouette de la tête ? On compare deux rasters de la MÊME vue : la composition (tête + corps) et la tête seule. Un pixel appartient au corps s'il est peint dans la composition et
 * absent de la tête seule ; un pixel de bord supérieur est un pixel du corps dont le voisin du dessus est du fond. `exposed` = leur nombre dans les rangées `[rowMin, rowMax]`
 * (zone du cou, au-dessus de l'épaule) ; `maxRun` = plus longue suite horizontale de ces pixels (un bord plat donne une longue suite, une pente de trapèze une suite courte).
 */
export interface Raster { readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray | Uint8Array }
export interface NeckTopInput { readonly both: Raster; readonly head: Raster; readonly bg: readonly [number, number, number]; readonly rowMin: number; readonly rowMax: number }
export interface NeckTopMeasure { readonly exposed: number; readonly maxRun: number }
/** Seuils posés entre les populations mesurées (scripts/body-16/neck-top-numbers.ts, docs/BODY-JUNCTIONS-16.md §3) ; mis à jour avec les mesures. */
export const NECK_TOP_RUN_MAX = 8;
export function neckTopExposure(a: NeckTopInput): NeckTopMeasure {
  const { both, head, bg } = a, near = (r: Raster, i: number): boolean => Math.abs(r.rgba[i]! - bg[0]) + Math.abs(r.rgba[i + 1]! - bg[1]) + Math.abs(r.rgba[i + 2]! - bg[2]) < 12;
  const body = (x: number, y: number): boolean => { const i = (y * both.w + x) * 4; return !near(both, i) && near(head, i); };
  let exposed = 0, maxRun = 0;
  for (let y = Math.max(1, a.rowMin); y <= Math.min(both.h - 1, a.rowMax); y++) {
    let run = 0;
    for (let x = 0; x < both.w; x++) {
      const edge = body(x, y) && near(both, ((y - 1) * both.w + x) * 4);
      if (edge) { exposed++; run++; if (run > maxRun) maxRun = run; } else run = 0;
    }
  }
  return { exposed, maxRun };
}

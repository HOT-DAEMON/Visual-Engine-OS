/**
 * Itération 20 : couche de vérification d'ANATOMIE — le cou a-t-il des proportions humaines plausibles par rapport à la tête ?
 *
 * Honnêteté sur la portée : ces bandes sont des GARDE-FOUS EMPIRIQUES. Elles viennent de la mesure des ancres de cou des hôtes générés (hôtes 1, 3, 7, 13, 42 : longueur 0,147 à 0,231 h, largeur 0,35 à 0,54 h), élargies à la main.
 * Aucune référence anatomique externe n'a été vérifiée dans cette session ; la couche détecte donc une dérive (cou écrasé, étiré, trop fin, trop large) et pas une conformité démontrée à une population réelle.
 *  - `neckAnchorProportions(a)` : longueur du cou (chinY → baseY) et largeur à la base (2 × baseHalf), en hauteurs de tête.
 *  - `napeWidthRatio` : de dos, largeur du cou sous la ligne de coupe divisée par la plus grande largeur de la tête rendue (cheveux et oreilles compris).
 */
import type { Raster } from './neck-top';
export const NECK_LENGTH_H = { min: 0.1, max: 0.35 } as const;
export const NECK_WIDTH_H = { min: 0.25, max: 0.65 } as const;
export const NAPE_WIDTH_RATIO = { min: 0.25, max: 0.75 } as const;
export interface NeckAnchorLike { readonly h: number; readonly chinY: number; readonly baseY: number; readonly baseHalf: number }
export interface NeckProportions { readonly lengthH: number; readonly widthH: number; readonly ok: boolean }
export function neckAnchorProportions(a: NeckAnchorLike): NeckProportions {
  const lengthH = (a.baseY - a.chinY) / a.h, widthH = (2 * a.baseHalf) / a.h;
  return { lengthH, widthH, ok: lengthH >= NECK_LENGTH_H.min && lengthH <= NECK_LENGTH_H.max && widthH >= NECK_WIDTH_H.min && widthH <= NECK_WIDTH_H.max };
}
const bgAt = (r: Raster, i: number, bg: readonly number[], tol: number): boolean => Math.abs(r.rgba[i]! - bg[0]!) + Math.abs(r.rgba[i + 1]! - bg[1]!) + Math.abs(r.rgba[i + 2]! - bg[2]!) < tol;
export interface NapeWidth { readonly neckPx: number; readonly headPx: number; readonly ratio: number; readonly ok: boolean }
/** `head`, `body` : couches seules ; `row` : rangée (pixels) juste sous la ligne de coupe où l'on mesure le cou ; `cx` : colonne de départ (centre du cou). */
export function napeWidthRatio(head: Raster, body: Raster, bg: readonly [number, number, number], row: number, cx: number, tol = 12): NapeWidth {
  let xl = cx, xr = cx; const at = (x: number): boolean => !bgAt(body, (row * body.w + x) * 4, bg, tol);
  while (xl > 0 && at(xl - 1)) xl--; while (xr < body.w - 1 && at(xr + 1)) xr++;
  let headPx = 0; for (let y = 0; y < head.h; y++) { let a = -1, b = -1; for (let x = 0; x < head.w; x++) if (!bgAt(head, (y * head.w + x) * 4, bg, tol)) { if (a < 0) a = x; b = x; } if (a >= 0) headPx = Math.max(headPx, b - a + 1); }
  const neckPx = xr - xl + 1, ratio = headPx > 0 ? neckPx / headPx : 0;
  return { neckPx, headPx, ratio, ok: ratio >= NAPE_WIDTH_RATIO.min && ratio <= NAPE_WIDTH_RATIO.max };
}

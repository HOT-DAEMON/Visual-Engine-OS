/**
 * Itération 20 : couche de vérification de STYLE ARTISTIQUE — la tête et le corps parlent-ils le même langage graphique ?
 * La tête 3D est rendue en aplats avec un contour sombre continu (≈ 3 px à 900 px de large) ; le corps est rendu en volume (muscles ombrés) sans contour. Mesure sur chaque couche rendue seule :
 * `outlineFraction` = part des pixels de silhouette (pixel non-fond qui touche le fond, 4-voisinage) dont la couleur est celle d'un contour (tous les canaux sous `OUTLINE_MAX`), plus `outlineWidth` =
 * épaisseur médiane (px) du contour mesurée perpendiculairement au bord le plus proche. `styleGap` = |fraction tête − fraction corps|.
 * Seuil `STYLE_GAP_MAX` : voir le document `BODY-JUNCTIONS-20.md` (mesures sur les 13 archétypes, avec et sans `bodyOutline`) ; valeur empirique, aucune référence artistique externe n'a été mesurée.
 */
import type { Raster } from './neck-top';
export const OUTLINE_MAX = 90;
export const STYLE_GAP_MAX = 0.35;
export interface LayerStyle { readonly silhouettePx: number; readonly outlineFraction: number; readonly outlineWidth: number }
const isBgAt = (r: Raster, i: number, bg: readonly number[], tol: number): boolean => Math.abs(r.rgba[i]! - bg[0]!) + Math.abs(r.rgba[i + 1]! - bg[1]!) + Math.abs(r.rgba[i + 2]! - bg[2]!) < tol;
/**
 * `bg` : couleur de fond (rendu de la couche seule sur le fond). `box` : fenêtre de mesure en pixels (par défaut toute l'image).
 * Un pixel de bord (non-fond touchant le fond) est « contour » si le pixel situé `INSET` pixels vers l'intérieur est sombre (tous canaux < `OUTLINE_MAX`), à chroma faible (max − min < `OUTLINE_CHROMA_MAX`, un brun neutre et non l'ombrage rouge
 * du corps) et assez loin du fond (le fond est lui-même sombre : sans cette condition les pixels de bord mélangés au fond seraient comptés). Épaisseur : nombre de pixels consécutifs de cette couleur vers l'intérieur ; au-delà de `MASS_PX` c'est une masse (cheveux), pas un trait, et l'épaisseur n'est pas comptée.
 */
export const OUTLINE_CHROMA_MAX = 45, INSET = 2, MASS_PX = 8;
export function layerStyle(r: Raster, bg: readonly [number, number, number], box?: { x0: number; x1: number; y0: number; y1: number }, tol = 12): LayerStyle {
  const x0 = Math.max(1, box?.x0 ?? 1), x1 = Math.min(r.w - 2, box?.x1 ?? r.w - 2), y0 = Math.max(1, box?.y0 ?? 1), y1 = Math.min(r.h - 2, box?.y1 ?? r.h - 2);
  const inkAt = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= r.w || y >= r.h) return false;
    const q = (y * r.w + x) * 4, R = r.rgba[q]!, G = r.rgba[q + 1]!, B = r.rgba[q + 2]!, mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    return mx < OUTLINE_MAX && mx - mn < OUTLINE_CHROMA_MAX && Math.abs(R - bg[0]) + Math.abs(G - bg[1]) + Math.abs(B - bg[2]) >= 40;
  };
  let sil = 0, ink = 0; const widths: number[] = [];
  const dirs: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = (y * r.w + x) * 4;
    if (isBgAt(r, i, bg, tol)) continue;
    const d = dirs.find(([dx, dy]) => isBgAt(r, i + (dy * r.w + dx) * 4, bg, tol));
    if (!d) continue;
    sil++;
    if (!inkAt(x - d[0] * INSET, y - d[1] * INSET)) continue;
    ink++;
    let n = INSET; while (n < 16 && inkAt(x - d[0] * n, y - d[1] * n)) n++; // les INSET pixels de bord (mélangés au fond) comptent dans l'épaisseur
    if (n <= MASS_PX) widths.push(n);
  }
  widths.sort((a, b) => a - b);
  return { silhouettePx: sil, outlineFraction: sil === 0 ? 0 : ink / sil, outlineWidth: widths.length ? widths[widths.length >> 1]! : 0 };
}
export interface StyleCoherence { readonly head: LayerStyle; readonly body: LayerStyle; readonly styleGap: number; readonly ok: boolean }
export const styleCoherence = (head: LayerStyle, body: LayerStyle): StyleCoherence => ({ head, body, styleGap: Math.abs(head.outlineFraction - body.outlineFraction), ok: Math.abs(head.outlineFraction - body.outlineFraction) <= STYLE_GAP_MAX });

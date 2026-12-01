/**
 * Itération 15 : couche de vérification du cou sur les vues NON dorsales (face, profil, trois quarts arrière), mesurée sur l'IMAGE composée tête + corps.
 * Un contrôle de STYLE sous la ligne du menton (zone courte où il ne doit y avoir que le cou) : `rowStep`, plus grand saut de luminance (0–255) d'une rangée à la suivante au centre du cou.
 * Une couture de teinte entre un cou cel de tête et un cou ombré de corps donne un saut franc (≥ 22 sur l'ancienne coupe, ≤ 1,0 sans bloc de cou : scripts/body-15/neck-view-numbers.ts).
 * ESSAYÉ ET REJETÉ : `widthGrowth` (largeur maximale / largeur sous le menton, pour détecter l'« abat-jour ») : il ne discrimine pas (cas sain 1,08–1,21, ancien bloc 1,00–1,14 : le trapèze du corps s'élargit
 * naturellement sous le menton) ; aucun seuil ne sépare les deux, il n'est donc pas dans le code (BODY-JUNCTIONS-15.md §3).
 */
export interface NeckViewInput { readonly img: { readonly w: number; readonly h: number; readonly rgba: Uint8ClampedArray | Uint8Array }; readonly bg: readonly [number, number, number]; readonly chinRow: number; readonly zoneRows: number; readonly bandHalf: number }
export interface NeckViewMeasure { readonly rowStep: number; readonly chinWidth: number }
export const NECK_ROW_STEP_MAX = 12;
export function neckViewMeasure(a: NeckViewInput): NeckViewMeasure {
  const { img, bg, chinRow, zoneRows, bandHalf } = a, px = img.rgba, cx = img.w >> 1;
  const isBg = (i: number): boolean => Math.abs(px[i]! - bg[0]) + Math.abs(px[i + 1]! - bg[1]) + Math.abs(px[i + 2]! - bg[2]) < 12;
  const lum = (i: number): number => 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!;
  const widths: number[] = [], lums: number[] = [];
  for (let y = chinRow + 2; y <= chinRow + zoneRows && y < img.h; y++) {
    let w = 0, s = 0, n = 0;
    for (let x = 0; x < img.w; x++) { const i = (y * img.w + x) * 4; if (!isBg(i)) { w++; if (Math.abs(x - cx) <= bandHalf) { s += lum(i); n++; } } }
    widths.push(w); lums.push(n ? s / n : NaN);
  }
  let rowStep = 0; for (let i = 1; i < lums.length; i++) if (Number.isFinite(lums[i]) && Number.isFinite(lums[i - 1])) rowStep = Math.max(rowStep, Math.abs(lums[i]! - lums[i - 1]!));
  const w0 = Math.max(1, widths[0] ?? 1);
  return { rowStep, chinWidth: w0 };
}

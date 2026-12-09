/**
 * DÉTECTEUR DE FRAGMENTS DE REFLET CEL (passe 36) — les bandes de reflet des grosses mèches (`src/render/face/hair-lock.ts:114`, rendu cel) sont des polygones remplis `ra.highlight`, liseré `miter`, opacité 0,95.
 * Sur une mèche dont l'axe fait des boucles (ou très courbe), la bande devient une série de petits polygones fermés à ≥ 10 sommets, plus petits que 6 % de la largeur de la tête : des « fragments blancs désordonnés »
 * (graine 7 : 57 ; graines 1, 3, 6, 14, 20 : 32 à 79 ; têtes sans bande ou à bandes continues : 0 à 4). Lecture du SVG compilé : aucune dépendance au moteur de cheveux.
 */
const BAND = /<path d="([^"]+)" fill="#[0-9a-f]{6}" stroke="#[0-9a-f]{6}" stroke-width="[\d.]+" stroke-linejoin="miter" opacity="0\.95"\/>/g;
export interface BandReport { readonly bands: number; readonly fragments: number }
export function bandFragments(svg: string, headWidth: number): BandReport {
  let bands = 0; let fragments = 0;
  for (const m of svg.matchAll(BAND)) {
    bands++;
    const pts = [...m[1]!.matchAll(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g)].map((p) => [Number(p[1]), Number(p[2])] as const);
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
    const ext = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (ext < 0.06 * headWidth && pts.length >= 10) fragments++;
  }
  return { bands, fragments };
}
export const BAND_FRAGMENTS_OK_MAX = 10;

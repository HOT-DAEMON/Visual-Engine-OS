/**
 * Itération 20 : couche de vérification de GÉOMÉTRIE — la tête est-elle tranchée ? Jusqu'à l'itération 19 aucun critère d'image ne détectait une tête coupée par une droite (`BODY-JUNCTIONS-19-REMAINING.md`, défaut 1).
 * Mesure sur les deux couches rendues sur le même fond : un pixel de la tête dont le voisin du dessous n'est pas dans la tête ET n'est dans AUCUNE couche (fond visible) est un pixel de BORD EXPOSÉ ; une suite de ces pixels sur la même
 * rangée est un bord horizontal exposé. Un contour naturel (menton, mâchoire, base des cheveux) est courbe : ses suites sont courtes ; une tête tranchée par une droite donne une suite de l'ordre de la largeur de la tête.
 * Mesure : plus longue suite, en hauteurs de tête. Seuil `HEAD_CUT_MAX_H` = 0,125 : plage mesurée (`artefacts/body-20/mesures/head-cut-*.jsonl`) : nouvelle découpe de 0,009 à 0,110 h (11 hôtes × 90°, 150°, 180° = 33 cas) ; ancienne coupe de 0,106 à 0,284 h (14 cas).
 * Un bord posé sur le cou du corps (nuque) n'est PAS exposé : le voisin du dessous est dans la couche du corps.
 */
import type { Raster } from './neck-top';
export const HEAD_CUT_MAX_H = 0.125;
export interface HeadCutMeasure { readonly longestRun: number; readonly runH: number; readonly row: number; readonly ok: boolean }
const bgAt = (r: Raster, i: number, bg: readonly number[], tol: number): boolean => Math.abs(r.rgba[i]! - bg[0]!) + Math.abs(r.rgba[i + 1]! - bg[1]!) + Math.abs(r.rgba[i + 2]! - bg[2]!) < tol;
/**
 * `head` : couche tête seule ; `body` : couche corps seule ; `bg` : fond ; `hPx` : hauteur de tête en pixels.
 * Limite mesurée (voir `docs/BODY-JUNCTIONS-20.md`) : l'ancienne coupe donne 0,106 h (hôte 42, 180°) et 0,117 h (hôte 21, 180°), sous le seuil : le critère ne la détecte pas dans ces cas (12 cas sur 14 détectés). Le critère ne voit pas non plus un bloc de peau posé sur le cou (hôte 1 de dos, `artefacts/body-20/03.png`). Une variante qui ne compte que les bords sans trait a été essayée et abandonnée : sur une peau sombre (hôte 13) la peau elle-même est de la couleur d'un trait.
 */
export function headCutMeasure(head: Raster, body: Raster, bg: readonly [number, number, number], hPx: number, tol = 12): HeadCutMeasure {
  let best = 0, row = -1;
  for (let y = 0; y < head.h - 1; y++) {
    let run = 0;
    for (let x = 0; x < head.w; x++) {
      const i = (y * head.w + x) * 4, j = ((y + 1) * head.w + x) * 4;
      const exposed = !bgAt(head, i, bg, tol) && bgAt(head, j, bg, tol) && bgAt(body, j, bg, tol);
      if (exposed) { run++; if (run > best) { best = run; row = y; } } else run = 0;
    }
  }
  return { longestRun: best, runH: best / hPx, row, ok: best / hPx <= HEAD_CUT_MAX_H };
}

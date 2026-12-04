/**
 * Itération 19 : couche de vérification de GÉOMÉTRIE — voit-on l'intérieur du tube du cou ? Sur le G-buffer (aucun ombrage), un pixel de peau du cou dont la normale vue regarde à l'opposé de la caméra (nz < −0,3) est un pixel d'INTÉRIEUR de l'enveloppe : le tube
 * est ouvert au sommet et le mur arrière commence plus bas que le mur avant (axe du cou penché par la lordose) : la caméra voit l'intérieur du mur avant. Mesure : nombre de ces pixels, et leur plus grande hauteur dans une colonne (px de G-buffer). Rendu : bande sombre violette de 25 px à 135° et de dos.
 * Seuil : 0 pixel d'intérieur de plus de `NECK_INTERIOR_MAX_ROWS` rangées de haut dans une colonne ; valeur choisie sans étude du bruit : observé 0 rangée avec `neckTopFlat` = 1 (hôtes 3 et 11, 13 archétypes, 135° et 180°, 52 cas) et 33 à 48 rangées sans (26 cas, hôte 11).
 */
import type { GBuffer } from '../body/volume/gbuffer';
export const NECK_INTERIOR_MAX_ROWS = 3;
/** nz de la normale vue en deçà duquel un pixel est de l'intérieur : l'intérieur mesuré a nz ≈ −0,96 ; la bordure de silhouette, où la normale interpolée passe un peu sous 0, est écartée (une colonne isolée de 16 pixels à 160° dans la mesure à 0). */
export const NECK_INTERIOR_NZ = -0.3;
export interface NeckInteriorMeasure { readonly neckPixels: number; readonly interior: number; readonly maxRows: number; readonly ok: boolean }
/** `ids` : propriétaires du cou (défaut : `neck`). */
export function neckInterior(g: GBuffer, ids: readonly string[] = ['neck']): NeckInteriorMeasure {
  const own = new Set(g.ids.map((n, i) => (ids.includes(n) ? i : -1)).filter((i) => i >= 0));
  let neckPixels = 0, interior = 0, maxRows = 0;
  for (let px = 0; px < g.W; px++) {
    let run = 0;
    for (let py = 0; py < g.Hh; py++) {
      const k = py * g.W + px, id = g.id[k]!;
      if (id >= 0 && own.has(id)) { neckPixels++; if (g.nz[k]! < NECK_INTERIOR_NZ) { interior++; run++; if (run > maxRows) maxRows = run; continue; } }
      run = 0;
    }
  }
  return { neckPixels, interior, maxRows, ok: maxRows <= NECK_INTERIOR_MAX_ROWS };
}

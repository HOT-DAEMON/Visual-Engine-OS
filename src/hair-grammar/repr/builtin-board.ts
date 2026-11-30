import cornrow from '../profiles/cornrow_long_side.ribbons.json';
import curled from '../profiles/curled_updo.ribbons.json';
import layered from '../profiles/layered_dark_fringe.ribbons.json';
import messy from '../profiles/messy_fringe.ribbons.json';
import topKnot from '../profiles/tousled_top_knot.ribbons.json';
import pompadour from '../profiles/undercut_pompadour.ribbons.json';
import wavy from '../profiles/wavy_swept.ribbons.json';
import type { RibbonProfile } from '../ribbon';
import { faithfulRepresentation } from './build';
import { registerRepresentation } from './registry';
import type { HairRepresentation } from './types';

/**
 * Cellules 05-12 de la planche (rangées 2 et 3), extraites par `analyze-cell.py` + `trace-bands.py` d'après `scripts/hair-grammar/cells/NN-*.json` (générées par `make-cell-cfg.py` à partir de repères MESURÉS à la grille).
 * Sept cellules sur huit : la 11 est presque de face (aucun contour lointain exploitable par `fitYaw`), non extraite (docs/HAIR-BOARD-ROWS-REMAINING.md). Même vue que 01-04 : trois-quarts, œil proche à droite de l'image.
 */
const EXTRACTOR = 'scripts/hair-grammar/analyze-cell.py';
const cell = (id: string, P: unknown, source: string, note: string): HairRepresentation => faithfulRepresentation(id, P as RibbonProfile, { kind: 'reference-extraction', source, extractor: EXTRACTOR, note });
export const BOARD: readonly HairRepresentation[] = [
  cell('ref-05-messy_fringe', messy, 'cellule 05 (planche, rangée 2, colonne 1)', 'frange sombre en éventail sur le front, côtés dégradés, œil proche partiellement masqué (solid_exclude_boxes sur l\'iris)'),
  cell('ref-06-wavy_swept', wavy, 'cellule 06 (planche, rangée 2, colonne 2)', 'coupe blonde ondulée balayée vers l\'arrière, mèche en S au front'),
  cell('ref-07-undercut_pompadour', pompadour, 'cellule 07 (planche, rangée 2, colonne 3)', 'banane lisse, côté rasé en demi-teinte, longue mèche latérale devant l\'oreille'),
  cell('ref-08-curled_updo', curled, 'cellule 08 (planche, rangée 2, colonne 4)', 'chignon bas bouclé, tresse de côté, barrette, mèches bouclées en liberté ; œil lointain partiellement recouvert'),
  cell('ref-09-tousled_top_knot', topKnot, 'cellule 09 (planche, rangée 3, colonne 1)', 'mèches claires ébouriffées, petit chignon sur le dessus'),
  cell('ref-10-layered_dark_fringe', layered, 'cellule 10 (planche, rangée 3, colonne 2)', 'coupe dégradée sombre à frange en pointes, œil lointain caché par la frange'),
  cell('ref-12-cornrow_long_side', cornrow, 'cellule 12 (planche, rangée 3, colonne 4)', 'tresses collées (cornrows) d\'un côté, longues mèches lisses de l\'autre ; bouts coupés au bas de la planche'),
];
for (const r of BOARD) registerRepresentation(r);

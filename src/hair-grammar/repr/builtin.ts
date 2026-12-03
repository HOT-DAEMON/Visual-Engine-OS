import side from '../profiles/side_sweep.ribbons.json';
import swept from '../profiles/swept_back.ribbons.json';
import tousled from '../profiles/tousled.ribbons.json';
import undercut from '../profiles/undercut_bun.ribbons.json';
import type { RibbonProfile } from '../ribbon';
import { DEFAULT_ANCHOR, faithfulRepresentation } from './build';
import { BOARD } from './builtin-board';
import { HAIR_REFS } from './builtin-refs';
import { HAIR_REFS_FRONT } from './builtin-refs-front';
import { registerRepresentation } from './registry';
import type { HairRepresentation } from './types';

/** Les quatre profils extraits des cellules 01-04 (`scripts/hair-grammar/analyze-*.py`), déclarés comme niveaux FIDÈLES. Importer ce module les enregistre. Vue : trois-quarts tourné vers la gauche de l'image (docs/HAIR-GRAMMAR-02/03.md), œil proche à droite de l'image ; le lacet n'est pas stocké, il se mesure (`restitute.ts`). */
const EXTRACTOR = 'scripts/hair-grammar/analyze-cell.py';
export const BUILTIN: readonly HairRepresentation[] = [
  faithfulRepresentation('ref-01-tousled', tousled as unknown as RibbonProfile, { kind: 'reference-extraction', source: 'cellule 01 (planche de coiffures)', extractor: EXTRACTOR }),
  faithfulRepresentation('ref-02-side_sweep', side as unknown as RibbonProfile, { kind: 'reference-extraction', source: 'cellule 02 (planche de coiffures)', extractor: EXTRACTOR }, DEFAULT_ANCHOR),
  faithfulRepresentation('ref-03-swept_back', swept as unknown as RibbonProfile, { kind: 'reference-extraction', source: 'cellule 03 (planche de coiffures)', extractor: EXTRACTOR }),
  faithfulRepresentation('ref-04-undercut_bun', undercut as unknown as RibbonProfile, { kind: 'reference-extraction', source: 'cellule 04 (planche de coiffures, rangée 1, colonne 4)', extractor: EXTRACTOR, note: 'chignon bas + côtés rasés + longue mèche latérale ; extraction avec solid_exclude_boxes (œil lointain)' }),
];
for (const r of BUILTIN) registerRepresentation(r);
/** Cellules 05-12 (rangées 2 et 3) : `builtin-board.ts` ; images de `references/hair/` : `builtin-refs.ts`. Importer ce module enregistre aussi celles-là. */
export const ALL_BUILTIN: readonly HairRepresentation[] = [...BUILTIN, ...BOARD, ...HAIR_REFS, ...HAIR_REFS_FRONT];

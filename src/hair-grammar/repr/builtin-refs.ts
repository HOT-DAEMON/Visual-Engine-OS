import braided from '../profiles/braided_updo.ribbons.json';
import type { RibbonProfile } from '../ribbon';
import { faithfulRepresentation } from './build';
import { registerRepresentation } from './registry';
import type { HairRepresentation } from './types';

/**
 * Coiffures extraites des IMAGES de `references/hair/` (une image = une coiffure), par `analyze-cell.py` + `trace-bands.py` d'après `scripts/hair-grammar/cells/hNN-*.json` (générées par `make-ref-cfg.py`
 * à partir de repères mesurés à la grille sur l'image d'origine, puis ramenés à l'échelle de la planche par `image_scale`). Ce sont des DESSINS AU CRAYON OMBRÉS sur papier uni : l'encre est trop rare pour
 * la couche `ribbons` (qui ne rend qu'un squelette de creux), c'est la couche `bands` (bandes iso-ton) qui les restitue ; `trace_hair_only` l'a limitée aux cheveux (aucun trait de visage) : passer
 * `hair.reference = { id, layers: 'bands' }`. Docs : docs/HAIR-REFS-IMAGES.md.
 */
const EXTRACTOR = 'scripts/hair-grammar/analyze-cell.py + trace-bands.py (trace_hair_only, hair_mask_paper_t, image_scale)';
export const HAIR_REFS: readonly HairRepresentation[] = [
  faithfulRepresentation('ref-h09-braided_updo', braided as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/09.jpg', extractor: EXTRACTOR,
    note: 'chignon de tresses plaquées (box braids) + longues tresses latérales ; trois-quarts, œil proche à droite ; tresses frontales et du côté lointain coupées au polygone de visage ; bas de la grande tresse coupé à y=640 de l\'image',
  }),
];
for (const r of HAIR_REFS) registerRepresentation(r);

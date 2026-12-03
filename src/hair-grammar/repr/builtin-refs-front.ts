import curlyAfroCrown from '../profiles/curly_afro_crown.ribbons.json';
import curlyHighPuff from '../profiles/curly_high_puff.ribbons.json';
import type { RibbonProfile } from '../ribbon';
import { faithfulRepresentation } from './build';
import { registerRepresentation } from './registry';
import type { HairRepresentation, ReprAnchor } from './types';

/**
 * Coiffures extraites d'IMAGES de FACE de `references/hair/` (passe 18, docs/HAIR-PASS18.md) : même chaîne que `builtin-refs.ts` (`make-ref-cfg.py` + `ref-table-frontal.py` → `analyze-cell.py` → `trace-bands.py`),
 * mais l'ancre est `pose: 'frontal'` : pas de lacet à ajuster (0°, `fitYaw`), l'œil proche est l'œil à DROITE de l'image, le contour « lointain » est le bord gauche du visage ; elles ne sont restituées que tête de face
 * (lacet nul), sur l'œil DESSINÉ du moteur (orbite), et seulement si la largeur du visage reste à `contourTolU` de celle de la référence. Rendues par la couche `bands` (crayon).
 */
export const FRONTAL: ReprAnchor = { eye: 'imageRight', pose: 'frontal', contourTolU: 0.08 };
/** Contour du visage de la référence 14 (`ref-table-frontal.py`, `poly`), gonflé de 4 %, en (u, v) du profil : fond sombre sous le visage du moteur (cf. `jawBacking`). */
const JAW_RING_14: readonly (readonly [number, number])[] = [[-0.445,-0.17],[-0.332,-0.215],[-0.185,-0.226],[-0.038,-0.215],[0.075,-0.17],[0.109,-0.057],[0.115,0.079],[0.109,0.22],[0.086,0.344],[0.03,0.446],[-0.06,0.508],[-0.185,0.531],[-0.309,0.508],[-0.399,0.446],[-0.462,0.344],[-0.49,0.22],[-0.495,0.079],[-0.484,-0.057]];
const EXTRACTOR = 'scripts/hair-grammar/analyze-cell.py + trace-bands.py (trace_hair_only, hair_mask_paper_t, image_scale)';
export const HAIR_REFS_FRONT: readonly HairRepresentation[] = [
  faithfulRepresentation('ref-h08-curly_high_puff', curlyHighPuff as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/08.jpg', extractor: EXTRACTOR,
    note: 'queue haute bouclée + boucles lâches sur les côtés ; de face, crayon clair sur papier blanc ; col roulé, boucles d\'oreille et collier exclus (hors périmètre)',
  }, FRONTAL),
  { ...faithfulRepresentation('ref-h14-curly_afro_crown', curlyAfroCrown as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/14.jpg', extractor: EXTRACTOR,
    note: 'afro de boucles serrées noires, de face ; fleurs, perles pendantes, collier et épaules hors périmètre (les fleurs claires restent des lacunes dans la masse, documentées) ; haut de la masse coupé par le haut de l\'image',
  }, FRONTAL), jawBacking: JAW_RING_14 },
];
for (const r of HAIR_REFS_FRONT) registerRepresentation(r);

import blondCurlCrown from '../profiles/blond_curl_crown.ribbons.json';
import braidedLocksCenter from '../profiles/braided_locks_center.ribbons.json';
import curlyAfroCrown from '../profiles/curly_afro_crown.ribbons.json';
import curlyHighPuff from '../profiles/curly_high_puff.ribbons.json';
import curlyTwinPuffs from '../profiles/curly_twin_puffs.ribbons.json';
import flipBob from '../profiles/flip_bob.ribbons.json';
import himeTwinBuns from '../profiles/hime_twin_buns.ribbons.json';
import type { RibbonProfile } from '../ribbon';
import { faithfulRepresentation } from './build';
import { registerRepresentation } from './registry';
import type { HairRepresentation, ReprAnchor } from './types';

/**
 * Coiffures extraites d'IMAGES de FACE de `references/hair/` (passe 18, docs/HAIR-PASS18.md ; passe 20 : 43 et 06, docs/HAIR-PASS20.md) : même chaîne que `builtin-refs.ts` (`make-ref-cfg.py` + `ref-table-frontal.py` → `analyze-cell.py` → `trace-bands.py`),
 * mais l'ancre est `pose: 'frontal'` : pas de lacet à ajuster (0°, `fitYaw`), l'œil proche est l'œil à DROITE de l'image, le contour « lointain » est le bord gauche du visage ; elles ne sont restituées que tête de face
 * (lacet nul), sur l'œil DESSINÉ du moteur (orbite), et seulement si la largeur du visage reste à `contourTolU` de celle de la référence. Rendues par la couche `bands` (crayon).
 */
export const FRONTAL: ReprAnchor = { eye: 'imageRight', pose: 'frontal', contourTolU: 0.08 };
/** Contour du visage de la référence 14 (`ref-table-frontal.py`, `poly`), gonflé de 4 %, en (u, v) du profil : fond sombre sous le visage du moteur (cf. `jawBacking`). */
const JAW_RING_14: readonly (readonly [number, number])[] = [[-0.445,-0.17],[-0.332,-0.215],[-0.185,-0.226],[-0.038,-0.215],[0.075,-0.17],[0.109,-0.057],[0.115,0.079],[0.109,0.22],[0.086,0.344],[0.03,0.446],[-0.06,0.508],[-0.185,0.531],[-0.309,0.508],[-0.399,0.446],[-0.462,0.344],[-0.49,0.22],[-0.495,0.079],[-0.484,-0.057]];
/** Contour du visage de 06 (`jaw-ring.py`, même formule que `JAW_RING_14`), en (u, v) du profil : fond sous le visage du moteur (cf. `jawBacking`). */
const JAW_RING_06: readonly (readonly [number, number])[] = [[0.013,-0.399],[0.052,-0.36],[0.097,-0.26],[0.123,-0.179],[0.188,-0.153],[0.21,-0.108],[0.207,0.015],[0.194,0.144],[0.175,0.273],[0.123,0.402],[0.042,0.483],[-0.071,0.525],[-0.2,0.535],[-0.329,0.525],[-0.426,0.483],[-0.517,0.402],[-0.578,0.289],[-0.607,0.176],[-0.61,0.047],[-0.601,-0.05],[-0.555,-0.108],[-0.458,-0.147],[-0.362,-0.153],[-0.265,-0.16],[-0.213,-0.186],[-0.168,-0.26],[-0.087,-0.341],[-0.032,-0.386]];
/** Crâne de la référence 04 (au-dessus de la ligne des yeux, sous les chignons et la frange ; `references/hair/04.jpg`, px relus sur grille puis convertis : u = (x·0,24 − 112,8) / 109, v = (y·0,24 − 145,7) / 109), en (u, v) du profil : fond sombre DÉDUIT derrière la masse extraite, pour combler la fente de papier entre le dôme du moteur et les cheveux (cf. `jawBacking`, ici cranien : la nuque reste visible, les flancs remontent vers l'intérieur du crâne (le bord bas est CACHÉ par le visage du moteur : un bord bas droit, ou des flancs descendus jusqu'aux yeux, laissaient des coins sombres rectilignes à côté du visage) ; le coin de papier entre le visage du moteur, plus étroit, et les mèches latérales reste VISIBLE (écart de proportions, documenté)). */
const SCALP_RING_04: readonly (readonly [number, number])[] = [[-0.45,-0.12],[-0.62,-0.3],[-0.64,-0.43],[-0.572,-0.368],[-0.484,-0.467],[-0.33,-0.522],[-0.11,-0.566],[0.11,-0.522],[0.26,-0.43],[0.33,-0.3],[0.12,-0.12]];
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
  faithfulRepresentation('ref-h43-curly_twin_puffs', curlyTwinPuffs as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/43.jpg', extractor: EXTRACTOR,
    note: 'deux touffes de boucles serrées noires (afro puffs jumelles) + raie centrale tressée ; de face, fond blanc uni, peau brun moyen ; pinces, anneaux d\'oreilles et capuche exclus (hors périmètre) ; sommet des touffes coupé par le bord haut de l\'image (y = 1) ; pas de `jawBacking` : la référence montre du papier blanc à côté des joues, un fond sombre y serait faux',
  }, FRONTAL),
  { ...faithfulRepresentation('ref-h06-voluminous_flip_bob', flipBob as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/06.jpg', extractor: EXTRACTOR,
    note: 'carré bouclé dégradé, raie latérale, frange balayée, bouts retroussés vers l\'extérieur ; rendu 3D de face, fond gris clair uni ; pull et collier exclus (hors périmètre) ; les anneaux d\'oreilles restent en fins cercles dans la masse (non séparables par la luminance)',
  }, FRONTAL), jawBacking: JAW_RING_06 },
  faithfulRepresentation('ref-h16-blond_curl_crown', blondCurlCrown as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/16.jpg', extractor: 'scripts/hair-grammar/segment-hair.py (teinte/couleur OKLab + matting) + analyze-cell.py + trace-bands.py',
    note: 'boucles courtes blondes en couronne, tempes et nuque dégagées ; de face (légèrement tournée), fond noir, peau brun foncé : cheveux isolés par segmentation couleur (gris d\'extraction), créoles, collier et épaules hors périmètre ; sommet et bord gauche coupés par le cadre de l\'image ; pas de `jawBacking` : la référence montre le fond noir à côté des joues',
  }, FRONTAL),
  { ...faithfulRepresentation('ref-h41-braided_locks_center', braidedLocksCenter as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/41.jpg', extractor: 'scripts/hair-grammar/segment-hair.py (couleur OKLab + matting) + analyze-cell.py + trace-bands.py',
    note: 'locks et tresses mi-longues, raie en couronne, tempes et oreille dégagées ; de face, peau brun foncé, fond ornemental (arche crème / gris-violet) : cheveux isolés par segmentation couleur ; col noir, bijoux et épaules hors périmètre ; extraction COUPÉE à y = 480 (les deux longues tresses sur le buste, de même teinte que le col, sont tronquées) ; pas de `jawBacking` (essayé : l\'anneau gonflé du contour du visage donne une bande noire dure qui cache les oreilles ; voir docs/HAIR-SEGMENT-REMAINING.md)',
  }, FRONTAL), straightEdgeMax: 0.27 },   // mèches pendantes presque verticales dans la référence (mesuré 0,22-0,25 sur 3 graines)
  // passe 22 (docs/HAIR-PASS22.md)
  { ...faithfulRepresentation('ref-h04-hime_twin_buns', himeTwinBuns as unknown as RibbonProfile, {
    kind: 'reference-extraction', source: 'references/hair/04.jpg', extractor: 'scripts/hair-grammar/segment-hair.py (couleur OKLab + matting, `flat_gray` pour les chouchous) + analyze-cell.py + trace-bands.py',
    note: 'deux chignons hauts symétriques (chouchous rendus en liens sombres), frange droite balayée vers la gauche (front dégagé à droite), longues mèches latérales « hime » ; style anime à contour noir, de face, fond jaune ; anneaux d\'oreilles, col et bretelles noirs exclus ; extraction coupée à y = 905 (pointes des mèches latérales) ; pas de fond sous le MENTON (la référence montre le fond jaune à côté des joues) mais un fond CRÂNIEN déduit (`jawBacking` sur l\'anneau du crâne, au-dessus de la ligne des yeux) qui comble la fente de papier entre le dôme du moteur et la masse',
  }, FRONTAL), jawBacking: SCALP_RING_04 },
];
for (const r of HAIR_REFS_FRONT) registerRepresentation(r);

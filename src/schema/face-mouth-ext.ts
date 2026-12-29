import { z } from 'zod';
import { Hex, Unit } from './primitives';
import { MouthSculpt } from './face-mouth-sculpt';
import { archShape, gumTissueShape, MouthIsthmus, toothAnomalyShape } from './face-mouth-rich';
import { ApertureLocal, MouthVis, MouthFinishVis, MouthSurface, PALETTE_NAMES, furrowsPlusShape, lipsPlusShape, tonguePlusShape } from './face-mouth-ext2';

/**
 * EXTENSIONS DE LA BOUCHE (docs/MOUTH-ENGINE.md). Principe : `FaceMouth` reste l'UNIQUE source de l'existant (`upperLip`, `lowerLip`, `width`,
 * `cupid`, `teeth`, `gums`, `tongue`, `color`…) ; ces sous-objets n'ajoutent que ce qui n'existait pas, et TOUS leurs défauts sont NEUTRES :
 * tant que `lips.mode`, `dentition.mode`, `oral.mode`, `repr.mode` valent leur défaut et que `aperture`/`commissure` sont à zéro, le rendu est
 * identique à l'octet près (garde : `tests/mouth-ext-neutral.test.ts`).
 *
 * VISIBILITÉ ≠ INTENSITÉ. `geo` = présence du relief (la géométrie est-elle construite ?), `ink` = présence du trait / de la séparation dessinée,
 * `light` = présence du modelé (ombres, reflets). Chaque canal vaut 0 (absent) → 1 (plein). `intensity` est l'amplitude de l'élément QUAND il est
 * présent (0,5 = neutre). Un relief peut donc être présent et très discret (geo 1, intensity 0,1), ou fort mais sans trait (ink 0, intensity 1).
 */
export { MouthVis };
export type MouthVis = z.infer<typeof MouthVis>;
const vis = (geo = 1, ink = 1, light = 1, intensity = 0.5): z.ZodDefault<typeof MouthVis> => MouthVis.default({ geo, ink, light, intensity });
const Signed = z.number().min(-1).max(1);
const Seed = z.number().int().min(0).max(0xffffffff);

/** A. Anatomie des lèvres (T1) : régions, vermillon, roulement, fente, reliefs sous-labiaux, sillons. `legacy` = rien de plus que les deux polygones. */
export const MouthLips = z
  .object({
    mode: z.enum(['legacy', 'detailed']).default('legacy'),
    /** Régions de la lèvre supérieure : centre (entre les pics de l'arc), latérales gauche/droite de l'IMAGE ; volume du tubercule médian. 0,5 = neutre. */
    regions: z.object({ center: Unit.default(0.5), lateralLeft: Unit.default(0.5), lateralRight: Unit.default(0.5), tubercleVolume: Unit.default(0.5) }).strict().default({}),
    /** Vermillon : hauteur visible de la bande rouge, netteté du bord (liseré clair de la jonction peau/vermillon), humidité de la muqueuse (bord interne). */
    vermilion: z.object({ height: Unit.default(0.5), border: Unit.default(0.5), wet: Unit.default(0.3) }).strict().default({}),
    /** Projection : −1 rentrée, 0 neutre, +1 projetée. De FACE elle se lit par le modelé (reflet, ombre de contact) ; le profil relève de T6 (3D). */
    projection: Signed.default(0),
    /** Affaissement de la lèvre inférieure (0 aucun → 1 prononcé) : le bord bas descend, davantage vers les commissures. */
    sag: Unit.default(0),
    /** Roulement : −1 lèvres retroussées vers l'extérieur (vermillon élargi + muqueuse visible), 0 neutre, +1 roulées vers l'intérieur (vermillon avalé par la peau). */
    roll: Signed.default(0),
    /** Lèvre fendue : `amount` = hauteur de la fente (0 absente), `offset` = −1 gauche de l'image … +1 droite (0 = médiane), `scar` = relief de la cicatrice. */
    cleft: z.object({ amount: Unit.default(0), offset: Signed.default(0), scar: Unit.default(0.4) }).strict().default({}),
    /** Reliefs sous la lèvre inférieure : sillon mentolabial, relief central, deux reliefs latéraux INDÉPENDANTS (bosses du mentonnier), arrondi des bosses. */
    sublabial: z.object({ sulcus: Unit.default(0.4), center: Unit.default(0.3), bumpLeft: Unit.default(0), bumpRight: Unit.default(0), roundness: Unit.default(0.5) }).strict().default({}),
    /** Sillons verticaux fins des lèvres : densité, profondeur, longueur (part de l'épaisseur), irrégularité, graine (rendu déterministe). */
    furrows: z.object({ density: Unit.default(0.4), depth: Unit.default(0.3), length: Unit.default(0.5), irregularity: Unit.default(0.4), seed: Seed.default(1), ...furrowsPlusShape }).strict().default({}),
    ...lipsPlusShape,
    vis: z
      .object({ regions: vis(1, 0.5, 1, 0.5), vermilionBorder: vis(1, 0.6, 1, 0.5), furrows: vis(1, 0.5, 1, 0.5), sublabial: vis(1, 0.3, 1, 0.5), philtral: vis(1, 0.3, 1, 0.5), commissure: vis(1, 0.4, 1, 0.5), cleft: vis(1, 0.7, 1, 0.5), transition: vis(1, 0.4, 1, 0.5) })
      .strict()
      .default({}),
  })
  .strict();

/**
 * B. Fente labiale (T1) INDÉPENDANTE de la largeur de la bouche : `span` = part de la largeur occupée par l'ouverture (1 = toute la bouche, neutre),
 * `shape` = −1 triangulaire (ouverte au centre) … 0 elliptique (neutre) … +1 rectangulaire, `centerBias` = hauteur centrale relative, `edge` = hauteur latérale
 * relative, `irregularity` = ondulation du profil (graine `seed`). Neutre : tout à son défaut (le profil vaut exactement 1).
 */
export const MouthAperture = z
  .object({ span: Unit.default(1), shape: Signed.default(0), centerBias: Unit.default(0.5), edge: Unit.default(0.5), irregularity: Unit.default(0), seed: Seed.default(1), local: ApertureLocal.default({}), lineWeight: Unit.default(0.5), vis: vis(1, 1, 1, 0.5) })
  .strict();

/** C. Commissures (T1) : profondeur du modelé, pincement (−1) / étirement (+1) / 0 relâché, creux (fossette), plis courts. Tout à 0 = ombre simple historique. */
export const MouthCommissure = z.object({ depth: Unit.default(0), pinch: Signed.default(0), dimple: Unit.default(0), crease: Unit.default(0) }).strict();

export const TOOTH_FAMILIES = ['natural', 'square', 'round', 'triangular', 'shark', 'continuous', 'spaced', 'irregular', 'exaggerated'] as const;
export type ToothFamily = (typeof TOOTH_FAMILIES)[number];

/**
 * D. Système dentaire (T2). `bands` = bandes historiques ; `individual` = dents individuelles (centrales, latérales, canines, prémolaires, molaires).
 * Les `teeth.upper/lower` et `gums` de `FaceMouth` restent le multiplicateur de visibilité (UNE source) : la hauteur d'une dent est celle de la bande
 * historique × son facteur de famille. Trois notions DISTINCTES : densité (`count`), espacement géométrique (`spacing`, `medianGap`), continuité
 * visuelle (`separation` : traits qui séparent les dents dans le style graphique). `null` = valeur de la famille.
 */
const Missing = z.number().int().min(-8).max(8).refine((n) => n !== 0, 'les emplacements vont de ±1 (incisive centrale) à ±8');
export const MouthDentition = z
  .object({
    mode: z.enum(['bands', 'individual']).default('bands'),
    family: z.enum(TOOTH_FAMILIES).default('natural'),
    /** Dents visibles par arcade (paire : moitié de chaque côté, 2–16). */
    count: z.number().int().min(2).max(16).default(10),
    /** Tailles relatives par type de dent (0,5 = proportion de la famille). */
    sizes: z.object({ central: Unit.default(0.5), lateral: Unit.default(0.5), canine: Unit.default(0.5), premolar: Unit.default(0.5), molar: Unit.default(0.5) }).strict().default({}),
    width: Unit.default(0.5),
    crownHeight: Unit.default(0.5),
    /** Forme : pointe (0 bord plat → 1 pointe), arrondi des angles ; `null` = famille. */
    taper: Unit.nullable().default(null),
    corner: Unit.nullable().default(null),
    /** Espacement : −1 chevauchement … 0 contact … +1 grands espaces ; diastème médian (espace entre les deux centrales). */
    spacing: Signed.nullable().default(null),
    medianGap: Unit.default(0),
    irregularity: Unit.nullable().default(null),
    /** Inclinaison globale des couronnes (−1…+1) ; arcade inférieure plus ou moins régulière que la supérieure (0 = identique). */
    tilt: Signed.default(0),
    lowerIrregularity: Unit.default(0),
    /** Recouvrement vertical (overbite) : part de l'inférieure cachée par la supérieure. */
    overbite: Unit.default(0.3),
    seed: Seed.default(1),
    missing: z.array(Missing).max(8).default([]),
    broken: z.array(z.object({ slot: Missing, amount: Unit.default(0.5), kind: toothAnomalyShape.chipKind }).strict()).max(8).default([]),
    ...archShape,
    /**
     * Surcharges PAR DENT (4e passe) : `width`/`height` −1…+1 (±40 % / ±45 %), `shift` = décalage latéral (part de la largeur), `tilt` en degrés, `turn` = rotation axiale
     * (la dent « tourne » : largeur apparente réduite et bord décalé, comme une incisive en rotation), `taper`/`corner` = forme propre, `yellowing` = teinte propre.
     * `arch` = arcade visée (les deux par défaut). Vide = aucune surcharge : rendu identique.
     */
    /** Dents supérieures posées SUR la lèvre inférieure (visème FV/V, « f » de « faire ») : 0 = non, 1 = elles recouvrent la lèvre d'une demi-couronne. */
    tuck: Unit.default(0),
    teeth: z.array(z.object({ slot: Missing, arch: z.enum(['both', 'upper', 'lower']).default('both'), width: Signed.default(0), height: Signed.default(0), shift: Signed.default(0), tilt: z.number().min(-35).max(35).default(0), turn: Signed.default(0), taper: Unit.nullable().default(null), corner: Unit.nullable().default(null), yellowing: Unit.nullable().default(null), ...toothAnomalyShape }).strict()).max(16).default([]),
    /** Teinte : jaunissement, translucidité du bord libre, couleur imposée (null = émail). */
    tint: z.object({ yellowing: Unit.default(0.1), translucency: Unit.default(0.3), color: Hex.nullable().default(null) }).strict().default({}),
    /** Gencive individualisée : festons, papilles, hauteur de gencive visible au-dessus du collet. */
    gumline: z.object({ scallop: Unit.default(0.5), papilla: Unit.default(0.5), height: Unit.default(0.3), ...gumTissueShape }).strict().default({}),
    /** Style graphique : traits de séparation entre dents (null = famille), contour de chaque dent. */
    separation: Unit.nullable().default(null),
    outline: Unit.default(0.4),
    vis: vis(1, 1, 1, 0.5),
  })
  .strict();

/** E. Cavité, langue, palais (T3). `legacy` = ellipse historique. `tongue` = langue décomposée (pointe, corps, bords, sillon médian, courbure, torsion). */
export const MouthOral = z
  .object({
    mode: z.enum(['legacy', 'anatomical']).default('legacy'),
    tongue: z
      .object({ tip: Signed.default(0.3), bodyWidth: Unit.default(0.5), thickness: Unit.default(0.5), lift: Unit.default(0.2), curl: Signed.default(0), twist: Signed.default(0), groove: Unit.default(0.5), borders: Unit.default(0.5), papillae: Unit.default(0.2), wet: Unit.default(0.5), color: Hex.nullable().default(null), /** Dos relevé contre le voile (/k/ /g/). */ back: Unit.default(0), ...tonguePlusShape })
      .strict()
      .default({}),
    palate: z.object({ depth: Unit.default(0.5), rugae: Unit.default(0.3), softPalate: Unit.default(0.4) }).strict().default({}),
    isthmus: MouthIsthmus.default({}),
    /** Plancher buccal : assombrissement sous la langue. */
    floor: Unit.default(0.4),
    vis: z.object({ tongue: vis(1, 0.5, 1, 0.5), palate: vis(1, 0.3, 1, 0.5), gums: vis(1, 0.4, 1, 0.5) }).strict().default({}),
  })
  .strict();

export const LIP_FINISHES = ['natural', 'matte', 'satin', 'gloss', 'veryGloss', 'wet', 'velvet', 'metallic'] as const;
export type LipFinish = (typeof LIP_FINISHES)[number];

/**
 * F. Matériau et pigmentation (T5). Couleur de base = `FaceMouth.color` (inchangée) ; ici : pigmentation par lèvre, dégradé, contour (liner), luminosité,
 * brillance. La brillance, l'humidité et la rugosité ne modifient JAMAIS la couleur de base (test). `null` = valeur du fini choisi. `off` = rendu historique.
 */
export const MouthFinish = z
  .object({
    preset: z.enum([...LIP_FINISHES, 'off']).default('off'),
    gloss: Unit.nullable().default(null),
    wetness: Unit.nullable().default(null),
    roughness: Unit.nullable().default(null),
    upperColor: Hex.nullable().default(null),
    lowerColor: Hex.nullable().default(null),
    /** Dégradé : couleur d'arrivée, quantité, répartition (−1 périphérie plus colorée … +1 centre plus coloré). */
    gradient: z.object({ to: Hex.nullable().default(null), amount: Unit.default(0.5), center: Signed.default(0) }).strict().default({}),
    liner: z.object({ color: Hex.nullable().default(null), width: Unit.default(0.3), opacity: Unit.default(0.6) }).strict().default({}),
    luminosity: Signed.default(0),
    saturation: Signed.default(0),
    /** Rouge à lèvres NOMMÉ (priorité : couleurs par lèvre > palette > `mouth.color`), surface (grain, sécheresse, microrelief), visibilités propres. */
    palette: z.enum(PALETTE_NAMES).nullable().default(null),
    surface: MouthSurface.default({}),
    /** Modelé sculpté (reflets suivant la courbure, brillance par zone, noyau, liseré, plans) : voir `face-mouth-sculpt.ts`. */
    sculpt: MouthSculpt.default({}),
    vis: MouthFinishVis.default({}),
  })
  .strict();

export const LIP_REPRESENTATIONS = ['volumetric', 'minimal', 'minimalAsym', 'closureLine', 'partial', 'full', 'illustrative', 'hybrid'] as const;
export type LipRepresentation = (typeof LIP_REPRESENTATIONS)[number];

/** G. Représentation graphique (calque SÉPARÉ de la morphologie : un volume important peut n'être dessiné que par un trait). `volumetric` = historique. */
export const MouthRepr = z
  .object({ mode: z.enum(LIP_REPRESENTATIONS).default('volumetric'), lineWeight: Unit.default(0.5), lineColor: Hex.nullable().default(null), coverage: Unit.default(0.55), accent: Unit.default(0.5), seed: Seed.default(1) })
  .strict();

export type MouthLips = z.infer<typeof MouthLips>;
export type MouthAperture = z.infer<typeof MouthAperture>;
export type MouthCommissure = z.infer<typeof MouthCommissure>;
export type MouthDentition = z.infer<typeof MouthDentition>;
export type MouthOral = z.infer<typeof MouthOral>;
export type MouthFinish = z.infer<typeof MouthFinish>;
export type MouthRepr = z.infer<typeof MouthRepr>;

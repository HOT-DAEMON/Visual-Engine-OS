import { z } from 'zod';
import { Hex, Unit } from './primitives';

/**
 * EYE-05 — Profils de pupille. Chaque sous-bloc a UN rôle (contrat TODO-EYES-SYSTEMS-2 §2.5) et une valeur
 * par défaut NEUTRE : un œil qui ne les mentionne pas est rendu exactement comme avant (voir `isLegacyPupil`).
 */

/** Formes de pupille : un PROFIL géométrique, pas une exception du moteur (même contrat que la pupille ronde). */
export const PUPIL_SHAPES = ['round', 'slit_vertical', 'slit_horizontal', 'star', 'diamond', 'polygon', 'cross', 'keyhole', 'lens', 'teardrop', 'heart', 'crescent'] as const;
/**
 * Passe 47 — silhouettes ORGANIQUES (à côté des profils à sommets droits, jugés « trop géométriques ») : `lens` (fente féline à deux arcs, pointes fines : orientable à l'horizontale par `orientationDeg`), `teardrop` (goutte, pointe en haut),
 * `heart` (cardioïde, lobes en haut) et `crescent` (croissant, ouverture à droite). Mêmes contrats que les autres profils : rayon ≈ 1, centrées, bornées à l'iris, tournées / déformées / multipliées par `pupilContours`.
 */

/** EYE-05G — Réponse lumineuse : dépend de l'ESPÈCE ou du style, jamais supposée universelle. */
export const PUPIL_RESPONSE_MODELS = ['fixed', 'circular', 'vertical_slit', 'horizontal_slit'] as const;
export const PupilResponse = z
  .object({
    /** `fixed` : la pupille ne réagit pas (valeur historique). Les autres modèles lisent `light`. */
    model: z.enum(PUPIL_RESPONSE_MODELS).default('fixed'),
    /** Niveau de lumière ambiante vu par l'œil : 0 = obscurité (dilatation), 0,5 = neutre (taille nominale), 1 = éblouissement. */
    light: Unit.default(0.5),
    /** Passe 21 : part du niveau de lumière tirée de l'INTENSITÉ de la lumière de la scène (`LightVector.intensity`, 0-1). 0 = `light` seul (valeur historique) ; 1 = `light` est remplacé par l'intensité de la scène. */
    follow: Unit.default(0),
  })
  .strict();

/** EYE-05F — Bord de transition : netteté (flou du contour) et coloration (liseré teinté autour de la pupille). */
export const PupilEdge = z
  .object({
    softness: Unit.default(0),
    tint: Hex.nullable().default(null),
    /** Opacité du liseré teinté (sans effet si `tint` est null). */
    tintOpacity: Unit.default(0.55),
  })
  .strict();

/** Paramètres des profils à sommets : `star` (pointes), `polygon` (côtés), `cross` (épaisseur des bras). */
export const PupilLobes = z
  .object({
    /** Nombre de pointes (étoile) ou de côtés (polygone). */
    count: z.number().int().min(3).max(12).default(5),
    /** Étoile : rayon intérieur / extérieur. Croix : épaisseur des bras relative. */
    inner: z.number().min(0.12).max(0.9).default(0.45),
    /** 0 : sommets vifs ; 1 : sommets très arrondis (coupe de coins de Chaikin, 0 à 3 passes). */
    rounding: Unit.default(0),
    /** Passe 47 — courbure des côtés (étoile, polygone, losange, croix) : < 0 côtés CONCAVES (étoile scintillante à pointes effilées), > 0 côtés CONVEXES (coussin, fleur) ; 0 : côtés droits (rendu historique). */
    curve: z.number().min(-1).max(1).default(0),
  })
  .strict();

/** EYE-05H — Pupilles multiples : nombre, disposition, taille relative. */
export const PupilMultiple = z
  .object({
    count: z.number().int().min(1).max(5).default(1),
    /** `orbit` (passe 49) : la première pupille (maîtresse) au centre, les autres en anneau autour d'elle. */
    layout: z.enum(['ring', 'line', 'stack', 'orbit']).default('ring'),
    /** Écartement des pupilles par rapport au centre, relatif au rayon de l'iris. */
    spread: z.number().min(0.1).max(0.8).default(0.45),
    /** Taille de chaque pupille relativement à la pupille seule. */
    scale: z.number().min(0.25).max(1).default(0.55),
    /** Passe 49 — la première pupille est la MAÎTRESSE : les suivantes rapetissent de `taper` × 60 % (0 = clones de même taille, rendu historique). */
    taper: Unit.default(0),
    /** Passe 49 — orientation de chaque pupille selon sa place : rotation = `aim` × angle polaire de son décalage (1 = l'axe pointe vers l'extérieur, −1 = vers l'intérieur ; 0 = toutes alignées). Sans effet sur un disque rond. */
    aim: z.number().min(-1).max(1).default(0),
    /** Passe 49 — dispersion organique à graine : position (± 25 % de `spread`), taille (± 25 %) et rotation (± 15°) de chaque pupille (0 = disposition géométrique exacte). */
    scatter: Unit.default(0),
    /** Passe 49 — silhouette des pupilles SATELLITES (la maîtresse garde `shape`) : `same` = toutes identiques (rendu historique). */
    satellite: z.enum(['same', 'round', 'lens', 'teardrop', 'heart', 'crescent']).default('same'),
  })
  .strict();

/** EYE-05J — Déformation locale : écrasement, cisaillement, irrégularité du contour (harmoniques à graine, lisses). */
export const PupilDeform = z
  .object({
    /** > 0 : écrasée verticalement (largeur compensée) ; < 0 : étirée. */
    squash: z.number().min(-0.5).max(0.5).default(0),
    skew: z.number().min(-0.5).max(0.5).default(0),
    irregularity: Unit.default(0),
  })
  .strict();

/** EYE-05E — Centre pupillaire : décalage relatif au rayon de l'iris (l'iris reste centré sur le globe). */
export const PupilCenter = z
  .object({ x: z.number().min(-0.35).max(0.35).default(0), y: z.number().min(-0.35).max(0.35).default(0) })
  .strict();

/**
 * EYE-05K (passe 47) — PROFONDEUR de la pupille : une pupille n'est pas un aplat noir mais un trou sur le fond de l'œil. `core` : teinte profonde du cœur (nuit bleutée, vin, vert sombre…) que `focus` décale vers le bas, à l'opposé de l'ombre
 * de paupière ; `rim` : liseré INTERNE de lumière réfractée contre le bord ; `shade` : ombre portée de la paupière supérieure, qui assombrit le haut de la pupille. Valeurs neutres (`core`/`rim` nuls, `shade` 0) : rendu historique, octet pour octet.
 */
export const PupilDepth = z
  .object({
    core: Hex.nullable().default(null),
    /** Rayon du cœur teinté, en fraction du rayon de la pupille (le dégradé se fond jusqu'au bord). */
    coreSize: z.number().min(0.15).max(1).default(0.6),
    /** Décalage vertical du cœur : +1 = vers le bas (le quart du rayon), −1 = vers le haut. */
    focus: z.number().min(-1).max(1).default(0.3),
    coreOpacity: Unit.default(0.85),
    rim: Hex.nullable().default(null),
    /** Épaisseur du liseré interne, en fraction du rayon de la pupille. */
    rimWidth: z.number().min(0.03).max(0.35).default(0.1),
    rimOpacity: Unit.default(0.45),
    shade: Unit.default(0),
  })
  .strict();

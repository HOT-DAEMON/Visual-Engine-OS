import { z } from 'zod';
import { Hex, Unit } from './primitives';

/**
 * EYE-07 / EYE-01 — Microdétails de la sclère et des tissus (TODO-EYES-SYSTEMS-2 §2.7). Opt-in : `null` = rendu historique.
 * Chaque microdétail a une ÉCHELLE DE VISIBILITÉ : `lod.eyePixels` (largeur approximative de l'œil dans l'image finale) réduit puis
 * désactive les microstructures sans changer l'identité de l'œil (mêmes graines, mêmes positions pour les détails conservés).
 */
export const Vessels = z
  .object({
    /** EYE-07A. Densité (0 = aucun). */
    density: Unit.default(0.4),
    thickness: Unit.default(0.4),
    tint: Hex.default('#c4574e'),
    visibility: Unit.default(0.5),
    /** Probabilité / nombre de ramifications par tronc. */
    branching: Unit.default(0.6),
  })
  .strict();

export const TearFilm = z
  .object({
    /** EYE-07C / EYE-01 : humidité apparente (ménisque lacrymal + film spéculaire sur le globe). */
    wetness: Unit.default(0.5),
    /** Largeur du ménisque le long du bord inférieur. */
    meniscus: Unit.default(0.5),
    /** EYE-02G (passe 28, opt-in, 0 = aucun) : relief du bord lacrymal — liseré humide surélevé le long du bord inférieur, côté canthus interne (tiers interne), avec son ombre fine. Indépendant de `wetness`. */
    ridge: Unit.default(0),
  })
  .strict();

export const Microdetail = z
  .object({
    vessels: Vessels.nullable().default({}),
    /** EYE-07B : zones plus chaudes (rosées, près des canthi) et plus froides (ombre sous la paupière haute). */
    chroma: z.object({ warm: Unit.default(0.35), cool: Unit.default(0.25) }).strict().nullable().default({}),
    tearFilm: TearFilm.nullable().default({}),
    /** EYE-07H : occlusion locale (ombre de contact des paupières sur le globe). */
    occlusion: Unit.default(0.4),
    /** EYE-07F : petites marques facultatives (nombre). */
    imperfections: z.number().int().min(0).max(8).default(0),
    /** EYE-07E : irrégularité des bords palpébraux (ondulation du tarse + festonnage des glandes) ; `null` = bord parfait. Voir geometry/eye/edge-irregularity.ts. */
    edge: z.object({ irregularity: Unit.default(0.5), grain: Unit.default(0.5) }).strict().nullable().default(null),
    /** EYE-07G : petits plis cutanés des canthi (ridules du coin externe en éventail + naissance du pli naso-jugal) ; `null` = aucun. Voir geometry/eye/canthus-lines.ts. */
    canthusLines: z
      .object({
        /** Force des ridules externes (longueur et opacité). */
        outer: Unit.default(0.5),
        /** Nombre de ridules externes. */
        count: z.number().int().min(1).max(6).default(3),
        /** Ouverture de l'éventail externe (0 = parallèles, 1 = ± 40°). */
        spread: Unit.default(0.5),
        /** Force du pli interne (arcs sous le canthus interne, vers le nez). */
        inner: Unit.default(0.4),
      })
      .strict()
      .nullable()
      .default(null),
    /** EYE-03H (passe 28) : contact des paupières sur le globe. `depth` = profondeur de pénétration de l'ombre de la paupière haute sur le globe (0 = trait d'occlusion historique seul), `lower` = ombre de contact de la paupière BASSE (absente avant), `softness` = flou de la transition (0 = bord net). L'intersection paupière / iris reste portée par le clip d'ouverture (règle `iris-meets-opening`). `null` = occlusion historique seule. */
    lidContact: z.object({ depth: Unit.default(0.5), lower: Unit.default(0.3), softness: Unit.default(0.5) }).strict().nullable().default(null),
    /** EYE-03E (passe 28) : surface antérieure de la cornée. `gloss` = brillance (fenêtre spéculaire + reflet du film, côté de la lumière), `wear` = état de surface (0 = lisse et humide, 1 = sèche : voile diffus + micro-éclats qui ÉTEIGNENT la brillance). `null` = film lacrymal historique seul. */
    surface: z.object({ gloss: Unit.default(0.6), wear: Unit.default(0) }).strict().nullable().default(null),
    /** EYE-07D (passe 28) : microrelief cutané périoculaire — `pores` (points d'ombre + liseré de lumière du côté de la source = variation de normale), `lines` (ridules fines le long de la paupière haute et sous la basse), `bump` (force du liseré lumineux / de l'ombre portée du relief). Dessiné sur la PEAU hors de l'ouverture, avec le LOD `fine`. `null` = peau lisse. Voir geometry/eye/skin-relief.ts. */
    skinRelief: z.object({ pores: Unit.default(0.5), lines: Unit.default(0.4), bump: Unit.default(0.5) }).strict().nullable().default(null),
    /** EYE-07I (passe 42, opt-in) : texture de la sclère — `grain` (points fins, couverture ≈ 0,24 × grain) et `mottling` (marbrures douces, nombre et force) ; chaude vers les canthi, froide au centre. Mesuré sur les références : bruit fin 0,6 à 2,4 (moteur historique : 0). `null` = aplat (rendu historique). Voir geometry/eye/sclera-texture.ts. */
    scleraTexture: z.object({ grain: Unit.default(0.5), mottling: Unit.default(0.4) }).strict().nullable().default(null),
    /** EYE-07 LOD : largeur approximative de l'œil en pixels dans l'image finale ; null = détail complet. */
    lod: z.object({ eyePixels: z.number().min(8).max(8000).nullable().default(null) }).strict().default({}),
  })
  .strict();
export type Microdetail = z.infer<typeof Microdetail>;

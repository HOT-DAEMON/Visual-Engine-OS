import { z } from 'zod';
import { Hex, Unit } from './primitives';
import { MaterialRef } from './color-material';
import { LidCompression } from './eye-compression';

/**
 * Liner ailé (opt-in, `null` par défaut = rendu historique inchangé). Un trait de liner posé sur la
 * paupière supérieure : fin au départ, de plus en plus épais vers le canthus externe, prolongé par
 * une aile (flick) effilée au-delà du canthus. Quand il est actif, il REMPLACE `lids.wing`
 * (l'ancienne pointe simple) et les cils supérieurs prennent racine sur son bord haut.
 */
export const Liner = z
  .object({
    /** null : couleur de la paupière (`lids.material`). */
    color: Hex.nullable().default(null),
    /** null : couleur unie ; sinon dégradé `color` → `tipColor` le long du liner jusqu'à la pointe. */
    tipColor: Hex.nullable().default(null),
    /** Épaisseur maximale AJOUTÉE au bord palpébral, en multiples de `lids.thickness`. */
    thickness: z.number().min(0.1).max(4).default(1.1),
    /** Où le liner commence le long du bord supérieur (0 = canthus interne, 1 = externe). */
    start: z.number().min(0).max(0.9).default(0.12),
    /** Où il atteint son épaisseur maximale. */
    peak: z.number().min(0.2).max(1).default(0.82),
    wing: z
      .object({
        /** Longueur de l'aile au-delà du canthus externe, en fraction de la largeur de l'œil. */
        length: z.number().min(0).max(1.5).default(0.3),
        /** Relèvement de l'aile par rapport à l'HORIZONTALE de l'œil (vers l'extérieur), en degrés. */
        liftDeg: z.number().min(-20).max(70).default(20),
        /** > 0 : l'aile se redresse en fin de course (virgule, jusqu'à +28°) ; < 0 : elle retombe. */
        curve: z.number().min(-1).max(1).default(0.3),
        /** 0 : extrémité arrondie ; 1 : pointe d'aiguille. */
        sharpness: Unit.default(0.85),
        /** Épaisseur de l'aile à sa naissance, relative à celle du liner au canthus. */
        thickness: z.number().min(0.1).max(1.5).default(0.95),
      })
      .strict()
      .default({}),
    /** Liner inférieur fin : part du canthus externe et remonte le long du bord bas (0 = aucun). */
    lowerReach: Unit.default(0),
    /** Brillance : trait clair le long du bord haut du liner (0 = mat). */
    gloss: Unit.default(0.3),
    opacity: Unit.default(1),
  })
  .strict();

/**
 * EYE-01C / EYE-01F — paupière INFÉRIEURE : gonflement (le bourrelet sous le bord libre) et pli inférieur (sillon sous-orbitaire, segmentable). `null` = absente (rendu historique).
 * Géométrie : `geometry/eye/lower-lid.ts` ; rendu : `render/eye/lids-fold.ts`.
 */
export const LowerLid = z
  .object({
    /** Gonflement : hauteur du bourrelet sous le bord libre, en fraction de la hauteur de l'ouverture (0 = plat). */
    bulge: Unit.default(0.4),
    /** Pli inférieur ; `null` = aucun pli (le bourrelet seul). */
    crease: z
      .object({
        /** Visibilité du trait (opacité et largeur). */
        visibility: Unit.default(0.5),
        /** Courbure : 0 = suit le bord libre, 1 = arc nettement creusé. */
        curvature: Unit.default(0.5),
        /** Douceur : 0 = trait net, 1 = trait étalé (trois passes translucides). */
        softness: Unit.default(0.5),
        /** Segmentation : nombre de tronçons du pli (1 = continu). */
        segments: z.number().int().min(1).max(4).default(1),
      })
      .strict()
      .nullable()
      .default({}),
  })
  .strict();

export const UpperLid = z.object({ bulge: Unit.default(0.5), visibility: Unit.default(0.5) }).strict();

/**
 * EYE-01B / 01C / « tension des paupières » (passe 29, opt-in, `null` = historique). Contraction (> 0 : peau tendue, bombement aplati, pli net, bande de peau réduite) et relâchement (< 0 : peau molle,
 * bombement gonflé, pli estompé, bande de peau plus haute), de −1 à +1 ; 0 = neutre. `upper` agit sur la paupière supérieure (bande `lids.upper`, netteté du pli), `lower` sur la paupière inférieure
 * (gonflement et courbure du pli de `lids.lower`). Fonctions : geometry/eye/lid-tension.ts.
 */
export const LidTension = z.object({ upper: z.number().min(-1).max(1).default(0), lower: z.number().min(-1).max(1).default(0) }).strict();

/**
 * EYE-01D / 01E (passe 29) — BORDS libres : `upperSharpness` (1 = trait net historique ; < 1 = bord estompé, halo translucide plus large, jamais de filtre), `lowerProfile` (0 = trait fin historique ;
 * 1 = bord arrondi, plus épais vers le tiers externe : profil du tarse), `lowerContrast` (opacité de l'encre du bord inférieur, 0,55 = historique). Rendu : render/eye/lid-edge-render.ts.
 * EYE-01F (passe 42) : `upperTaper` (0 = épaisseur constante, bouts arrondis, historique ; 1 = le bord supérieur CONVERGE vers les canthi, jusqu'à 15 % de son épaisseur au coin, comme le bord inférieur dont le profil est nul aux canthi).
 * EYE-01D/02B (passe 48) : `innerClear` (0 = historique ; 1 = le trait supérieur se termine en POINTE avant le canthus interne : il ne couvre plus la caroncule, qui se dégage de l'enveloppe palpébrale) et
 * `tarsalPeak` (0 = historique ; 1 = le tarse supérieur s'épaissit de 50 % vers le tiers externe : un bord de paupière n'a pas la même épaisseur partout).
 */
export const LidEdge = z.object({ upperSharpness: Unit.default(1), lowerProfile: Unit.default(0), lowerContrast: Unit.default(0.55), upperTaper: Unit.default(0), innerClear: Unit.default(0), tarsalPeak: Unit.default(0) }).strict();



/**
 * HABILLAGE COLORÉ de l'œil (passe 52, opt-in, `null` = aucun), mesuré sur les références (`TRACED_PAINT`) et applicable à TOUTE forme :
 *  - `halo` : fard diffus autour des paupières, prolongé au-delà du canthus externe (réfs 33, 34, 36a, 38) ;
 *  - `line` : teinte du liner du bord inférieur (réf. 33) ;
 *  - `cast` : ombre portée TEINTÉE à bord dur sur la sclère et l'iris (ombre lavande de la réf. 14) ; elle remplace l'ombre grise et le vignettage.
 */
export const LidPaint = z
  .object({ halo: Hex.nullable().default(null), haloStrength: Unit.default(0.65), spread: Unit.default(0.5), line: Hex.nullable().default(null), cast: Hex.nullable().default(null) })
  .strict();

export const Lids = z
  .object({
    /** Couleur du bord libre (paupière). Le trait est plat : pas d'ombrage. */
    material: MaterialRef.default({ preset: 'matte', color: '#1a1420' }),
    thickness: z.number().min(0.01).max(0.2).default(0.06),
    /** Pointe au canthus externe (trait effilé). */
    wing: Unit.default(0.5),
    /** Pli palpébral supérieur. height = 0 : pas de pli (paupière sans pli). */
    crease: z
      .object({
        height: z.number().min(0).max(0.6).default(0.2),
        depth: Unit.default(0.5),
        /** EYE-01F (passe 29) : LONGUEUR du pli, en fraction de la largeur de l'œil, ancrée au canthus EXTERNE (1 = tout le bord, historique). Le pli ne démarre jamais sous le pli épicanthique (recouvrement). */
        span: z.number().min(0.2).max(1).default(1),
        /** EYE-01F (passe 29) : CONTINUITÉ du trait (1 = continu, historique ; vers 0 = jusqu'à 4 tronçons séparés par de petits vides). L'ombre d'insertion reste continue. */
        continuity: Unit.default(1),
      })
      .strict()
      .default({}),
    /** Passe 53 — ŒIL FERMÉ (clignement, repos, sourire, paupières serrées) : voir `geometry/eye/closed.ts`. `null` : œil ouvert (historique). */
    closed: z.object({ mood: z.enum(['rest', 'smile', 'tight']).default('rest') }).strict().nullable().default(null),
    /** Ligne humide du bord palpébral inférieur (0 = invisible). */
    waterline: Unit.default(0.4),
    /** Liner ailé — voir `Liner`. null : aucun (comportement historique). */
    liner: Liner.nullable().default(null),
    /** Paupière inférieure — voir `LowerLid`. null : aucune (comportement historique). */
    lower: LowerLid.nullable().default(null),
    /** EYE-01B (passe 28) : surface de la paupière SUPÉRIEURE — `bulge` = bombement (dôme éclairé entre le bord libre et le pli, plus sombre vers le pli et vers le bord), `visibility` = présence de la peau de la paupière (ton un peu plus foncé que l'os sourcilier : peau fine, plus pigmentée). Dessinée sur la peau, hors de l'ouverture, entre le bord libre et la hauteur du pli (`crease.height`). `null` = comportement historique. Voir geometry/eye/lid-surface.ts. */
    upper: UpperLid.nullable().default(null),
    /** Tension des paupières (passe 29) — voir `LidTension`. null = neutre (historique). */
    tension: LidTension.nullable().default(null),
    /** Bords libres (passe 29) — voir `LidEdge`. null = historique. */
    edge: LidEdge.nullable().default(null),
    /** Compression des paupières (passe 30) — voir `LidCompression`. null = historique. */
    compression: LidCompression.nullable().default(null),
    /** Habillage coloré (passe 52) — voir `LidPaint`. null = aucun. */
    paint: LidPaint.nullable().default(null),
  })
  .strict();

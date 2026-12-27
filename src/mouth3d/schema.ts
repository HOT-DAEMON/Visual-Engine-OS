import { z } from 'zod';
import { Finish, Nose, Repr, Vis } from './schema-style';

/**
 * CONTRAT DU MOTEUR DE BOUCHE VOLUMÉTRIQUE. Longueurs en millimètres anatomiques (adulte moyen) ; actions musculaires en 0–1.
 * Tous les champs ont un défaut : `Mouth3D.parse({})` est une bouche au repos, lèvres closes, denture naturelle.
 */
const U = (d: number) => z.number().min(0).max(1).default(d);
const S = (d: number) => z.number().min(-1).max(1).default(d);
const Mm = (min: number, max: number, d: number) => z.number().min(min).max(max).default(d);
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Seed = z.number().int().min(0).max(0xffffffff).default(1);

export const TOOTH_FORMS = ['normal', 'peg', 'notched', 'geminated', 'hypoplastic'] as const;

/** Propriétés d'UNE dent (notation FDI : 11–17 et 41–47 à gauche de l'image, 21–27 et 31–37 à droite). Écarts relatifs à la famille. */
export const ToothSpec = z.object({
  width: S(0), height: S(0), thickness: S(0), curvature: S(0), corner: S(0), point: S(0),
  /** Degrés : inclinaison vestibulaire (torque), angulation mésio-distale (tip), rotation sur son axe. */
  torque: Mm(-30, 30, 0), tip: Mm(-30, 30, 0), turn: Mm(-45, 45, 0),
  /** Position dans l'arcade (mm) : vestibulaire (+) / lingual (−), égression, décalage le long de l'arcade. */
  buccal: Mm(-4, 4, 0), extrude: Mm(-3, 3, 0), shift: Mm(-3, 3, 0),
  wear: U(0), chip: U(0), chipSide: z.union([z.literal(-1), z.literal(1)]).default(1), relief: U(0.3),
  missing: z.boolean().default(false), color: Hex.nullable().default(null), translucency: U(0.35), recession: U(0),
  /** Anomalie de forme : conoïde (« en grain de riz »), incisive de Hutchinson (encoche), gémination (couronne double), hypoplasie (émail piqueté). */
  form: z.enum(TOOTH_FORMS).default('normal'),
  /** Nature de la cassure `chip` : angle, bord entier, encoche en V. Fêlure de l'émail et dépôts (tartre, taches). */
  chipKind: z.enum(['corner', 'edge', 'notch']).default('corner'), crack: U(0), stain: U(0),
}).strict();
export type ToothSpec = z.infer<typeof ToothSpec>;

export const Teeth = z.object({
  family: z.enum(['natural', 'square', 'round', 'triangular', 'shark', 'continuous', 'spaced', 'irregular', 'exaggerated']).default('natural'),
  color: Hex.default('#efe8d8'), yellowing: U(0.12), size: Mm(0.75, 1.25, 1), diastema: Mm(0, 4, 0), irregularity: U(0.08), wear: U(0), stain: U(0), seed: Seed,
  /** Arcade : en V, ovale ou carrée ; largeur transversale (le corridor noir aux commissures en dépend). */
  arch: z.object({ form: z.enum(['tapered', 'ovoid', 'square']).default('ovoid'), width: S(0) }).strict().default({}),
  /** Troisièmes molaires (28 → 32 dents). */
  wisdom: z.boolean().default(false),
  each: z.record(z.string().regex(/^[1-4][1-8]$/), ToothSpec.partial()).default({}),
}).strict();

/** Voile du palais (0 abaissé … 1 relevé), longueur de la luette, volume des amygdales, relief des rugae. */
export const Palate = z.object({ velum: U(0.55), uvula: U(0.45), tonsils: U(0.3), rugae: U(0.5) }).strict();

export const Gums = z.object({
  color: Hex.default('#c9707a'), margin: U(0.5), attached: Mm(2, 8, 4.5), papilla: U(0.7), papillaAsym: S(0), scallop: U(0.55), sulcus: U(0.5), stipple: U(0.5), recession: U(0), irregularity: U(0.1), inflammation: U(0),
  /** Pigmentation mélanique physiologique (taches brunes de la gencive attachée) ; biotype 0 fin (festonné, racines devinées) … 1 épais (pâle, plat). */
  melanin: U(0), thickness: U(0.5),
}).strict();

export const Lips = z.object({
  width: Mm(36, 72, 50), upper: Mm(3, 14, 8), lower: Mm(4, 16, 10.5),
  /** Rapport global de volume (multiplie les deux lèvres) et balance sup./inf. (+ = supérieure plus forte). */
  volume: Mm(0.6, 1.5, 1), balance: S(0),
  projection: S(0), eversion: S(0), cupid: U(0.6), cupidWidth: U(0.5), tubercle: U(0.45), curve: S(0.05), asymmetry: S(0),
  color: Hex.default('#c4626c'), furrows: U(0.4),
  /** Affaissement de la lèvre inférieure ; hauteur visible du vermillon et netteté de son liseré (distinctes de l'épaisseur). */
  sag: U(0), vermilion: z.object({ height: U(0.5), border: U(0.5) }).strict().default({}),
  /** Fente labiale : hauteur, côté (−1 … +1 ≈ crêtes philtrales ; 0 = médiane, anatomiquement rare), relief de la cicatrice. */
  cleft: z.object({ amount: U(0), offset: S(-1), scar: U(0.4) }).strict().default({}),
  /** Part de l'ouverture mandibulaire qui découvre les incisives supérieures (0 = lèvre supérieure strictement immobile) ; profondeur des commissures. */
  upperFollow: Mm(0, 1.5, 1), cornerDepth: U(0.5),
}).strict();

/** Mandibule : ouverture (rotation condylienne puis translation), propulsion, latéralité, serrage. */
export const Jaw = z.object({ open: U(0), protrude: z.number().min(-0.3).max(1).default(0), lateral: S(0), clench: U(0) }).strict();

/** Actions musculaires (inspirées des unités d'action FACS). `L` / `R` = côtés de l'image ; les valeurs sans suffixe s'ajoutent aux deux. */
export const Muscles = z.object({
  smile: U(0), smileL: U(0), smileR: U(0), frown: U(0), frownL: U(0), frownR: U(0), sneerL: U(0), sneerR: U(0),
  upperRaise: U(0), upperRaiseL: U(0), upperRaiseR: U(0), lowerDepress: U(0), lowerDepressL: U(0), lowerDepressR: U(0), part: U(0), seal: U(0), press: U(0), pucker: U(0), stretch: U(0), mentalis: U(0),
  lowerTuck: U(0),
  /** Buccinateur : plaque les joues contre les arcades (mastication, souffle retenu). */
  buccinator: U(0),
}).strict();

export const Cheeks = z.object({ puff: U(0), hollow: U(0), fat: U(0.5), nasolabial: U(0.25), mentolabial: U(0.5), philtrum: U(0.6), dimple: U(0), asymmetry: S(0), /** Menton fuyant (−1) … saillant (+1) : un menton fuyant fait forcer le muscle mentonnier pour sceller. */ chin: S(0),
  /** Volume des masséters (angle de la mâchoire) ; le serrage des dents les fait saillir. */ masseter: U(0.3) }).strict();

export const Tongue = z.object({
  color: Hex.default('#c4616c'), width: U(0.5), thickness: U(0.5), lift: U(0.25), advance: U(0.3), out: U(0), curl: S(0), side: S(0), groove: U(0.5), point: U(0.4), papillae: U(0.5),
  /** Bombé du dos de la langue (indépendant de la pointe) et torsion sur son axe. */
  dorsum: U(0.5), twist: S(0),
  /** Articulation séparée : pointe (−1 abaissée … +1 relevée, /t/ /l/) et dos relevé contre le voile (/k/ /g/). */
  tip: S(0), back: U(0),
}).strict();

export const SALIVA_STATES = ['dry', 'light', 'wet', 'pooling', 'strings', 'drops', 'flowing'] as const;
export const Saliva = z.object({
  state: z.enum(SALIVA_STATES).default('light'),
  /** `null` = valeur de l'état. Film (humidité) global et local, gouttes, filaments, accumulation, ponts, écoulement. */
  film: z.number().min(0).max(1).nullable().default(null),
  /** Film : épaisseur (nappe lisse et large ↔ pellicule fine) et continuité (1 = sans trou ; 0 = plaques éparses d'une bouche pâteuse). */
  thickness: U(0.5), continuity: U(0.85),
  local: z.object({ lips: U(1), tongue: U(1), teeth: U(1), gums: U(1), cavity: U(1) }).strict().default({}),
  droplets: z.number().int().min(0).max(40).nullable().default(null), dropletSize: Mm(0.3, 2.5, 0.9),
  strings: z.number().int().min(0).max(8).nullable().default(null), stringRadius: Mm(0.1, 1.2, 0.45), breakLength: Mm(4, 45, 24), opacity: U(0.35), tint: Hex.default('#e2eaf2'), stringAnchor: z.enum(['lips', 'tongue', 'teeth', 'palate']).default('lips'),
  /** Gouttes posées à des emplacements choisis (s = abscisse sur la lèvre inférieure, t = hauteur, > 1 = sur le menton ; taille en mm). */
  dropletsAt: z.array(z.object({ s: S(0), t: Mm(0, 2.5, 0.5), size: Mm(0.3, 2.5, 1) }).strict()).max(20).default([]),
  /** Reflet de la salive : taille et netteté, séparées. */
  glint: z.object({ size: U(0.5), sharpness: U(0.5) }).strict().default({}),
  pool: z.number().min(0).max(1).nullable().default(null), flow: z.number().min(0).max(1).nullable().default(null), seed: Seed,
}).strict();

export const Look = z.object({ style: z.enum(['painted', 'cel']).default('painted'), skin: Hex.default('#c99a80'), lightAzimuth: Mm(-180, 180, -35), lightElevation: Mm(-60, 80, 40), ink: Hex.default('#3f2a28'), gloss: U(0.55),
  /** Six éclairages prêts à l'emploi ; `custom` = azimut/élévation ci-dessus. */
  preset: z.enum(['custom', 'frontal', 'lateral', 'top', 'under', 'backlit', 'dramatic']).default('custom'),
  /** Reflet rouge de la langue sur le bord des dents ; lumière traversant l'émail (contre-jour). */
  bounce: U(0.35), enamelLight: U(0) }).strict();

export const Mouth3D = z.object({ lips: Lips.default({}), jaw: Jaw.default({}), muscles: Muscles.default({}), cheeks: Cheeks.default({}), teeth: Teeth.default({}), gums: Gums.default({}), tongue: Tongue.default({}), palate: Palate.default({}), saliva: Saliva.default({}), look: Look.default({}), finish: Finish.default({}), repr: Repr.default({}), vis: Vis, nose: Nose.default({}) }).strict();
export type Mouth3D = z.infer<typeof Mouth3D>;
export type Mouth3DInput = z.input<typeof Mouth3D>;

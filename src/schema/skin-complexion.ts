import { z } from 'zod';
import { Hex, Unit } from './primitives';
import { SkinSurfaceDetail, SkinStates, SkinTranslation } from './skin-complexion-surface';

/**
 * COMPLEXION : renfort CHROMATIQUE du matériau de peau (`skinMaterial.complexion`, `docs/SKIN-CHROMA-ARCHITECTURE.md`).
 * Ce n'est pas un second moteur : la géométrie, la lumière et l'ombrage restent ceux du moteur de peau ; ce contrat décrit les propriétés INTRINSÈQUES
 * (identité, pigmentation, vascularisation), la surface, les états et la traduction. Absent = aucun calque ajouté (rendu inchangé).
 * Toute distance est en MILLIMÈTRES de peau (visage adulte canonique ≈ 150 mm de large), toute position en coordonnées anatomiques (voir `skin/chroma/chart.ts`).
 */
const Signed = z.number().min(-1).max(1);
export const Side = z.enum(['both', 'left', 'right']);

/** Sous-ton : six axes continus, INDÉPENDANTS de la luminosité (ils ne déplacent que a/b d'OKLab). */
export const UndertoneAxes = z.object({
  warmth: Signed.default(0), olive: Signed.default(0), rosy: Signed.default(0), golden: Signed.default(0), ashy: Signed.default(0), violet: Signed.default(0),
}).strict();

/** Noms du cahier des charges : des RÉGIONS de l'espace chromatique composables par poids, pas des préréglages de personnage. */
export const DOMINANT_NAMES = [
  'yellow', 'red', 'rosy', 'golden', 'coppery', 'brown', 'greyViolet', 'peach', 'apricot', 'rosyBeige', 'caramel', 'mahogany', 'bronze', 'amber', 'ashen', 'earthy', 'sallow', 'redBrown', 'violet', 'greyOlive',
] as const;
export const Dominant = z.object({ name: z.enum(DOMINANT_NAMES), weight: Unit.default(1) }).strict();

export const SKIN_ZONES = [
  'scalp', 'forehead', 'glabella', 'temple', 'brow', 'lidUpper', 'underEye', 'noseBridge', 'noseTip', 'ala', 'cheek', 'cheekbone', 'upperLip', 'perioral', 'lips', 'chin', 'jaw', 'ear', 'neckFront', 'neckSide', 'nape',
  'shoulder', 'chest', 'back', 'abdomen', 'upperArm', 'elbow', 'forearm', 'wrist', 'hand', 'knuckle', 'axilla', 'hip', 'thigh', 'knee', 'shin', 'ankle', 'foot',
] as const;
export const SkinZone = z.enum(SKIN_ZONES);
export type SkinZoneId = z.infer<typeof SkinZone>;

export const SkinIdentity = z.object({
  undertone: UndertoneAxes.default({}),
  dominants: z.array(Dominant).max(6).default([]),
  /** Variations régionales permanentes du sous-ton (asymétriques si `side` ≠ both). */
  regional: z.array(z.object({ zone: SkinZone, side: Side.default('both'), undertone: UndertoneAxes.default({}) }).strict()).max(24).default([]),
  /** Décalage de luminosité perceptuelle (OKLab), variation artistique distincte de la mélanine. */
  lightness: z.number().min(-0.2).max(0.2).default(0),
  chroma: z.number().min(0.4).max(1.6).default(1),
  /** Part de l'eumélanine (brune) face à la phéomélanine (rouge-jaune). */
  eumelanin: Unit.default(0.75),
  /** Hétérogénéité naturelle multi-échelle (mélanine et sang) : 0 = peau parfaitement homogène. */
  unevenness: Unit.default(0.25),
  seed: z.number().int().min(0).default(1),
}).strict();

/** Familles de marques : toutes construites sur les mêmes primitives (`skin/chroma/marks.ts`). */
export const MARK_FAMILIES = ['freckles', 'lentigines', 'melasma', 'vitiligo', 'postInflammatory', 'hypopigmented', 'nevus', 'raisedNevus', 'cafeAuLait', 'portWine', 'friction', 'sunSpots'] as const;
export const TOPOLOGIES = ['solid', 'ring', 'islands', 'branched'] as const;
export const MarkGroup = z.object({
  family: z.enum(MARK_FAMILIES),
  /** Densité (familles semées) ou étendue (nappes) relative. */
  density: Unit.default(0.5),
  /** Facteur de taille sur la taille anatomique de la famille. */
  size: z.number().min(0.2).max(4).default(1),
  /** Contraste pigmentaire. */
  intensity: Unit.default(0.6),
  /** Zones visées ; absent = prédilection anatomique de la famille. */
  zones: z.array(SkinZone).max(12).optional(),
  side: Side.default('both'),
  topology: z.enum(TOPOLOGIES).optional(),
  /** Persistance : part de la marque qui suit la saison solaire (éphélides) — 0 = permanente. */
  seasonal: Unit.optional(),
  seed: z.number().int().min(0).default(0),
}).strict();

export const SkinPigmentation = z.object({
  marks: z.array(MarkGroup).max(16).default([]),
  /** Exposition solaire : assombrit les zones EXPOSÉES, laisse les zones protégées (sous le menton, derrière l'oreille). */
  sunExposure: Unit.default(0),
}).strict();

export const SkinVascular = z.object({
  cheeks: Unit.default(0), nose: Unit.default(0), alae: Unit.default(0), ears: Unit.default(0), chin: Unit.default(0), periorbital: Unit.default(0), diffuse: Unit.default(0),
  lips: Signed.default(0),
  /** Vaisseaux réellement visibles (télangiectasies), distincts d'une simple rougeur. */
  telangiectasia: Unit.default(0),
  /** Marbrures (réseau livédoïde). */
  marbling: Unit.default(0),
  /** Profondeur moyenne des vaisseaux : 0 = superficiel (rouge net), 1 = profond (bleuté, diffus). */
  depth: Unit.default(0.3),
  oxygenation: Unit.default(0.75),
  /** Transmission à travers les tissus fins en contre-jour (oreilles, ailes du nez). */
  translucency: Unit.default(0.6),
}).strict();

export const SkinComplexion = z.object({
  identity: SkinIdentity.default({}),
  pigmentation: SkinPigmentation.default({}),
  vascular: SkinVascular.default({}),
  surface: SkinSurfaceDetail.default({}),
  states: SkinStates.default({}),
  translation: SkinTranslation.default({}),
  /** Couleur de base imposée au modèle optique ; absent = couleur de peau de l'hôte (cas normal). */
  referenceColor: Hex.optional(),
}).strict();

export type SkinComplexion = z.infer<typeof SkinComplexion>;
export type SkinComplexionInput = z.input<typeof SkinComplexion>;
export type MarkGroup = z.infer<typeof MarkGroup>;
export type UndertoneAxes = z.infer<typeof UndertoneAxes>;

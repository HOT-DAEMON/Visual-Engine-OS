import { z } from 'zod';
import { Unit } from './primitives';

/**
 * Surface, états temporaires et traduction artistique de la complexion (voir `skin-complexion.ts`).
 * Contrat d'indépendance : rien ici ne modifie la pigmentation intrinsèque, sauf `bruise` / `scar` (lésions du tissu).
 */
const Signed = z.number().min(-1).max(1);
export const WRINKLE_SETS = ['forehead', 'glabella', 'crowsFeet', 'underEye', 'nasolabial', 'marionette', 'perioral', 'neckRings'] as const;
export const SCAR_KINDS = ['flat', 'linear', 'irregular', 'wide', 'hypertrophic', 'atrophic', 'retractile'] as const;

export const Scar = z.object({
  kind: z.enum(SCAR_KINDS).default('linear'),
  /** Position anatomique : azimut (°, négatif = gauche de l'image) et hauteur canonique v (0 sommet, 1 menton, > 1 cou). */
  theta: z.number().min(-180).max(180), v: z.number().min(0).max(1.5),
  lengthMm: z.number().min(2).max(90).default(22), widthMm: z.number().min(0.4).max(12).default(1.6), angleDeg: z.number().min(-180).max(180).default(35),
  /** 0 = récente (rouge, vascularisée), 1 = ancienne. */
  age: Unit.default(0.7),
  pigment: z.enum(['none', 'hyper', 'hypo']).default('none'),
}).strict();

export const SkinSurfaceDetail = z.object({
  /** Pores : densité, diamètre (mm), profondeur. Filtrés par la résolution (aucun scintillement). */
  pores: z.object({ density: Unit.default(0), diameterMm: z.number().min(0.1).max(1.2).default(0.45), depth: Unit.default(0.5) }).strict().default({}),
  /** Microrelief irrégulier (échelle 2 – 5 mm). */
  microrelief: Unit.default(0),
  /** Rides permanentes (âge) par ensemble anatomique ; une ride n'est pas forcément un trait sombre : c'est d'abord un RELIEF. */
  wrinkles: z.object({ depth: Unit.default(0), sets: z.array(z.enum(WRINKLE_SETS)).max(8).optional(), pigment: Unit.default(0) }).strict().default({}),
  scars: z.array(Scar).max(12).default([]),
  /** Film gras (reflet large), distinct de l'eau. */
  sebum: Unit.default(0),
  /** Peau mouillée : film d'eau en plaques, reflets nets. */
  wetness: Unit.default(0),
  /** Sécheresse : desquamation, matité. */
  dryness: Unit.default(0),
  /** Peau écailleuse (plaques polygonales). */
  scales: Unit.default(0),
  /** Lumières secondaires (remplissage, contre-jour, rebond) lues par la couche de surface. */
  lights: z.array(z.object({ kind: z.enum(['fill', 'rim', 'bounce']), azimuthDeg: z.number().min(0).max(360), elevationDeg: z.number().min(-80).max(80).default(20), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), intensity: Unit.default(0.5) }).strict()).max(4).default([]),
  /** Décalage d'exposition de la peau (EV) avec compression douce des hautes lumières. */
  exposure: Signed.default(0),
}).strict();

export const STATE_EVENTS = ['effort', 'heat', 'cold', 'embarrassment', 'fear', 'fever', 'fatigue', 'dehydration', 'crying', 'irritation', 'slap', 'bruise', 'wound', 'water', 'dust', 'mud', 'smile', 'frown', 'surprise', 'squint'] as const;

export const SkinStates = z.object({
  /** Instant évalué (secondes) : tout est recalculé depuis l'historique des événements, sans mémoire cachée (déterministe, rejouable). */
  time: z.number().min(0).default(0),
  events: z.array(z.object({
    kind: z.enum(STATE_EVENTS),
    at: z.number().min(0).default(0),
    intensity: Unit.default(1),
    /** Durée de la cause (s) ; absent = la cause persiste. Les réponses ont leurs propres temps de montée et de décroissance. */
    duration: z.number().min(0).optional(),
    theta: z.number().min(-180).max(180).optional(), v: z.number().min(0).max(1.5).optional(),
  }).strict()).max(24).default([]),
}).strict();

export const SKIN_STYLES = ['auto', 'realistic', 'semi', 'anime', 'manga', 'painterly'] as const;
export const SkinTranslation = z.object({
  style: z.enum(SKIN_STYLES).default('auto'),
  /** Styles hybrides : part du détail réaliste conservée (absent = celle du style). */
  detail: Unit.optional(),
  /** Finesse du champ peint (px par unité de l'hôte) : monter pour un gros plan (les pores apparaissent). */
  resolution: z.number().min(0.5).max(6).default(2),
}).strict();

export type SkinSurfaceDetail = z.infer<typeof SkinSurfaceDetail>;
export type SkinStates = z.infer<typeof SkinStates>;
export type Scar = z.infer<typeof Scar>;

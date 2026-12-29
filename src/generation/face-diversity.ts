import { mulberry32 } from '../core/prng';
import { mouthExtDraw } from '../face/mouth/ext';
import type { NoseAmplitude } from '../face/nose/grammar';
import type { FaceParamsInput } from '../schema';
import { personaBase, type Persona } from './persona';
import { range } from './random-eye-helpers';

/**
 * DIVERSITÉ DU PIPELINE PRINCIPAL (docs/FACE-DIVERSITY.md). Chaque fonctionnalité développée a une PRÉSENCE tirée (vraie ou fausse) : présente, elle
 * reçoit une intensité dans une plage où elle SE VOIT ; absente, elle est à zéro. Ainsi elle apparaît franchement sur certains visages au lieu de
 * se diluer faiblement sur tous. Un trait n'est tiré que sur un moteur qui le dessine (mesuré : lèvres détaillées, fards et familles d'oreille valent
 * 0 pixel en `classic`). Flux dérivé (`seed ^ DIVERSITY_SALT`) : couleurs, coiffure et pilosité gardent leurs tirages.
 */
/**
 * TYPES DE VISAGE : la silhouette se lit quand le rapport de la tête, la mâchoire, le menton et leurs hauteurs bougent ENSEMBLE. Tirés un à un,
 * leurs extrêmes se compensent et tous les visages reviennent à la moyenne. `aspect` = hauteur / largeur de la tête (historique : 1,1 à 1,4).
 */
export const FACE_TYPES = ['oval', 'round', 'square', 'long', 'heart'] as const;
export type FaceType = (typeof FACE_TYPES)[number];
type Span = readonly [number, number];
export const FACE_TYPE_RANGES: Record<FaceType, { readonly aspect: Span; readonly jawWidth: Span; readonly chinWidth: Span; readonly jawY: Span; readonly templeY: Span }> = {
  oval: { aspect: [1.27, 1.35], jawWidth: [0.69, 0.77], chinWidth: [0.22, 0.3], jawY: [0.72, 0.76], templeY: [0.34, 0.4] },
  round: { aspect: [1.08, 1.14], jawWidth: [0.88, 0.95], chinWidth: [0.38, 0.48], jawY: [0.73, 0.79], templeY: [0.36, 0.42] },
  square: { aspect: [1.15, 1.25], jawWidth: [0.89, 0.94], chinWidth: [0.4, 0.46], jawY: [0.79, 0.83], templeY: [0.32, 0.38] },
  long: { aspect: [1.45, 1.56], jawWidth: [0.74, 0.84], chinWidth: [0.3, 0.4], jawY: [0.77, 0.82], templeY: [0.3, 0.38] },
  heart: { aspect: [1.22, 1.32], jawWidth: [0.62, 0.68], chinWidth: [0.13, 0.19], jawY: [0.69, 0.73], templeY: [0.32, 0.38] },
};

export interface FaceFeatures {
  /** Sexe et âge de l'hôte (adultes seulement), ou `null` : visage neutre. */
  readonly persona: Persona | null;
  /** Grande variété morphologique (moteur `structured`), ou `null` : proportions historiques. */
  readonly morphology: NoseAmplitude | null;
  /** Silhouette franche, ou `null` : proportions tirées indépendamment (historique). */
  readonly faceType: FaceType | null;
  readonly sculptedChin: boolean;
  readonly cleftChin: boolean;
  readonly chinDimple: boolean;
  readonly chinGroove: boolean;
  readonly doubleChin: boolean;
  readonly chinDeviation: boolean;
  readonly prognathicChin: boolean;
  readonly recedingChin: boolean;
  readonly deepMentolabial: boolean;
  readonly fleshyChin: boolean;
  readonly jowls: boolean;
  readonly detailedLips: boolean;
  readonly lipColor: boolean;
  readonly fantasyEars: boolean;
  /** Galerie d'yeux complète (448 identités, détail palpébral, usure). */
  readonly richEyes: boolean;
}

/** `null` : aucune diversité (visages d'avant, à l'octet près). Un objet force des présences une à une (`{ doubleChin: true }`). */
export type DiversityOption = Partial<FaceFeatures> | null;

/** Probabilités de présence. Les traits du menton (hors `sculptedChin`) sont conditionnés au menton sculpté, seul à les montrer tous. */
export const FEATURE_ODDS = {
  persona: 0.55,
  /** Parts cumulées : aucune, naturelle ; le reste est large. `extreme` n'est jamais tiré : il échoue à des règles (narines, oreilles, cou) sans cette couche. */
  morphology: { none: 0.2, natural: 0.55 },
  sculptedChin: 0.65,
  cleftChin: 0.18,
  chinDimple: 0.16,
  chinGroove: 0.1,
  doubleChin: 0.14,
  chinDeviation: 0.12,
  faceType: 0.75,
  prognathicChin: 0.11,
  recedingChin: 0.11,
  deepMentolabial: 0.22,
  fleshyChin: 0.22,
  jowls: 0.1,
  detailedLips: 0.3,
  lipColor: 0.2,
  fantasyEars: 0.07,
  richEyes: 0.5,
} as const;

const DIVERSITY_SALT = 0x44697665;

/** Barbes qui recouvrent le menton (`stubble` reste transparent). */
const BEARDS_OVER_CHIN = new Set(['short', 'full', 'long', 'goatee']);

/** Un détail du menton est tiré : une barbe par-dessus le cacherait. */
export const hasChinDetail = (f: FaceFeatures): boolean => f.cleftChin || f.chinDimple || f.chinGroove || f.doubleChin || f.deepMentolabial || f.fleshyChin || f.jowls || f.prognathicChin || f.recedingChin;

/** Coiffures qui laissent l'oreille visible (mesuré sur 70 graines) : ailleurs, une oreille d'elfe ou de félin serait cachée — donc jamais tirée. */
const EARS_SHOWN_BY = new Set(['bald', 'buzz', 'short', 'ponytail', 'bun', 'braids', 'spiky']);

/** La pilosité tirée, moins la barbe qui cacherait un détail du menton annoncé. */
export function beardClearOfChin<T extends { beard?: string }>(f: FaceFeatures, facialHair: T): T {
  return hasChinDetail(f) && BEARDS_OVER_CHIN.has(facialHair.beard ?? 'none') ? { ...facialHair, beard: 'none' } : facialHair;
}

/** Rapport hauteur / largeur de la tête pour le type tiré. */
export function faceAspect(seed: number, type: FaceType): number {
  const r = mulberry32(((seed >>> 0) ^ DIVERSITY_SALT ^ 0x61737063) >>> 0);
  return range(r, ...FACE_TYPE_RANGES[type].aspect);
}

/** Retire les présences que la coiffure tirée rendrait invisibles, sauf si l'appelant les a imposées. */
export function visibleUnder(f: FaceFeatures, hairStyle: string, forced: Partial<FaceFeatures> = {}): FaceFeatures {
  return f.fantasyEars && forced.fantasyEars !== true && !EARS_SHOWN_BY.has(hairStyle) ? { ...f, fantasyEars: false } : f;
}

export interface FeatureContext {
  /** L'appelant compose déjà la morphologie (`variety`, `structure`, `noseFamily`…) : elle n'est pas tirée. */
  readonly callerMorphology: boolean;
  /** Le visage sera `structured` même sans morphologie tirée. */
  readonly structured: boolean;
  readonly persona?: Persona | undefined;
}

export function drawFeatures(seed: number, ctx: FeatureContext, forced: Partial<FaceFeatures> = {}): FaceFeatures {
  const r = mulberry32(((seed >>> 0) ^ DIVERSITY_SALT) >>> 0);
  // Tous les dés sont lancés D'ABORD, dans un ordre fixe : forcer un trait ne déplace aucun autre tirage.
  const dice = Array.from({ length: 24 }, () => r());
  const d = (i: number): number => dice[i] as number;
  const has = (i: number, p: number): boolean => d(i) < p;
  const ageRoll = d(2);
  const age = Math.round(ageRoll < 0.6 ? 18 + d(3) * 17 : ageRoll < 0.85 ? 35 + d(3) * 20 : 55 + d(3) * 23);
  const persona = forced.persona !== undefined ? forced.persona : ctx.persona ?? (has(0, FEATURE_ODDS.persona) ? { sex: d(1) < 0.5 ? 'female' as const : 'male' as const, age } : null);
  const m = FEATURE_ODDS.morphology;
  const drawnMorphology: NoseAmplitude | null = d(4) < m.none ? null : d(4) < m.natural ? 'natural' : 'wide';
  const morphology = forced.morphology !== undefined ? forced.morphology : ctx.callerMorphology ? null : drawnMorphology;
  const structured = ctx.structured || morphology !== null;
  const sculptedChin = forced.sculptedChin ?? has(5, FEATURE_ODDS.sculptedChin);
  // Le canon féminin de `persona.ts` impose symphyse et projection, l'âge impose le raccord latéral : ne pas annoncer un trait qui serait écrasé.
  const female = persona?.sex === 'female';
  const chin = (i: number, p: number, possible = true): boolean => sculptedChin && possible && has(i, p);
  const prognathicChin = chin(11, FEATURE_ODDS.prognathicChin, !female);
  const drawn: FaceFeatures = {
    persona,
    morphology,
    faceType: has(21, FEATURE_ODDS.faceType) ? (FACE_TYPES[Math.floor(d(22) * FACE_TYPES.length)] as FaceType) : null,
    sculptedChin,
    cleftChin: chin(6, FEATURE_ODDS.cleftChin, !female),
    chinDimple: chin(7, FEATURE_ODDS.chinDimple),
    chinGroove: chin(8, FEATURE_ODDS.chinGroove),
    doubleChin: chin(9, FEATURE_ODDS.doubleChin),
    chinDeviation: chin(10, FEATURE_ODDS.chinDeviation),
    prognathicChin,
    recedingChin: chin(12, FEATURE_ODDS.recedingChin, !female && !prognathicChin),
    deepMentolabial: chin(13, FEATURE_ODDS.deepMentolabial),
    fleshyChin: chin(14, FEATURE_ODDS.fleshyChin),
    jowls: chin(15, FEATURE_ODDS.jowls, !persona || persona.age <= 35),
    detailedLips: structured && has(17, FEATURE_ODDS.detailedLips),
    lipColor: structured && has(18, FEATURE_ODDS.lipColor),
    fantasyEars: structured && has(19, FEATURE_ODDS.fantasyEars),
    richEyes: has(20, FEATURE_ODDS.richEyes),
  };
  return { ...drawn, ...forced, persona, morphology };
}

/** Paramètres des traits présents, à poser SOUS le persona et les surcharges explicites de l'appelant. */
export function featurePatch(seed: number, f: FaceFeatures): FaceParamsInput {
  const r = mulberry32(((seed >>> 0) ^ DIVERSITY_SALT ^ 0x70617463) >>> 0);
  const u = (lo: number, hi: number): number => Math.round(range(r, lo, hi) * 1000) / 1000;
  const draws = Array.from({ length: 24 }, () => u(0, 1));
  const v = (i: number, lo: number, hi: number): number => Math.round((lo + (hi - lo) * (draws[i] as number)) * 1000) / 1000;
  const chin: Record<string, unknown> = {};
  const patch: Record<string, unknown> = { chin };
  if (f.faceType) {
    const t = FACE_TYPE_RANGES[f.faceType];
    const at = (i: number, [lo, hi]: Span): number => v(i, lo, hi);
    // Le persona garde sa règle (mâchoire et menton affinés) PAR-DESSUS le type : un visage carré féminin reste carré, plus fin.
    const shaped = personaBase({ jawWidth: at(2, t.jawWidth), chinWidth: at(4, t.chinWidth) }, f.persona ?? undefined);
    Object.assign(patch, { jawWidth: shaped.jawWidth, chinWidth: shaped.chinWidth, jawY: at(6, t.jawY), templeY: at(8, t.templeY) });
  }
  // Sous la grande variété, hauteur et projection sont déjà corrélées et réconciliées avec les zones du visage : seuls les traits francs les déplacent.
  if (f.morphology === null) Object.assign(chin, { height: v(0, 0.085, 0.15), projection: v(1, 0.15, 0.85) });
  if (f.sculptedChin) {
    Object.assign(chin, {
      finish: 'sculpted',
      // Continuum rond ↔ pointu ↔ carré sept fois sur dix ; sinon la forme nommée par `symphysis`.
      form: draws[2]! < 0.7 ? v(3, -1, 1) : null,
      symphysisWidth: draws[4]! < 0.4 ? v(5, 0, 1) : null,
      symphysisDepth: draws[6]! < 0.4 ? v(7, 0, 1) : null,
      symphysis: f.cleftChin ? 'cleft' : (['round', 'round', 'square', 'pointed'] as const)[Math.min(3, Math.floor(draws[8]! * 4))],
      cleft: v(9, 0.55, 1),
      mentolabial: f.deepMentolabial ? v(10, 0.75, 1) : v(10, 0.2, 0.65),
      pad: f.fleshyChin ? v(11, 0.78, 1) : v(11, 0.2, 0.68),
      dimple: f.chinDimple ? v(12, 0.6, 1) : 0,
      groove: f.chinGroove ? v(13, 0.55, 1) : 0,
      upperBlend: v(14, 0.08, 0.92),
      lateralBlend: f.jowls ? v(15, 0, 0.18) : v(15, 0.4, 0.9),
      lowerBlend: v(16, 0.1, 0.9),
    });
    // Un menton charnu a aussi le bas plus plein : sans cet effet sur la silhouette, la houppe seule se lit peu en tête entière.
    if (f.fleshyChin) chin.symphysisDepth = v(7, 0.8, 1);
    if (f.prognathicChin) chin.projection = v(17, 0.87, 1);
    if (f.recedingChin) chin.projection = v(17, 0, 0.13);
    patch.jaw = { submental: f.doubleChin ? v(18, 0.6, 0.95) : v(18, 0, 0.18) };
    if (f.doubleChin) patch.softTissue = { fat: v(19, 0.35, 0.75) };
    patch.asymmetry = { chinShift: f.chinDeviation ? (draws[20]! < 0.5 ? -1 : 1) * v(21, 0.018, 0.036) : 0 };
  }
  if (f.detailedLips || f.lipColor) {
    const mouth = mouthExtDraw(seed, 'controlled').mouth as { lips: unknown; finish: unknown };
    patch.mouth = { ...(f.detailedLips ? { lips: mouth.lips } : {}), ...(f.lipColor ? { finish: mouth.finish } : {}) };
  }
  if (f.fantasyEars) patch.ears = { family: draws[22]! < 0.65 ? 'elven' : 'feline' };
  return patch as FaceParamsInput;
}

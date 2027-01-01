import { mulberry32 } from '../core/prng';
import { applyShapeFamily, keepIrisReadable, shapeFamilyForSeed, shapeFamilyRnd } from './eye-shape-families51';
import { faceLandmarks, fitEyeToFace, PAIR_SCALE_MAX, type EyeFit, type EyeSide } from '../face';
import { applyArchetype } from '../archetypes';
import { applyExpression } from '../expressions';
import { squeezeOf } from '../geometry/eye';
import { EyeSpec, FaceParams, type SceneInput } from '../schema';
import { applyEyeAxes, type BrowLash, type EyelidFold } from './random-axes';
import { lidDetailPatch, type LidDetailMode } from './eye-lid-detail';
import { pruneLidDetail } from './eye-lid-prune';
import { featureVariationPatch, type FeatureVariationMode } from './eye-feature-variation';
import { LashFamilyId, applyLashFamily, lashFamilyForSeed } from './eye-lash-families';
import { LOWER_PEAK_RANGE } from './eye-gallery-ext4';
import { EXTENDED_IDENTITIES, EXTENDED2_IDENTITIES, EXTENDED3_IDENTITIES, EXTENDED4_IDENTITIES, extended2Pair, extended3Pair, extended4Pair, extendedPair, galleryPair, GALLERY_IDENTITIES } from './eye-pool';
import { generateRandomEye } from './random-eye';
import { applyIrisFamily, irisFamilyForSeed, irisVariantForSeed } from './eye-iris-pipeline';
import { drawFaceParams, drawSkin, FACE_EXPRESSIONS, mouthFor, type ExpressionKind } from './random-face-helpers';
import { drawFaceExtras, type ExtrasOverride } from './random-face-extras';
import { deepMerge, drawAnatomy, type AnatomyOverride } from './random-face-anatomy';
import { randomNeck } from './random-face-neck';
import { drawStructure, type StructureOverride } from './random-face-structure';
import { noseArchetype, NOSE_ARCHETYPE_NAMES, type NoseArchetypeName } from '../face/nose/archetypes';
import { applyStylization } from '../face/stylize';
import { composeFaceVariety, NECK_VARIETY, type FaceVariety } from './face-variety';
import { beardClearOfChin, drawFeatures, faceAspect, featurePatch, visibleUnder, type DiversityOption, type FaceFeatures } from './face-diversity';
import { composeNose, NOSE_FAMILY_NAMES, type ComposedNose, type NoseAmplitude, type NoseFamily, type NoseGraft } from '../face/nose/grammar';
import { faceIsCel } from '../face/head-style';
import { skinAppearance } from '../render/face/face';
import { fromHsl, pullHue, toHsl } from '../appearance/hsl';
import { pick, range, type EyeInput } from './random-eye-helpers';
import { personaAnatomy, personaBase, personaExtras, type Persona } from './persona';
export type { Persona } from './persona';

export interface RandomFaceOptions extends ExtrasOverride {
  /**
   * DIVERSITÉ (`docs/FACE-DIVERSITY.md`), ACTIVE PAR DÉFAUT : chaque fonctionnalité développée (menton sculpté et ses traits, grande variété, persona,
   * lèvres détaillées, galerie d'yeux complète…) a une présence tirée dans un flux dérivé. Un objet force des présences ; `null` : visages d'avant, à l'octet près.
   * Les options explicites de l'appelant (`variety`, `structure`, `persona`, `anatomy`, options d'yeux) gardent le dernier mot.
   */
  readonly diversity?: DiversityOption;
  /** Sexe et âge (années) de l'hôte (itération 21, `persona.ts`) : mâchoire, menton, lèvres, cou, pilosité, coiffure, cheveux gris, bajoues. OPT-IN : absent, le visage est identique octet pour octet ; les surcharges explicites (`hair`, `facialHair`, `neck`, `anatomy`) l'emportent. Canon artistique, non mesuré. */
  readonly persona?: Persona;
  /** Amplitude du tirage du SYSTÈME de cou (masse, âge, trapèzes, tension, plis…), 0–1 ; défaut 0 = cou neutre d'avant (OPT-IN : le système change le cadre `lm.neck`, donc des visages existants bougeraient). Flux dérivé : le reste du visage ne bouge pas. */
  readonly neckVariety?: number;
  /** Preset de cou (`NECK_PRESETS`) appliqué sur les tirages et sous `neck` imposé. */
  readonly neckPreset?: string;
  /** Surcharges du nez, du menton, de la mâchoire, du matériau de peau, de l'éclairage et de l'apparence de la peau (fusion profonde sur les tirages). */
  readonly anatomy?: AnatomyOverride;
  /** Moteur de structure (T1–T13) : `true` ou un objet de surcharge active `anatomyEngine: 'structured'` et tire les axes de structure (flux dérivé : les autres tirages ne bougent pas). */
  readonly structure?: boolean | StructureOverride;
  /**
   * Archétype de nez mesuré sur references/nez/06.png (`pyramide`, `cloche-ailes`) imposé AU-DESSUS des tirages du nez ; `'random'` en tire un dans un flux
   * DÉRIVÉ (`seed ^ 0x6e6f7365`, ne bouge aucun autre tirage). OPT-IN : sans l'option, les visages sont identiques graine pour graine.
   * Étude `docs/NOSE-ARCHETYPE-WIRING.md` : la silhouette est la même en `classic` et en `structured` (écart de L/H < 0,002 sur 40 graines).
   */
  readonly noseArchetype?: NoseArchetypeName | 'random';
  /**
   * GRANDE VARIÉTÉ (`docs/FACE-VARIETY.md`) : compose proportions, nez, bouche, menton, mâchoire, joues, oreilles avec des plages larges et corrélées,
   * en moteur `structured` et proportions `free`. OPT-IN : sans l'option, les visages sont identiques graine pour graine.
   */
  readonly variety?: NoseAmplitude;
  /** Famille de nez de la grammaire (`docs/NOSE-GRAMMAR.md`) ; `'random'` laisse la graine choisir. Seul (sans `variety`), il ne change que le nez. */
  readonly noseFamily?: NoseFamily | 'random';
  /** Dos, pointe ou base de nez pris à une autre famille (`docs/NOSE-P3-SIDES.md`). Compose le nez comme `noseFamily`. */
  readonly noseGraft?: NoseGraft;
  /** Moteur de cheveux : 'v2' (défaut) ou 'classic' (reproduit exactement les visages d'avant la v2). */
  readonly hairEngine?: 'v2' | 'classic';
  /** Autorise des occlusions du visage par les cheveux tirées au hasard (v2) ; défaut : non. */
  readonly occlusions?: boolean;
  /** Identifiant de l'hôte ; les yeux en dérivent (`<id>-eye-left`, …). Défaut : `face-<seed hex>`. */
  readonly id?: string;
  /** 'gallery' (défaut) : paire d'yeux d'une des 48 identités des galeries ; 'extended' : une des 148 (48 + les 100 formes de `eye-gallery-ext`, identité tirée dans un flux DÉRIVÉ : les autres tirages ne bougent pas) ; 'extended2' (passe 9) : une des 248 (les 148 + les 100 de eye-gallery-ext2, 4 familles d'iris photo) ; 'random' : œil tiré de la seed du visage. */
  readonly eyeSource?: 'gallery' | 'random' | 'extended' | 'extended2' | 'extended3' | 'extended4';
  /** Creux de la paupière basse (`shape.lowerPeak`, passe 11) imposé aux DEUX yeux : un nombre (0,3–0,75) l'impose ; 'auto' le tire dans la plage mesurée 0,40–0,65 (flux dérivé dédié : aucun autre tirage ne bouge). Absent : yeux de l'identité tels quels (les identités 'extended4' portent déjà le leur). */
  readonly eyeLowerPeak?: number | 'auto';
  /** Famille de cils (réfs 12–16, voir eye-lash-families.ts) : un identifiant l'impose aux deux yeux ; 'auto' en tire une d'un flux dérivé dédié (les autres tirages ne bougent pas) ; absent ou null = cils de l'identité d'origine (visages d'avant inchangés). */
  readonly lashFamily?: LashFamilyId | 'auto' | null;
  /**
   * Fini des DEUX yeux (`EyeSpec.finish`). `'flat'` / `'cel'` / `'shaded'` l'imposent. `'auto'` accorde tête et yeux dans les DEUX sens : tête cel (`faceIsCel`) → yeux `cel` (aplats + ombre portée dure) ; identité à yeux
   * d'encre (aplats) sur une tête dont `anatomy.style` n'est pas imposé → tête cel ; sinon rien ne change. Absent : visages d'avant identiques. Ce que `checkEyePair` signale (`eyes-finish-matches-head`).
   */
  readonly eyeFinish?: 'auto' | 'shaded' | 'flat' | 'cel';
  /**
   * Détail palpébral et périoculaire (passe 30) : `'auto'` allume sur les DEUX yeux les feuilles 01 / 02 (tension, bords libres, pli partiel, paupières, compression, périoculaire + orbite anatomique, canthi, épicanthus),
   * tirées dans un flux DÉRIVÉ et adaptées au fini des yeux (aplats : pas de dégradés inertes). Absent ou `null` : visages identiques, octet pour octet. Voir `eye-lid-detail.ts`.
   */
  readonly eyeLidDetail?: LidDetailMode;
  /**
   * Variation couplée des paramètres d'yeux que la génération ne faisait jamais bouger (passe 45) : microdétails de la sclère et des tissus, pupille (décentrage nasal, irrégularité, bord), cils (dispersion, arc du bas), ligne humide, relief de la caroncule.
   * Deux latents (`wear` ← `persona.age`, `moist`) pilotent les feuilles de même nature : un œil fatigué cumule vaisseaux, ridules et marbrures. `'auto'` ; absent ou `null` : visages identiques, octet pour octet. Voir `eye-feature-variation.ts`.
   */
  readonly eyeFeatureVariation?: FeatureVariationMode;
  /**
   * Teinte d'ombre des yeux accordée à celle de la tête (passe 38 ; ADOPTÉE PAR DÉFAUT en passe 39). `'head'` (défaut, absent) : chaque œil reçoit `appearance.light.shadow` = l'ombre résolue de la peau de l'hôte (`skinAppearance`, la même que lisent le nez, la peau et les cheveux), ramenée à la TEINTE de l'aplat d'ombre de la tête (`cel().shade`) ; luminosité et saturation de l'ombre inchangées.
   * Sans cela, un œil sans `appearance` teinte ses ombres (paupières, pli, canthus, ombre portée) par `darken(peau, 0,5)` : écart de teinte avec l'ombre de la tête 10,8° en médiane, 25° au maximum (60 graines, passe 37).
   * Seule la teinte d'ombre est transmise (aucun étalonnage, aucun effet : l'iris et la sclère ne changent pas). Les yeux déjà dotés d'une `appearance` sont laissés tels quels. Fini `cel` : l'aplat d'ombre portée et de pli prend cette teinte (passe 39, `flattenEye`).
   * Fini `flat` (encre) : aucune ombre de peau à teinter, le trait garde l'encre de `lids.material` (noire dans les références au trait). `null` : désactivé, visages identiques à ceux d'avant la passe 39, octet pour octet.
   */
  readonly eyeShade?: 'head' | null;
  /**
   * Passe 47 — BRANCHEMENT : le tirage par défaut (galerie de 48 identités, sans détail ni variation) ne rejoint aucune des iris, pupilles, cils et canthi des passes 9 à 46. `'full'` pose en une option ce que le moteur d'yeux sait faire de plus riche :
   * `eyeSource: 'extended4'` (448 identités, familles d'iris photo comprises), `eyeLidDetail: 'auto'`, `eyeFeatureVariation: 'rich'` (pupilles, reflets, cils, usure, humidité couplés). Une option explicite de l'appelant garde le dernier mot ;
   * absent : visages identiques, octet pour octet (aucune empreinte existante ne bouge).
   */
  readonly eyePreset?: 'full';
  /**
   * Passe 52 — FORMES D'ŒIL TRACÉES sur références (contour, encre, habillage), dans le pipeline principal : `'auto'` (défaut, absent) en tire une pour 45 % des graines et la garde si l'iris reste lisible (≈ 37 % des visages ; sinon l'œil d'origine),
   * à graine propre (aucun autre tirage ne bouge). Un choix explicite de l'appelant garde le dernier mot : `eyeSource`, `identity` ou `lashFamily` donnés (hors mode `rich`) la désactivent.
   * `null` : visages identiques à ceux d'avant la passe 52, octet pour octet.
   */
  readonly eyeShapes?: 'auto' | null;
  /**
   * Passe 53 — FAMILLES D'IRIS tirées des références, dans le pipeline principal : `'auto'` (défaut, absent) en pose une sur 40 % des graines (les mêmes pour les deux yeux, graine propre) ;
   * un identifiant du registre (`IRIS_FAMILY_IDS`) l'impose. Yeux en aplats (`flat` / `cel`) : inchangés. `eyeSource`, `identity`, `lashFamily` ou le mode `rich` désactivent le tirage `'auto'`.
   * `null` : visages identiques à ceux d'avant la passe 53, octet pour octet.
   */
  readonly eyeIris?: 'auto' | (string & {}) | null;
  /**
   * Passe 53 — VARIANTE de la famille d'iris (`eye-iris-variation.ts`) : un numéro (0 = fidèle à la référence). Absent ou `'auto'` : tirée de la graine pour une famille
   * tirée (un quart reste fidèle), 0 pour une famille imposée par `eyeIris`. `null` : toujours fidèle.
   */
  readonly eyeIrisVariation?: 'auto' | number | null;
  /** Passe 53 — YEUX FERMÉS (`lids.closed`) : `rest` / `smile` / `tight` pour les deux yeux, `wink` = clin d'œil (l'œil droit sourit fermé). Absent : ouverts. */
  readonly eyeClosed?: 'rest' | 'smile' | 'tight' | 'wink';
  /** Identité de galerie imposée (0–47, 0–147 si eyeSource = 'extended', 0–247 si 'extended2', 0–347 si 'extended3', 0–447 si 'extended4') ; sinon tirée. Ignoré si eyeSource = 'random'. */
  readonly identity?: number;
  /** Expression imposée (yeux ET bouche) ; sinon tirée. */
  readonly expression?: { readonly kind: ExpressionKind; readonly intensity: number };
  /** Grosseur voulue des yeux (1 = normale) ; l'orbite la borne. */
  readonly eyeSize?: number;
  /** Position/échelle du visage dans la scène (les yeux, enfants de l'hôte, suivent). */
  readonly transform?: { readonly x?: number; readonly y?: number; readonly scale?: number; readonly rotationDeg?: number };
}

export interface RandomFace {
  readonly objects: SceneInput['objects'];
  /** Identité de galerie utilisée, ou null (yeux tirés). */
  readonly identity: number | null;
  readonly width: number;
  readonly height: number;
  /** Paramètres du visage (parsés) et ajustement de chaque œil : pour les tests et les artefacts de preuve. */
  readonly params: FaceParams;
  readonly fits: Record<EyeSide, EyeFit>;
  /** Axes indépendants tirés pour ce visage (pli de l'œil, sourcils/cils) : pour les tests et les artefacts. */
  readonly axes: { readonly fold: EyelidFold; readonly browLash: BrowLash };
  /** Présences tirées par la couche de diversité (`null` si `diversity: null`). */
  readonly features: FaceFeatures | null;
  /** Nez composé par la grammaire (famille, facteurs, asymétrie) quand `variety` ou `noseFamily` est demandé ; sinon `null`. */
  readonly noseMorphology: ComposedNose | null;
}

/**
 * Visage complet aléatoire et déterministe : crâne/mâchoire, oreilles, nez, bouche, teinte de peau,
 * cou, cheveux (11 coiffures × 5 textures indépendantes), pilosité (moustaches, barbes, favoris), asymétrie légère, plus une PAIRE d'yeux
 * (gauche/droite) posée comme enfants du visage sur les ancres des canthi internes. Les yeux sont ajustés à l'orbite (`face/fit-eye.ts`) : leur position est
 * celle du visage, leur taille est bornée par lui, quelle que soit leur forme.
 */
export function generateRandomFace(seed: number, options0: RandomFaceOptions = {}): RandomFace {
  // Seuls `variety` et `structure` décident de la morphologie ; les choix de nez (`noseFamily`, `noseArchetype`, `anatomy.nose`) ne touchent que le nez.
  const callerMorphology = !!(options0.variety || options0.structure);
  const drawnFeatures = options0.diversity === null ? null : drawFeatures(seed, { callerMorphology, structured: !!options0.structure || !!options0.variety, persona: options0.persona }, options0.diversity);
  // Les présences tirées deviennent des options, seulement là où l'appelant n'a rien choisi.
  const eyesFree = options0.eyeSource === undefined && options0.identity === undefined && options0.lashFamily === undefined && options0.eyeLidDetail === undefined && options0.eyeFeatureVariation === undefined;
  const persona = options0.persona ?? drawnFeatures?.persona ?? undefined;
  const amplitude = options0.variety ?? drawnFeatures?.morphology ?? undefined;
  // La galerie complète (mode `rich`) coupe les familles d'iris tirées (passe 53) : quand la graine en porte une, c'est elle qui est montrée.
  const irisDue = (options0.eyeIris === undefined || options0.eyeIris === 'auto') && irisFamilyForSeed(seed) !== null;
  const richForced = typeof options0.diversity === 'object' && options0.diversity?.richEyes === true;
  const preset = options0.eyePreset ?? (drawnFeatures?.richEyes && eyesFree && (!irisDue || richForced) ? 'full' as const : undefined);
  const drawnOptions: RandomFaceOptions = { ...options0, ...(persona ? { persona } : {}), ...(amplitude ? { variety: amplitude } : {}) };
  const options: RandomFaceOptions = preset === 'full' ? { ...drawnOptions, eyeSource: options0.eyeSource ?? 'extended4', eyeLidDetail: options0.eyeLidDetail ?? 'auto', eyeFeatureVariation: options0.eyeFeatureVariation ?? 'rich' } : drawnOptions;
  const rnd = mulberry32(seed >>> 0);
  const width = range(rnd, 300, 380);
  const drawnAspect = range(rnd, 1.1, 1.4);
  const height = width * (drawnFeatures?.faceType ? faceAspect(seed, drawnFeatures.faceType) : drawnAspect);
  const skin = drawSkin(rnd);
  const kind = options.expression?.kind ?? pick(rnd, FACE_EXPRESSIONS);
  const intensity = options.expression?.intensity ?? range(rnd, 0.5, 1);
  const rollDeg = range(rnd, -4, 4);
  const drawnIdentity = Math.floor(rnd() * GALLERY_IDENTITIES);
  const base = personaBase(drawFaceParams(rnd, mouthFor(kind, intensity)), options.persona);
  const extras0 = drawFaceExtras(rnd, options, { hairEngine: options.hairEngine, occlusions: options.occlusions });
  // Persona : calculé APRÈS tous les tirages (flux dérivé), sous les surcharges explicites de l'appelant (`options.hair`, `facialHair`, `neck`).
  const px = personaExtras(seed, options.persona, extras0 as never);
  const extras = px ? { ...extras0, neck: { ...extras0.neck, ...px.neck, ...options.neck }, hair: { ...extras0.hair, ...px.hair, ...options.hair }, facialHair: { ...extras0.facialHair, ...px.facialHair, ...options.facialHair } } as typeof extras0 : extras0;
  // Un détail du menton tiré retire la barbe qui le couvrirait (la pilosité imposée par l'appelant reste).
  const facialHair = drawnFeatures && !options.facialHair ? beardClearOfChin(drawnFeatures, extras.facialHair as { beard?: string }) : extras.facialHair;
  // `richEyes` n'est annoncé que si la galerie complète est réellement posée.
  const features = drawnFeatures && visibleUnder({ ...drawnFeatures, richEyes: preset === 'full' && options0.eyePreset === undefined }, (extras.hair as { style: string }).style, options0.diversity ?? {});
  // Identité et paire d'yeux : calculées ICI (avant l'anatomie) car `eyeFinish: 'auto'` lit leur fini pour décider du style de la tête ; aucun tirage `rnd` entre les deux : flux inchangés.
  const expression = { kind, intensity };
  const source = options.eyeSource ?? 'gallery';
  const gallery = source === 'gallery' || source === 'extended' || source === 'extended2' || source === 'extended3' || source === 'extended4';
  // 'extended2' (passe 9) : 248 identités (148 + les 100 de eye-gallery-ext2), même flux dérivé que 'extended' ; 'extended' et 'gallery' gardent leurs tirages.
  // 'extended3' (passe 10) : 348 identités (248 + les 100 de eye-gallery-ext3), même flux dérivé ; les autres sources gardent leurs tirages.
  const identity = source === 'extended4' ? (options.identity ?? Math.floor(mulberry32((seed ^ 0x5eed1de9) >>> 0)() * EXTENDED4_IDENTITIES)) : source === 'extended3' ? (options.identity ?? Math.floor(mulberry32((seed ^ 0x5eed1de9) >>> 0)() * EXTENDED3_IDENTITIES)) : source === 'extended2' ? (options.identity ?? Math.floor(mulberry32((seed ^ 0x5eed1de9) >>> 0)() * EXTENDED2_IDENTITIES)) : source === 'extended' ? (options.identity ?? Math.floor(mulberry32((seed ^ 0x5eed1de9) >>> 0)() * EXTENDED_IDENTITIES)) : gallery ? (options.identity ?? drawnIdentity) : null;
  const pair0: Record<EyeSide, EyeInput> = gallery
    ? source === 'extended4' ? extended4Pair(identity as number, expression) : source === 'extended3' ? extended3Pair(identity as number, expression) : source === 'extended2' ? extended2Pair(identity as number, expression) : source === 'extended' ? extendedPair(identity as number, expression) : galleryPair(identity as number, expression)
    : (() => {
        const eye = generateRandomEye(seed, { expression });
        return { left: { ...eye, shape: { ...eye.shape, outerSide: 'left' } }, right: { ...eye, shape: { ...eye.shape, outerSide: 'right' } } };
      })();

  // Nouveaux axes (nez, menton, mâchoire, matériau, éclairage, apparence) : flux de tirage DÉRIVÉ, les tirages existants ne bougent pas.
  const archetype = options.noseArchetype === 'random' ? NOSE_ARCHETYPE_NAMES[Math.floor(mulberry32((seed ^ 0x6e6f7365) >>> 0)() * NOSE_ARCHETYPE_NAMES.length)] : options.noseArchetype;
  // L'archétype est une SURCHARGE du tirage : posée sous `anatomy.nose` explicite (l'utilisateur garde le dernier mot).
  // `eyeFinish: 'auto'` (passe 19), sens « les yeux d'encre mènent » : une identité à yeux en aplats (réfs 13/17) sur une tête dont le style n'est pas imposé rend la TÊTE cel.
  const inkEyes = options.eyeFinish === 'auto' && options.anatomy?.style === undefined && pair0.left.kind === 'eye' && (pair0.left as { finish?: string }).finish === 'flat';
  const personaAn = personaAnatomy(seed, options.persona), anatomyUser: AnatomyOverride | undefined = personaAn ? deepMerge(personaAn, options.anatomy) : options.anatomy;
  const anatomyIn: AnatomyOverride | undefined = inkEyes ? { ...(anatomyUser ?? {}), style: 'cel' } : anatomyUser;
  const anatomyOver = archetype ? { ...(anatomyIn ?? {}), nose: deepMerge((noseArchetype(archetype) as { nose: Record<string, unknown> }).nose, anatomyIn?.nose as Record<string, unknown> | undefined) } as AnatomyOverride : anatomyIn;
  const anatomy = drawAnatomy(seed, skin, anatomyOver);
  const family = options.noseFamily && options.noseFamily !== 'random' ? options.noseFamily : undefined;
  if (family && !NOSE_FAMILY_NAMES.includes(family)) throw new Error(`noseFamily inconnue : ${family}`);
  const variety: FaceVariety | null = options.variety ? composeFaceVariety(seed, { amplitude: options.variety, width, height, ...(family ? { noseFamily: family } : {}), ...(options.noseGraft ? { noseGraft: options.noseGraft } : {}) }) : null;
  // Sous `variety`, le cou varie aussi (sauf réglage explicite de l'appelant).
  const neckVariety = options.neckVariety ?? (options.variety ? NECK_VARIETY[options.variety] : 0);
  const merged = { ...base, ...anatomy, nose: { ...(base.nose ?? {}), ...(anatomy.nose ?? {}) }, neck: randomNeck(seed, extras.neck as Record<string, unknown>, options.neck as Record<string, unknown> | undefined, { variety: neckVariety, preset: options.neckPreset }), hair: extras.hair, facialHair, asymmetry: extras.asymmetry };
  // Structure (optionnelle) : axes tirés dans un flux dérivé, fusionnés en profondeur. Puis profil de stylisation appliqué UNE fois (idempotent) : les repères qui suivent
  // (ajustement des yeux) lisent déjà la géométrie stylisée.
  const withStructure = options.structure ? deepMerge(merged, drawStructure(seed, options.structure === true ? {} : options.structure)) : merged;
  // Grammaire (opt-in) : composée APRÈS tous les tirages historiques. Priorité croissante : grammaire < persona < surcharges de l'appelant.
  const composed: ComposedNose | null = variety ? variety.nose : options.noseFamily || options.noseGraft ? composeNose(seed, { amplitude: 'wide', eyeGap: withStructure.eyeGap ?? 0.2, ...(family ? { family } : {}), ...(options.noseGraft ? { graft: options.noseGraft } : {}) }) : null;
  const over = JSON.parse(JSON.stringify({ nose: anatomyOver?.nose, chin: anatomyOver?.chin, jaw: anatomyOver?.jaw })) as Record<string, unknown>;
  const layer = variety ? personaBase(variety.params, options.persona) : composed ? { nose: composed.nose } : null;
  const composedFace = layer ? deepMerge(deepMerge(withStructure, layer as Record<string, unknown>), over) : withStructure;
  // Diversité : traits présents, puis de nouveau les choix du persona, de l'appelant (`anatomy`) et sa surcharge de structure, qui priment.
  const grammar = features ? deepMerge(deepMerge(deepMerge(composedFace, featurePatch(seed, features) as Record<string, unknown>), over), typeof options.structure === 'object' ? (options.structure.patch as Record<string, unknown> | undefined) : undefined) : composedFace;
  const params = applyStylization(FaceParams.parse(grammar));
  const lm = faceLandmarks(params, width, height);

  const id = options.id ?? `face-${(seed >>> 0).toString(16)}`;
  const lashFam = options.lashFamily ? (options.lashFamily === 'auto' ? lashFamilyForSeed(seed) : options.lashFamily) : null;
  const withLashes = (e: EyeInput): EyeInput => (lashFam && e.kind === 'eye' ? (applyLashFamily(e as unknown as Record<string, unknown>, lashFam) as unknown as EyeInput) : e);
  // Creux de la paupière basse (passe 11) : même valeur pour les deux yeux (une paire a le même profil, miroir près).
  const lp = options.eyeLowerPeak === undefined ? undefined : options.eyeLowerPeak === 'auto' ? LOWER_PEAK_RANGE[0] + mulberry32((seed ^ 0x10ae9ea4) >>> 0)() * (LOWER_PEAK_RANGE[1] - LOWER_PEAK_RANGE[0]) : options.eyeLowerPeak;
  const withPeak = (e: EyeInput): EyeInput => (lp !== undefined && e.kind === 'eye' ? ({ ...e, shape: { ...e.shape, lowerPeak: lp } } as EyeInput) : e);
  // `auto` : tête cel + identité non encre → fini `cel` (aplats + ombre portée dure, comme la peau cel) ; identité encre (déjà `flat`, sans ombre : réfs 13/17) inchangée ; tête lisse : rien.
  const inkPair = pair0.left.kind === 'eye' && (pair0.left as { finish?: string }).finish === 'flat';
  const finish = options.eyeFinish === 'auto' ? (faceIsCel(params) && !inkPair ? 'cel' : undefined) : options.eyeFinish;
  const withFinish = (e: EyeInput): EyeInput => (finish && e.kind === 'eye' ? ({ ...e, finish } as EyeInput) : e);
  // Passe 51, pipeline principal depuis la passe 52 (voir `eyeShapes`) : famille de FORME tracée, posée AVANT les cils explicites et l'ajustement au visage (qui lit la silhouette réelle).
  const imposed = options.eyeFeatureVariation !== 'rich' && (options.identity != null || options.lashFamily != null || options.eyeSource != null);
  const shapeFam = options.eyeShapes === null || imposed ? null : shapeFamilyForSeed(seed);
  const withShape = (e: EyeInput): EyeInput => (shapeFam ? applyShapeFamily(e, shapeFam, shapeFamilyRnd(seed)) : e);
  // Passe 53 : famille d'iris (voir `eyeIris`), après la forme (sa géométrie est gardée) ; ni sur l'encre ni sur le cel, qui retirent tout ce qu'elle peint.
  const irisAuto = options.eyeIris === undefined || options.eyeIris === 'auto';
  const irisFam = inkPair || finish === 'cel' || finish === 'flat' ? null : irisAuto ? (imposed || options.eyeFeatureVariation === 'rich' ? null : irisFamilyForSeed(seed, options0.diversity !== null)) : (options.eyeIris as string | null);
  const vary = options.eyeIrisVariation;
  const variant = typeof vary === 'number' ? vary : vary === null || (vary === undefined && !irisAuto) ? 0 : irisVariantForSeed(seed);
  const withIris = (e: EyeInput): EyeInput => (irisFam ? applyIrisFamily(e, irisFam, seed, variant) : e);
  const dress = (e: EyeInput): EyeInput => withFinish(withPeak(withLashes(withIris(withShape(e)))));
  const shut = (e: EyeInput, side: EyeSide): EyeInput => {
    const c = options.eyeClosed;
    if (!c || e.kind !== 'eye' || (c === 'wink' && side !== 'right')) return e;
    return { ...e, lids: { ...(e.lids ?? {}), closed: { mood: c === 'wink' ? 'smile' : c } } } as EyeInput;
  };
  const pair: Record<EyeSide, EyeInput> = { left: shut(dress(pair0.left), 'left'), right: shut(dress(pair0.right), 'right') };

  const sides: EyeSide[] = ['left', 'right'];
  const anchors = sides.map((side) => {
    const P = side === 'left' ? lm.innerCanthus.left : lm.innerCanthus.right;
    return { id: `canthus-${side}`, x: P.x / (width / 2), y: P.y / (height / 2) };
  });
  const t = options.transform ?? {};
  const host: SceneInput['objects'][number] = {
    kind: 'host',
    id,
    transform: { x: t.x ?? 0, y: t.y ?? 0, scale: t.scale ?? 1, rotationDeg: (t.rotationDeg ?? 0) + rollDeg },
    shape: 'face',
    width,
    height,
    material: { preset: 'matte', color: skin },
    face: params,
    anchors,
  };
  const withAxes = (e: EyeInput): EyeInput => (e.kind === 'eye' ? applyEyeAxes(e, extras.fold, extras.browLash) : e);
  const fitOpts = { size: options.eyeSize, perimeters: !!options.structure || !!variety };
  const fits = { left: fitEyeToFace(withAxes(pair.left), 'left', lm, fitOpts), right: fitEyeToFace(withAxes(pair.right), 'right', lm, fitOpts) };
  // Appariement : si l'écart d'échelle dépasse la borne anatomique (yeux bridés par le sourcil + asymétrie d'ouverture), l'œil le plus grand est ramené sous `plus petit × PAIR_SCALE_MAX`.
  const [big, small] = fits.left.scale >= fits.right.scale ? (['left', 'right'] as const) : (['right', 'left'] as const);
  if (fits[big].scale > fits[small].scale * PAIR_SCALE_MAX) fits[big] = fitEyeToFace(withAxes(pair[big]), big, lm, { ...fitOpts, maxScale: fits[small].scale * PAIR_SCALE_MAX });
  // Détail palpébral / périoculaire (passe 30) : APRÈS l'ajustement (la taille réelle de l'œil en pixels décide des détails fins), même tirage pour les deux yeux, adapté au FINI effectif.
  if (options.eyeLidDetail === 'auto' || options.eyeFeatureVariation === 'auto' || options.eyeFeatureVariation === 'rich') for (const side of sides) {
    const e = fits[side].eye; if (e.kind !== 'eye') continue;
    const fin = (e as { finish?: 'shaded' | 'flat' | 'cel' }).finish ?? 'shaded'; const px = (e as { shape: { width: number } }).shape.width * fits[side].scale * Math.abs(t.scale ?? 1);
    const sq = squeezeOf(applyExpression(applyArchetype(EyeSpec.parse({ ...e, id: 'probe' }))).shape);   // fermeture de l'œil par l'expression (comme `resolveEye`)
    const withLid = options.eyeLidDetail === 'auto' ? { ...e, ...lidDetailPatch(seed, fin, e as never, px, sq) } : e;
    const withFeat = options.eyeFeatureVariation ? { ...withLid, ...featureVariationPatch(seed, fin, withLid as never, px, options.persona?.age, undefined, options.eyeFeatureVariation, irisAuto && (options0.diversity === null ? 'historic' as const : true)) } : withLid;   // passe 45 : APRÈS le détail palpébral (lit ses `lids` / `canthi`)
    fits[side] = { ...fits[side], eye: pruneLidDetail(withFeat as EyeInput, { transform: fits[side].transform }).eye }; // la sonde juge l'œil à la taille de l'ajustement (échelle de la scène non incluse : choix conservateur, cohérent avec `verifyEye(objet)`)
  }
  if (shapeFam && fits.left.eye.kind === 'eye') {   // passe 51 : iris lisible sur les enveloppes tracées (expression comprise), même correction pour les deux yeux
    const kept = keepIrisReadable([fits.left.eye, fits.right.eye]);
    if (!kept) return generateRandomFace(seed, { ...options0, eyeShapes: null });   // la famille tirée ne tient pas sur ce visage : son œil d'origine, à l'octet près
    fits.left = { ...fits.left, eye: kept[0]! }; fits.right = { ...fits.right, eye: kept[1]! };
  }
  // Teinte d'ombre des yeux accordée à celle de la tête (passe 38, opt-in) : seule `light.shadow` est transmise (aucun étalonnage ni effet).
  if (options.eyeShade !== null) {   // passe 39 : adopté par défaut (absent = 'head') ; `null` = ancien comportement, octet pour octet
    const ra = skinAppearance(skin, params);
    const shadow = fromHsl(pullHue(toHsl(ra.shadow), toHsl(ra.cel().shade).h, 1));   // luminosité et saturation de l'ombre, TEINTE de l'ombre visible de la tête (aplat cel)
    for (const side of sides) { const e = fits[side].eye; const ap = (e as { appearance?: { light?: unknown } }).appearance; if (e.kind !== 'eye' || ap?.light) continue; fits[side] = { ...fits[side], eye: { ...e, appearance: { ...(ap ?? {}), light: { shadow, rimStrength: 0 } } } as EyeInput }; }   // passe 46 : l'apparence posée par la variation (reflets, ombre) est conservée, seule `light` est ajoutée }
  }
  const eyes = sides.map((side): SceneInput['objects'][number] => {
    const fit = fits[side];
    return { ...fit.eye, id: `${id}-eye-${side}`, place: { host: id, anchors: [`canthus-${side}`] }, transform: fit.transform };
  });
  return { objects: [host, ...eyes], identity, width, height, params, fits, axes: { fold: extras.fold, browLash: extras.browLash }, noseMorphology: composed, features };
}

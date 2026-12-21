import type { StraySpec } from './strays';
import { prng } from '../vec';
import { BUNS_RANGES } from '../buns/buns';
import { SLEEK_MEASURED as MS } from './refs';
import type { CastSpec } from './cast';
import { sampleRough, type RoughSpec } from './rough';
import type { HemSpec } from './hem';
import { sampleGlow, type GlowSpec } from './glow';
import { sampleBlade, type BladeSpec } from './blade45';
import { samplePanel45, type Panel45Spec } from './panel45';
import type { Nape46Spec } from './nape46';

/**
 * SPÉCIFICATION DE LA FAMILLE « LONGS LISSES À MÈCHES FUSELÉES » (passe 30). Les contrôles sont des GRANDEURS (mesurées sur la référence 60 quand c'est écrit « mesuré ») : hauteur de frange, écart entre pointes, effilage, matière du reflet ;
 * la forme de chaque mèche en est DÉDUITE (`outline.ts`), sa matière aussi (`look.ts`). Unités : H = hauteur de tête ; t = 0 au sommet du crâne, 1 au menton ; s = écart à l'axe du visage.
 * Ce qui est DÉDUIT (jamais mesuré : une seule image) : volume au-dessus du crâne (`lift`), nombre et longueur des mèches latérales, mèches de la calotte, arrière de la tête — tirés dans des plages LARGES, marqués tels dans docs/HAIR-SLEEK-FAMILY.md.
 */
export interface CurtainSpec { readonly n: number; readonly len: number; readonly w: number; readonly drift: number; readonly wave: number;
  // Degrés de liberté OPTIONNELS (passe 31, famille `bob`) : absents = comportement de la passe 30 inchangé (mêmes tirages, mêmes octets). Angles en ° à la verticale, POSITIFS vers l'extérieur de la tête.
  readonly fanTop?: number; readonly fanTip?: number;   // angle de la mèche à la racine (défaut 4-10) et à la pointe (défaut −3…−9 : pointe rentrée) ; > 0 en pointe = pointe relevée vers l'extérieur (« flip »)
  readonly rootStep?: number; readonly lenStep?: number; readonly tail?: number;   // tail : longueur de queue effilée imposée (H ; défaut 0,2-0,42) — un ourlet net a une queue courte   // décalage de racine entre couches (défaut 0,05 H) ; allongement relatif par couche (défaut 0,10 : coupe dégradée)
}   // nombre de mèches, longueur sous la mâchoire, largeur max d'une mèche, dérive vers l'extérieur, ondulation
export interface MatSpec { readonly base: number; readonly drift: number; readonly rootAO: number; readonly tipShade: number; readonly cyl: number; readonly fibres: number; readonly fibreContrast: number;
  readonly hlU: number; readonly hlW: number; readonly hlGain: number; readonly hlOff: number; readonly teeth: number; readonly amp: number; readonly trough: number; readonly troughAfter: number; readonly recovery: number; readonly hlCover: number; readonly spread: number;
  readonly diff: number; readonly streaks: number; readonly shadow: number;
  // passe 33 (familles ondulées) — optionnels : absents = comportement des passes 30-32 inchangé
  readonly cgrow?: number;   // croissance du CONTRASTE de la racine à la pointe (modelé, reflet, creux × (1 + (cgrow − 1) · u)) : mesuré sur 06, la pointe contraste ×1,7 plus que la racine (`BOB_CONTRAST_GROWTH`)
  readonly hlLen?: number;   // allongement du reflet le long de la mèche (× ; ondulés : 2-3 : un filet qui suit l'onde plutôt qu'une pastille)
  readonly depth?: number;   // gris retirés au plan le plus profond (rideaux), 0,6 × à la couronne et à la frange arrière, 0 à la frange avant : les sous-couches sombres de 06 (matière « depuis dessous »)
  readonly step?: number;   // passe 36 : marche de postérisation du corps (gris) ; absent = 8 (passes 30-35)
  readonly along?: { readonly len: number; readonly kw: number };   // passe 36 : reflet en rubans emboîtés le long de la mèche (strand/cel.ts) ; absent = lentille
  readonly legacyLens?: boolean;
  readonly cast?: CastSpec }   // passe 34 : ombre portée entre mèches (cast.ts) ; absent = aucune ombre, mêmes octets qu'avant   // passe 32 : true = reflet en lentille PAR MÈCHE (passes 30-31), sert au rejeu et à la mesure avant / après ; absent = bande commune au groupe (`strand/band.ts`)   // passe 31 : amplitude du modelé de la coque (gris / unité de N·L), filets lumineux max., profondeur de l'ombre de contact (gris)
/**
 * FRANGE EN BALAYAGE / RIDEAU (passe 33). MESURÉ sur 06 : la frange n'est PAS une rangée de pointes coupées à hauteur de front, c'est un rideau : les mèches naissent à la raie près de la ligne des cheveux et filent en diagonale vers chaque tempe ;
 * le front reste ouvert au centre (bord de frange à t ≈ 0,22 au centre, ≈ 0,40 aux tempes, lu à l'œil ±0,03 sur la 06 : `refs/wavy-measures.json`). Quatre descripteurs :
 *   open  t du bord de frange au centre, à la raie (DÉDUIT : 0,16-0,32) ; wing  portée de chaque aile (|s − raie| de la pointe la plus éloignée, H) ; edge  t du bord de frange au bout de chaque aile ; angle  inclinaison (° depuis la verticale) des mèches à la racine pour la plus éloignée.
 * Les deux ailes sont indépendantes : une raie décalée en est le cas où l'une est plus courte que l'autre (`partOff` ≠ 0).
 */
export interface SweepSpec { readonly open: number; readonly wing: readonly [number, number]; readonly edge: readonly [number, number]; readonly angle: number }
/** ONDES D'UNE COIFFURE (passe 33) : un CHAMP d'ondes partagé par les mèches, pas un tirage par mèche. amp : amplitude (H) ; cycles : nombre de périodes sur la mèche ; coherence ∈ [0,1] : part de la phase imposée par la position (1 = voisines en phase : une vague qui s'écoule ; 0 = bruit) ; flick : retournement de la pointe (H, > 0 vers l'extérieur). */
export interface WaveSpec { readonly amp: number; readonly cycles: number; readonly coherence: number; readonly flick: number; readonly from: number }
/**
 * FINITION DES RIDEAUX (passe 37) : sur des mèches longues, le reflet « anneau » (bande en travers, mesurée sur 60) n'a de sens que sur la calotte ; sur un rideau il laissait une pointe horizontale à hauteur d'oreille (planche 04 de la passe 36).
 * Les rideaux reçoivent donc un reflet en RUBANS emboîtés qui suit la mèche (`strand/cel.ts`, déjà utilisé par les ondulés), un modelé plus fin (`step`, marche de postérisation en gris) et, pour le carré, une nuque en mèches.
 * `len` demi-longueur du halo (fraction de la mèche), `kw` largeur relative du halo, `step` marche de postérisation. DÉDUITS (jugement visuel, aucune mesure par mèche) : plages dans `SLEEK_RANGES.fin*`. Absent = passe 36 octet pour octet.
 */
export interface FinishSpec { readonly len: number; readonly kw: number; readonly step: number; readonly smooth?: SmoothSpec }
/**
 * MODELÉ CONTINU (passe 38). Deux défauts de la passe 37 sur les rideaux sombres : (1) une coupe horizontale franche à mi-hauteur, due au « creux derrière le reflet » (−35 % de luminance, mesuré sur la réf. 60 pour un reflet TRANSVERSAL) resté actif derrière un reflet en ruban qui suit la mèche ;
 * (2) des paliers de ton le long de la mèche (marche 3-5 gris) alors que la réf. 06 est un dégradé continu. `glide` = marche de ton LE LONG de la mèche (gris, bien plus fine que `step`) ; les bandes en travers (éclairé / liseré) gardent `step`. Le creux est retiré des rideaux dès que `smooth` est présent.
 * `glide` : DÉDUIT (jugement visuel + borne mesurée : écart de ton entre deux tranches ≤ 2 gris, sous le seuil visible sur fond sombre) ; absent = passe 37 octet pour octet.
 */
export interface SmoothSpec { readonly glide: number }
/**
 * RETOMBÉE FOURCHUE (passe 38, géométrie dans `fall.ts`) : une mèche de rideau longue se scinde en 1-2 sous-mèches qui divergent, au lieu de tomber en dalle à bords parallèles. `split` : où la mère se scinde (fraction de sa longueur) ; `spread` : écartement des pointes (H) ;
 * `drop` : raccourcissement des sous-mèches (fraction de la longueur restante) ; `childW` : largeur relative ; `two` : probabilité d'une 2ᵉ fourche. DÉDUITS (aucune référence de long lisse mesurée). Absent = passe 37 octet pour octet.
 */
export interface FallSpec { readonly split: number; readonly spread: number; readonly drop: number; readonly childW: number; readonly two: number }
export interface SleekSpec {
  readonly nape46?: Nape46Spec;   // passe 46 : ourlet de nuque en grands lobes irréguliers au lieu de la rangée de dents égales (`nape46.ts`, docs/HAIR-PASS46.md) ; absent = passe 45 octet pour octet
  readonly blade45?: BladeSpec;   // passe 45 : mèches en lames à largeur variable (rideaux, sous-mèches : `blade45.ts`, docs/HAIR-PASS45.md) ; absent = passe 44 octet pour octet
  readonly panel45?: Panel45Spec;   // passe 45 : frange en PANNEAUX de la réf. 04 (`panel45.ts`) au lieu de la coupe franche de la 60 ; exige `blade45` ; absent = coupe franche de la passe 44
  readonly glow?: GlowSpec;   // passe 44 : halo des reflets de calotte (`glow.ts`, docs/HAIR-PASS44-LOOK.md) ; absent = passe 43 octet pour octet
  readonly contain?: { readonly margin: number };   // passe 43 : mèches de calotte / frange ramenées DANS le dôme (`contain.ts`, docs/HAIR-PASS43.md) ; absent = passe 42 octet pour octet
  readonly crisp?: boolean;   // passe 42 : tranches de mèches à coins vifs (`blade.ts#crispPath`, docs/HAIR-PASS42-CRISP.md) ; absent = contours lissés de la passe 41 octet pour octet
  readonly hem?: HemSpec;   // passe 41 : ourlet des rideaux du carré / des ondulés (bout arrondi, paquets de longueurs : voir `hem.ts`) ; absent = passe 40 octet pour octet
  readonly p39?: RoughSpec;   // passe 39 : irrégularité organisée (reflets en fragments, fentes de frange à queue lourde, contour extérieur vivant, profondeur) ; absent = passe 38 octet pour octet (voir `rough.ts`)
  readonly fall?: FallSpec;   // passe 38 : retombée fourchue des longs (voir `FallSpec`) ; sans `finish` ou sur les ondulés : ignorée
  readonly finish?: FinishSpec;   // passe 37 : finition des rideaux (reflet en rubans, modelé fin, nuque en mèches) ; absent = rejeu de la passe 36
  readonly rootFit?: boolean;   // passe 36 : racine des rideaux accrochée au crâne (sleek / bob ; les ondulés l'ont depuis la passe 35 via `wavy`) ; absent = racine de la passe 30, à rejouer pour mesurer l'avant / après
  readonly strays?: StraySpec;   // passe 35 : fils volants qui se retournent (sleek/strays.ts) ; absent = aucun (octets des passes précédentes inchangés)
  readonly sweep?: SweepSpec; readonly wavy?: WaveSpec;   // passe 33 : absents = frange droite et mèches droites (graines des passes 30-32 inchangées)
  readonly sideFlare?: number;   // passe 31 (carré) : évasement du contour du crâne entre la tempe et la mâchoire (H) ; absent = 0 = comportement de la passe 30
  readonly domeTop: number; readonly rD: number; readonly tSide: number; readonly jawT: number; readonly fringeT: number;   // calotte (même repère que les chignons et la hime)
  readonly bangHalf: number; readonly partOff: number; readonly edgeDrop: number; readonly edgeJit: number; readonly bevel: number;   // frange : demi-largeur, raie, descente du bord vers les tempes, irrégularité des pointes, biseau
  readonly tipSp: number; readonly bangTail: number; readonly bangPeak: number; readonly backUp: number;   // écart entre pointes, longueur de queue, largeur max, retrait des mèches de l'arrière-plan (H)
  readonly asym: number;   // −1…1 : côté balayé (masse plus large et plus longue)
  readonly curtains: readonly [CurtainSpec, CurtainSpec]; readonly crownN: number; readonly wisps: number; readonly mat: MatSpec; readonly arcT: number; readonly arcAmp: number; readonly seed: number;
}
const D = BUNS_RANGES;
/** Plages (H sauf mention). MESURÉES : `tipSp`, `bangTail`, `bangPeak` (via `tipSp`), `bangH` (contrôle de famille), matière (hlU…). EMPRUNTÉES aux chignons / à la hime (même cadre de calotte) : `rD`, `jawT`, `fringeT`. DÉDUITES : le reste. */
export const SLEEK_RANGES = {
  lift: [0.115, 0.17], rD: D.rD, tSide: [0.24, 0.32], jawT: D.jawT, fringeT: D.fringeT, bangHalf: [0.28, 0.35], partOff: [-0.12, 0.12], edgeDrop: [0.05, 0.12], edgeJit: [0.008, 0.03], bevel: [-0.06, 0.06],
  tipSp: MS.tipSpacing, bangTail: MS.tail, bangPeak: [1.45, 1.95], backUp: [0.035, 0.085], asym: [-1, 1],
  curtainN: [2, 4], curtainLen: [0.06, 0.95], curtainW: [0.11, 0.17], curtainDrift: [-0.05, 0.09], curtainWave: [0.008, 0.03], crownN: [6, 9], wisps: [3, 7], arcT: [0.2, 0.4], arcAmp: [0.1, 0.22],
  // matière : étalonnée sur le rendu (docs/HAIR-SLEEK-FAMILY.md) ; `base` plus bas que les autres familles (la palette de l'hôte écrase les reflets : 40 → 86 de luminance pour 74 → 200)
  finLen: [0.24, 0.38], finKw: [0.20, 0.32], finStep: [3, 5],   // passe 37, DÉDUITES (voir `FinishSpec`)
  finGlide: [1.2, 2.2],   // passe 38, DÉDUITE (voir `SmoothSpec`)
  fallSplit: [0.34, 0.5], fallSpread: [0.05, 0.11], fallDrop: [-0.08, 0.18], fallW: [0.5, 0.72], fallTwo: [0.25, 0.6],   // passe 38, DÉDUITES (voir `FallSpec`)
  base: [54, 68], drift: [-10, 16], rootAO: [0.12, 0.3], tipShade: [-14, -6], cyl: [14, 22], fibres: [1, 4], fibreContrast: [8, 14], diff: [30, 44], streaks: [1, 3], shadow: [8, 14], hlGain: [122, 146], hlOff: [0.05, 0.3], hlCover: [0.72, 0.95], spread: [0.04, 0.09],
} as const;
type R = readonly [number, number] | readonly number[];
export function sampleSleek(seed: number): SleekSpec {
  const g = prng(seed * 6007 + 17); const u = (r: R): number => (r[0] as number) + g() * ((r[1] as number) - (r[0] as number)); const sgn = (): 1 | -1 => (g() < 0.5 ? -1 : 1); const R = SLEEK_RANGES;
  const asym = sgn() * (0.15 + 0.85 * g()); const cur = (side: 0 | 1): CurtainSpec => { const sw = 1 + 0.55 * (side === 0 ? -asym : asym); return { n: Math.max(2, Math.min(4, Math.round(u(R.curtainN) + (sw - 1) * 1.5))), len: u(R.curtainLen) * sw, w: Math.min(0.19, u(R.curtainW) * (0.9 + 0.2 * sw)), drift: u(R.curtainDrift) + 0.06 * Math.max(0, side === 0 ? -asym : asym), wave: u(R.curtainWave) }; };
  // passe 31 : flux aléatoire SÉPARÉ pour les paramètres ajoutés, afin que les graines des passes précédentes gardent exactement la même géométrie (rejeu fidèle)
  const g2 = prng(seed * 6007 + 991); const u2 = (r: R): number => (r[0] as number) + g2() * ((r[1] as number) - (r[0] as number)); const cel = { diff: u2(R.diff), streaks: Math.round(u2(R.streaks)), shadow: u2(R.shadow) };
  const g3 = prng(seed * 6007 + 1999);   // passe 38 : flux PROPRE aux descripteurs de modelé continu (aucun tirage des flux précédents n'est déplacé)
  const finish: FinishSpec = { len: u2(R.finLen), kw: u2(R.finKw), step: u2(R.finStep), smooth: { glide: R.finGlide[0] + g3() * (R.finGlide[1] - R.finGlide[0]) } };
  const u3 = (r: R): number => (r[0] as number) + g3() * ((r[1] as number) - (r[0] as number)); const fall: FallSpec = { split: u3(R.fallSplit), spread: u3(R.fallSpread), drop: u3(R.fallDrop), childW: u3(R.fallW), two: u3(R.fallTwo) };   // passe 37 : tirés APRÈS `cel` dans le flux séparé : la géométrie et la matière des graines existantes ne bougent pas
  const mat: MatSpec = { base: u(R.base), drift: u(R.drift), rootAO: u(R.rootAO), tipShade: u(R.tipShade), cyl: u(R.cyl), fibres: Math.round(u(R.fibres)), fibreContrast: u(R.fibreContrast), hlU: u(MS.hlU), hlW: u(MS.hlW), hlGain: u(R.hlGain), hlOff: u(R.hlOff), teeth: Math.round(u(MS.teeth)),
    amp: u(MS.combAmp), trough: 1 - u(MS.troughRatio), troughAfter: u(MS.troughAfter), recovery: u(MS.recovery), hlCover: u(R.hlCover), spread: u(R.spread), ...cel };
  return { domeTop: u(D.domeTop) - u(R.lift), rD: u(R.rD), tSide: u(R.tSide), jawT: u(R.jawT), fringeT: u(R.fringeT), bangHalf: u(R.bangHalf), partOff: u(R.partOff), edgeDrop: u(R.edgeDrop), edgeJit: u(R.edgeJit), bevel: u(R.bevel),
    tipSp: u(R.tipSp), bangTail: u(R.bangTail), bangPeak: u(R.bangPeak), backUp: u(R.backUp), asym, curtains: [cur(0), cur(1)], crownN: Math.round(u(R.crownN)), wisps: Math.round(u(R.wisps)), mat, arcT: u(R.arcT), arcAmp: u(R.arcAmp), seed, rootFit: true, finish, fall, p39: sampleRough(seed), crisp: true, contain: { margin: 0.004 }, glow: sampleGlow(seed), blade45: sampleBlade(seed), panel45: samplePanel45(seed) };   // passe 39 : tiré dans son flux (seed × 6007 + 2999), après tous les autres
}

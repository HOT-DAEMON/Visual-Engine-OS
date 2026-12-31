import { mulberry32 } from '../../../core/prng';
import { tipLift } from '../frame';
import { bipolar } from '../morph';
import type { FaceNoseInput } from '../../../schema';
import { FACTORS, NOSE_AXES, type AxisLaw, type Factor, type NoseAxis } from './axes';
import { NOSE_FAMILIES, NOSE_FAMILY_NAMES, type NoseFamily, type NoseFamilyLaw } from './families';
import { checkGraft, familyOfAxis, type NoseGraft } from './graft';
import { drawSides } from './side-draw';

/**
 * COMPOSITEUR DE NEZ (niveau 3 de `docs/TODO-RENFORCEMENT.md` : génération morphologique conditionnelle). Ordre : famille → facteurs globaux →
 * valeur centrale de chaque axe → écart individuel → asymétries → particularités locales → relations de cohérence.
 * Déterministe ; chaque étage a SON flux dérivé de la graine : ajouter un étage plus tard ne déplace pas les autres.
 */
export type NoseAmplitude = 'natural' | 'wide' | 'extreme';
export type NoseAsymmetry = 'none' | 'light' | 'strong';
export interface NoseComposeOptions {
  readonly family?: NoseFamily;
  readonly amplitude?: NoseAmplitude;
  readonly asymmetry?: NoseAsymmetry;
  /** Dos, pointe ou base pris à une AUTRE famille (`graft.ts`). */
  readonly graft?: NoseGraft;
  /** Écart des yeux du visage hôte (fraction de la largeur de tête) : la largeur réelle des ailes est alors bornée entre 0,62 et 1,8 fois cet écart. */
  readonly eyeGap?: number;
}
export interface ComposedNose {
  readonly family: NoseFamily;
  readonly factors: Readonly<Record<Factor, number>>;
  readonly asymmetry: NoseAsymmetry;
  readonly nose: FaceNoseInput;
}

/** Largeur réelle d'une aile à l'autre (fraction de la largeur de tête) : `width` × évasement × écartement. */
export const alarSpanOf = (width: number, flare: number, spread: number): number => width * (0.86 + 0.28 * flare) * bipolar(spread, 0.74, 1.3);

/** `family` = part de l'écart de la famille au centre ; `factor` / `noise` = dispersion ; `strongShare` = part des nez fortement asymétriques. */
export const NOSE_AMPLITUDES = {
  natural: { family: 0.7, factor: 0.75, noise: 0.8, strongShare: 0.04, lightShare: 0.38 },
  wide: { family: 1, factor: 1.15, noise: 1.1, strongShare: 0.1, lightShare: 0.4 },
  extreme: { family: 1.35, factor: 1.9, noise: 1.5, strongShare: 0.2, lightShare: 0.42 },
} as const;

const SALT = 0x4e05e5a1;
/** Bornes de la largeur réelle d'une aile à l'autre, en fraction de la largeur de tête (canon artistique, non mesuré sur sujets réels). */
export const ALAR_SPAN = { min: 0.105, max: 0.3 } as const;
// Flux INDÉPENDANTS : la graine et l'étage sont mélangés par hachage. Ne jamais décaler d'un multiple de 0x6d2b79f5 : c'est le pas interne de
// `mulberry32`, les flux ne seraient alors qu'une même suite décalée (défaut constaté et testé : `tests/nose-grammar.test.ts`).
const stream = (seed: number, step: number): (() => number) => {
  let h = (Math.imul((seed ^ SALT) >>> 0, 0x9e3779b1) ^ Math.imul(step, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return mulberry32((h ^ (h >>> 16)) >>> 0);
};
/** Écart quasi gaussien de variance 1 (somme de trois uniformes), borné à ±3. */
const gauss = (r: () => number): number => (r() + r() + r() - 1.5) * 2;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
/** Arrondi à 4 décimales ; `+ 0` ramène un `-0` (signe d'un côté × 0) à `+0`. */
const round = (v: number): number => Math.round(v * 10000) / 10000 + 0;

function pickFamily(r: () => number, amplitude: NoseAmplitude): NoseFamily {
  // En `extreme`, les familles rares remontent (poids aplatis par une racine carrée).
  const w = NOSE_FAMILY_NAMES.map((f) => (amplitude === 'extreme' ? Math.sqrt(NOSE_FAMILIES[f].weight) : NOSE_FAMILIES[f].weight));
  let x = r() * w.reduce((s, v) => s + v, 0);
  for (let i = 0; i < w.length; i++) { x -= w[i]!; if (x <= 0) return NOSE_FAMILY_NAMES[i]!; }
  return NOSE_FAMILY_NAMES[NOSE_FAMILY_NAMES.length - 1]!;
}

function nest(flat: Record<string, number>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [path, v] of Object.entries(flat)) {
    const keys = path.split('.');
    let c = out;
    for (const k of keys.slice(0, -1)) c = (c[k] ??= {}) as Record<string, unknown>;
    c[keys[keys.length - 1]!] = v;
  }
  return out;
}

export function composeNose(seed: number, options: NoseComposeOptions = {}): ComposedNose {
  const amplitude = options.amplitude ?? 'wide';
  const k = NOSE_AMPLITUDES[amplitude];
  const family = options.family ?? pickFamily(stream(seed, 1), amplitude);
  const graft = options.graft;
  if (graft) checkGraft(graft);
  // Le dos décide de la forme et de la déviation en C ou S : greffé, il les apporte avec lui.
  const dorsumFamily = graft?.dorsum ?? family, law: NoseFamilyLaw = NOSE_FAMILIES[dorsumFamily];
  const rf = stream(seed, 2);
  const factors = Object.fromEntries(FACTORS.map((f) => [f, round(clamp(gauss(rf) * 0.8 * k.factor, -2.4, 2.4))])) as Record<Factor, number>;
  const rn = stream(seed, 3);
  const v = {} as Record<NoseAxis, number>;
  for (const [name, a] of Object.entries(NOSE_AXES) as [NoseAxis, AxisLaw][]) {
    const own: NoseFamilyLaw = NOSE_FAMILIES[familyOfAxis(name, family, graft)];
    const centre = a.mean + k.family * ((own.set[name] ?? a.mean) - a.mean);
    const shared = FACTORS.reduce((s, f) => s + (a.load?.[f] ?? 0) * factors[f], 0);
    v[name] = centre + shared + gauss(rn) * a.sigma * k.noise;
  }
  // ── Asymétries : un côté dominant, partagé par l'aile, la narine et la pointe (une asymétrie réelle est cohérente, pas trois dés séparés).
  const ra = stream(seed, 4);
  const roll = ra();
  const asymmetry = options.asymmetry ?? (roll < k.strongShare ? 'strong' : roll < k.strongShare + k.lightShare ? 'light' : 'none');
  const side = ra() < 0.5 ? -1 : 1;
  const amount = asymmetry === 'strong' ? 0.6 + 0.4 * ra() : asymmetry === 'light' ? 0.16 + 0.22 * ra() : 0;
  v['morph.alae.asymmetry'] = side * amount;
  v['morph.tip.deviation'] = side * amount * (0.2 + 0.7 * ra());
  const nostrilAsym = side * amount * (0.3 + 0.7 * ra());
  if (asymmetry === 'strong') v['morph.bridge.deviation'] = -side * amount * 0.6 * ra();
  // ── Famille déviée : C ou S, côté tiré.
  let shape: 'straight' | 'concave' | 'convex' | 'asymmetric' = law.shape;
  let sDeviation = 0.5;
  if (dorsumFamily === 'devie') {
    const dir = ra() < 0.5 ? -1 : 1;
    if (ra() < 0.5) v['morph.bridge.deviation'] = dir * (0.6 + 0.4 * ra());
    else { shape = 'asymmetric'; sDeviation = round(dir * (0.65 + 0.35 * ra())); v['morph.bridge.deviation'] = 0; v['morph.bridge.irregular'] = 0.12; }
  }
  // ── Particularités locales, indépendantes de la famille (rares).
  const rp = stream(seed, 5);
  if (rp() < 0.08) v['morph.tip.cleft'] += 0.25 + 0.3 * rp();
  if (rp() < 0.12) v['morph.tip.supratip'] += 0.35 + 0.4 * rp();
  if (rp() < 0.08) v['morph.bridge.irregular'] += 0.2 + 0.3 * rp();
  if (rp() < 0.1) v['morph.columella.drop'] += (rp() < 0.5 ? -1 : 1) * (0.4 + 0.4 * rp());
  // ── Relations de cohérence : combinaisons contradictoires ramenées à une forme possible.
  // Une pointe relevée ne peut pas en même temps tomber.
  if (v['tip.rotation'] > 0.2 && v['morph.tip.droop'] > 0) v['morph.tip.droop'] *= Math.max(0, 1 - (v['tip.rotation'] - 0.2) * 2);
  // Une pointe relevée ne porte pas non plus un dos « en bec » au-dessus d'elle.
  if (v['tip.rotation'] > 0.2 && v['morph.bridge.cartilage'] > 0) v['morph.bridge.cartilage'] *= Math.max(0, 1 - (v['tip.rotation'] - 0.2) * 2);
  // Des narines très grandes demandent une base qui les porte.
  v['morph.nostril.size'] = Math.min(v['morph.nostril.size'], 0.45 + 0.8 * v['morph.alae.spread']);
  // Des ailes fines ne sont pas en même temps hautes et charnues.
  if (v['alae.thickness'] < 0.35) v['morph.alae.size'] = Math.min(v['morph.alae.size'], 0.2);
  // Un nez court n'a pas la place d'une pointe très relevée : la pointe doit rester SOUS la zone entre les yeux (mesuré sur 400 visages : dégagement 0,043 H au centre, 0,085 H au 99ᵉ centile).
  // Longueur ≥ 0,088 H + montée de la pointe (même loi `tipLift` que la géométrie) ; trouvé par `verifyFace` (`nose-tip-below-interocular`).
  v.length = Math.max(v.length, 0.088 + tipLift(clamp(v['tip.rotation'], -1, 1), clamp(v['morph.tip.droop'], -1, 1)));
  // La LARGEUR RÉELLE des ailes (largeur × évasement × écartement, tous trois multiplicatifs) reste dans une plage anatomiquement lisible :
  // trois axes poussés du même côté donnaient un nez filiforme, ou plus large que la bouche.
  const k3 = alarSpanOf(1, clamp(v['alae.flare'], 0, 1), clamp(v['morph.alae.spread'], -1, 1));
  const gap = options.eyeGap;
  const lo = Math.max(ALAR_SPAN.min, gap === undefined ? 0 : 0.62 * gap), hi = Math.min(ALAR_SPAN.max, gap === undefined ? 1 : 1.8 * gap);
  v.width = clamp(v.width, lo / k3, Math.max(lo, hi) / k3);
  for (const [name, a] of Object.entries(NOSE_AXES) as [NoseAxis, AxisLaw][]) v[name] = round(clamp(v[name], a.lo, a.hi));
  const nose = nest(v) as Record<string, any>;
  nose.dorsum = { ...nose.dorsum, shape, deviation: sDeviation };
  nose.nostrils = { ...nose.nostrils, asymmetry: round(clamp(nostrilAsym, -1, 1)), visibility: null, opening: null };
  nose.finish = 'sculpted';
  // Écarts indépendants par région et par côté (flux propre) : un nez « none » reste rigoureusement symétrique.
  const sides = asymmetry === 'none' ? undefined : drawSides(stream(seed, 6), asymmetry);
  if (sides) nose.sides = sides;
  return { family, factors, asymmetry, nose: nose as FaceNoseInput };
}

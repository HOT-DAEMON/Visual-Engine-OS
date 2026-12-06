import { mix } from '../core/color';
import { mulberry32 } from '../core/prng';
import { ageNeckScale } from '../body/age-neck';
import type { AnatomyOverride } from './random-face-anatomy';
import type { FaceParamsInput } from '../schema';
import { range } from './random-eye-helpers';
import { drawHairV2 } from './random-hair-v2';

/**
 * Itération 21 : SEXE ET ÂGE de l'hôte (`RandomFaceOptions.persona`). Jusqu'ici le générateur ne tirait que des visages « neutres » (barbes tirées au hasard, cou d'un adulte) : impossible de produire un hôte féminin ou âgé de façon
 * reproductible, donc de vérifier les raccords tête / cou / corps sur autre chose que `adultMale`. OPT-IN : sans `persona`, `generateRandomFace` est identique octet pour octet (le module ne tire JAMAIS dans le flux `rnd` du visage :
 * générateur DÉRIVÉ `seed ^ 0x70657273`). Priorité : tirage < persona < surcharges explicites de l'appelant (`hair`, `facialHair`, `neck`, `anatomy`).
 *
 * ⚠ CANON ARTISTIQUE, NON MESURÉ : aucune anthropométrie de référence dans le dépôt. Les plages ci-dessous (mâchoire plus étroite et plus arrondie, menton plus bas, cou plus fin, lèvres plus pleines ; avec l'âge : cheveux gris, mâchoire
 * qui s'affaisse (`chin.lateralBlend`), cou plus long et plus tendineux) sont des choix de direction, pas des valeurs déduites. Ce qui est VISIBLE sur les rendus est dans `docs/BODY-JUNCTIONS-21.md` ; le reste est listé comme non visible.
 */
export interface Persona { readonly sex: 'female' | 'male'; /** Âge en années. */ readonly age: number }

type Json = Record<string, unknown>;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
/** Part de vieillissement 0 (≤ 35 ans) → 1 (≥ 75 ans). */
export const agingOf = (age: number): number => clamp((age - 35) / 40, 0, 1);
const FEMALE_HAIR = ['long', 'long', 'bob', 'ponytail', 'bun', 'braids'] as const;
const GREY = '#d6d6d2';
const stream = (seed: number): (() => number) => mulberry32(((seed >>> 0) ^ 0x70657273) >>> 0);

/** Proportions de base (`drawFaceParams`) : mâchoire plus étroite, menton plus petit et lèvres plus pleines pour un visage féminin ; identique sinon. */
export function personaBase(base: FaceParamsInput, p?: Persona): FaceParamsInput {
  if (!p || p.sex !== 'female') return base;
  const m = base.mouth ?? {};
  return { ...base, jawWidth: clamp((base.jawWidth ?? 0.8) * 0.9, 0.58, 0.9), chinWidth: clamp((base.chinWidth ?? 0.25) * 0.85, 0.1, 0.4), mouth: { ...m, upperLip: clamp((m.upperLip ?? 0.4) + 0.15, 0, 1), lowerLip: clamp((m.lowerLip ?? 0.55) + 0.12, 0, 1) } };
}

/** Surcharge d'anatomie (mâchoire, menton, peau) du persona, à poser SOUS `options.anatomy`. */
export function personaAnatomy(seed: number, p?: Persona): AnatomyOverride | undefined {
  if (!p) return undefined;
  const r = stream(seed), u = (lo: number, hi: number): number => range(r, lo, hi), t = agingOf(p.age);
  const sym = r() < 0.6 ? 'round' as const : 'pointed' as const;
  const chin: Json = {}, jaw: Json = {}, skinMaterial: Json = {};
  if (p.sex === 'female') { Object.assign(jaw, { angle: u(0.65, 0.9), taper: u(0.55, 0.85) }); Object.assign(chin, { height: u(0.085, 0.11), projection: u(0.2, 0.5), symphysis: sym }); }
  if (t > 0) { chin.lateralBlend = clamp(0.55 - 0.45 * t, 0.05, 0.55); skinMaterial.pores = 0.3 + 0.4 * t; skinMaterial.softness = 0.8 - 0.35 * t; }
  return { chin, jaw, skinMaterial } as AnatomyOverride;
}

export interface PersonaExtras { neck: Json; hair: Json; facialHair: Json }
/** Cou, cheveux, pilosité du persona, calculés depuis les tirages `extras` (la couleur grise en dérive) ; `user` (surcharges explicites) garde le dernier mot : la fusion est faite par l'appelant. */
export function personaExtras(seed: number, p: Persona | undefined, drawn: { neck: Json; hair: Json; facialHair: Json }): PersonaExtras | undefined {
  if (!p) return undefined;
  const r = stream(seed ^ 0x1234abcd), u = (lo: number, hi: number): number => range(r, lo, hi), t = agingOf(p.age), neckIn = drawn.neck as { width: number; length: number; flare: number };
  const neck: Json = { length: neckIn.length * (p.age < 18 ? ageNeckScale(p.age) : 1 + 0.25 * t) };
  if (p.sex === 'female') Object.assign(neck, { width: clamp(neckIn.width * 0.82, 0.24, 0.8), flare: neckIn.flare * 0.8, muscles: 0.25 });
  if (t > 0.3) Object.assign(neck, { system: { modifiers: { age: 0.4 + 0.6 * t }, softTissue: { foldDepth: 0.3 + 0.5 * t, dewlap: t > 0.5 ? 0.5 * t : 0 }, musculature: { tendonVisibility: 0.3 + 0.5 * t } } });
  const hair: Json = {}, h = drawn.hair as { style: string; color: string; length: number; texture: never; look?: Json };
  // Coiffure féminine : les axes v2 (flux, franges, côtés, étages) dépendent de la coiffure : on les REDESSINE pour la nouvelle (flux dérivé), sinon une coupe rase garderait les axes d'une coupe rase.
  if (p.sex === 'female') { const s = FEMALE_HAIR[Math.floor(r() * FEMALE_HAIR.length)]!; Object.assign(hair, drawHairV2(stream(seed ^ 0x5eed0001), { style: s as never, color: h.color, texture: h.texture }), { style: s, length: Math.max(h.length, 0.55), sideburns: 0, recession: 0, thinning: 0, color: h.color }); }
  else if (t > 0.3) Object.assign(hair, { thinning: u(0.2, 0.55) * t, recession: 0.3 + 0.6 * t });
  if (t > 0.2) { hair.color = mix(h.color, GREY, clamp(t ** 0.8 * 1.1, 0, 1)); hair.look = { ...(((hair.look as Json | undefined) ?? h.look) ?? {}), tipColor: null, midColor: null }; }
  const facialHair: Json = p.sex === 'female' ? { mustache: 'none', beard: 'none', sideburns: 'none', patchiness: 0 } : {};
  return { neck, hair, facialHair };
}

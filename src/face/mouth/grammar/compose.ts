import type { FaceParamsInput } from '../../../schema';
import { ExpressionLayerSpec, type ExpressionLayerInput } from '../../../schema/face-mouth-grammar';
import { FAMILIES } from './families';
import { K } from './keys';
import { EXTENDED_MODES, LEGACY_PATHS, PATH_RANGES, baseValue, getPath, setPath } from './paths';
import type { CompileOptions, ExpressionLayer } from './types';

const round = (x: number): number => Math.round(x * 1e4) / 1e4;
const clamp = (x: number, [lo, hi]: readonly [number, number]): number => Math.min(hi, Math.max(lo, x));
/** Graine déterministe 32 bits d'une couche (le tremblement est reproductible : mêmes entrées, même fente). */
const hash = (a: number, b: number): number => { let h = (a ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (b + 0x7f4a7c15), 0x85ebca6b) >>> 0; return (h ^ (h >>> 13)) >>> 0; };

/**
 * Combinaison des contributions d'UN chemin. Un seul contributeur : sa valeur exacte. Plusieurs contributeurs de même signe : « OU bruité »
 * 1 − Π(1 − cᵢ) (deux sourires ne font pas deux fois la plage : ils saturent en douceur). Signes mêlés : somme (une pulsion contraire annule).
 */
export function combine(cs: readonly number[]): number {
  if (cs.length === 1) return cs[0] as number;
  if (cs.every((c) => c >= 0)) return 1 - cs.reduce((p, c) => p * (1 - Math.min(1, c)), 1);
  if (cs.every((c) => c <= 0)) return -(1 - cs.reduce((p, c) => p * (1 - Math.min(1, -c)), 1));
  return cs.reduce((s, c) => s + c, 0);
}

interface Collected { readonly adds: Map<string, number[]>; readonly tos: [string, number, number][]; readonly sets: Map<string, string | number> }

function collect(layers: readonly ExpressionLayer[]): Collected {
  const adds = new Map<string, number[]>(), tos: [string, number, number][] = [], sets = new Map<string, string | number>();
  const push = (p: string, v: number): void => { if (v !== 0) adds.set(p, [...(adds.get(p) ?? []), v]); };
  for (const l of layers) {
    const def = FAMILIES[l.family], v = def.variants[l.variant ?? def.default]?.(l.side);
    if (!v || l.intensity <= 0) continue;
    const k = l.intensity, g = 1 + 0.9 * l.exaggeration;
    for (const [p, d] of Object.entries(v.add ?? {})) push(p, d * k * g);
    for (const [p, t] of Object.entries(v.to ?? {})) tos.push([p, t, Math.min(1, k * g)]);
    for (const [p, s] of Object.entries(v.set ?? {})) sets.set(p, s);
    // Asymétrie générique : fait tirer UN côté (commissure + ouverture locale), quelle que soit la variante.
    if (l.asymmetry > 0) { push(K.asym, 0.5 * l.asymmetry * k * l.side); push(K.locAt, 0.5 * l.asymmetry * k * l.side); push(K.locAmt, 0.4 * l.asymmetry * k); }
    // Exagération : caricature globale du visage ; tremblement : ondulation déterministe de la fente.
    if (l.exaggeration > 0) push(K.caric, 0.4 * l.exaggeration * k);
    if (l.tremor > 0) {
      const t = l.tremor * k * (v.shake ?? 0.5);
      push(K.irreg, 0.5 * t); push(K.wave, 0.35 * t); push(K.furI, 0.3 * t);
      sets.set('mouth.aperture.seed', hash(l.seed, 1 + l.family.length));
    }
  }
  return { adds, tos, sets };
}

/**
 * COMPILE des couches d'expression en un PATCH de `FaceParams` (seuls les chemins touchés). Les valeurs sont RELATIVES à `base` (la morphologie) : la bouche d'un personnage aux
 * lèvres fines reste fine en souriant. `base` absent = morphologie par défaut. Aucune couche (ou intensité 0) ⇒ patch vide (identité exacte).
 */
export function compileMouthExpression(input: readonly ExpressionLayerInput[], base?: FaceParamsInput, opts: CompileOptions = {}): FaceParamsInput {
  const legacy = opts.engine === 'legacy';
  const layers = input.map((l) => ExpressionLayerSpec.parse(l) as ExpressionLayer);
  const { adds, tos, sets } = collect(layers);
  const keep = (p: string): boolean => !legacy || LEGACY_PATHS(p);
  const value = new Map<string, number>();
  for (const [p, cs] of adds) { const r = PATH_RANGES[p]; if (r && keep(p)) value.set(p, clamp(baseValue(base, p) + combine(cs), r)); }
  for (const [p, t, w] of tos) { const r = PATH_RANGES[p]; if (!r || !keep(p)) continue; const x = value.get(p) ?? baseValue(base, p); value.set(p, clamp(x + w * (clamp(t, r) - x), r)); }
  const patch: Record<string, unknown> = {};
  for (const [p, x] of value) setPath(patch, p, round(x));
  if (value.size || sets.size) {
    for (const [p, s] of sets) if (!legacy) setPath(patch, p, s);
    if (!legacy) for (const [p, m] of Object.entries(EXTENDED_MODES)) if (getPath(base, p) === undefined) setPath(patch, p, m);
  }
  return patch as FaceParamsInput;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
export function mergeDeep<T>(a: T, b: unknown): T {
  if (!isObj(a) || !isObj(b)) return (b === undefined ? a : b) as T;
  const out: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = mergeDeep(out[k], v);
  return out as T;
}
/** Applique les couches sur `base` : `base` complété du patch compilé. */
export const applyMouthExpression = (base: FaceParamsInput, input: readonly ExpressionLayerInput[], opts?: CompileOptions): FaceParamsInput =>
  mergeDeep(base, compileMouthExpression(input, base, opts));

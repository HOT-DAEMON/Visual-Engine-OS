import type { ExpressionLayerInput } from '../../../schema/face-mouth-grammar';

/**
 * TRANSITIONS ENTRE EXPRESSIONS (tranche T7 de MOUTH-ENGINE-REMAINING.md). On interpole les COUCHES (leurs intensités), jamais le patch compilé : la composition de plusieurs
 * couches est non linéaire (« OU bruité », saturations, ensembles), donc mélanger des patchs sortirait de l'espace des expressions valides ; mélanger des intensités reste dedans
 * et donne une transition continue par construction. Une couche absente d'un côté vaut intensité 0 de ce côté (elle apparaît ou s'efface). Pur et déterministe.
 */
export interface TimelineKey { readonly t: number; readonly layers: readonly ExpressionLayerInput[] }
export type Ease = 'linear' | 'smooth' | 'smoother';
export interface SampleOptions {
  readonly ease?: Ease;
  /** Anticipation (coarticulation) ∈ [0, 1] : le geste d'arrivée commence plus tôt, comme la bouche se prépare au son suivant (0 = aucune). */
  readonly lead?: number;
}
const k = (l: ExpressionLayerInput): string => `${l.family}|${l.variant ?? ''}|${l.side ?? 1}`;
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
export const easeFn = (e: Ease, u: number): number => (e === 'linear' ? u : e === 'smooth' ? u * u * (3 - 2 * u) : u * u * u * (u * (6 * u - 15) + 10));

/** Mélange de deux listes de couches à l'instant `u` ∈ [0,1] (u = 0 → a, u = 1 → b, exactement). */
export function blendLayers(a: readonly ExpressionLayerInput[], b: readonly ExpressionLayerInput[], u: number): ExpressionLayerInput[] {
  const w = clamp01(u);
  if (w === 0) return a.map((l) => ({ ...l }));
  if (w === 1) return b.map((l) => ({ ...l }));
  const A = new Map(a.map((l) => [k(l), l])), B = new Map(b.map((l) => [k(l), l])), out: ExpressionLayerInput[] = [];
  for (const key of new Set([...A.keys(), ...B.keys()])) {
    const x = A.get(key), y = B.get(key), ref = (y ?? x) as ExpressionLayerInput;
    const f = (n: 'intensity' | 'asymmetry' | 'exaggeration' | 'tremor', d: number): number => lerp(x?.[n] ?? (n === 'intensity' ? 0 : (y?.[n] ?? d)), y?.[n] ?? (n === 'intensity' ? 0 : (x?.[n] ?? d)), w);
    const intensity = Math.round(f('intensity', 1) * 1e4) / 1e4;
    if (intensity <= 1e-3) continue;
    out.push({ ...ref, intensity, asymmetry: f('asymmetry', 0), exaggeration: f('exaggeration', 0), tremor: f('tremor', 0), seed: (w < 0.5 ? x ?? y : y ?? x)?.seed ?? 1 });
  }
  return out;
}

/** Couches à l'instant `time` d'une suite de clés (triées par `t`). Hors bornes : première / dernière clé. */
export function sampleTimeline(keys: readonly TimelineKey[], time: number, opt: SampleOptions = {}): ExpressionLayerInput[] {
  if (!keys.length) return [];
  const ks = [...keys].sort((p, q) => p.t - q.t), first = ks[0] as TimelineKey, last = ks[ks.length - 1] as TimelineKey;
  if (time <= first.t) return first.layers.map((l) => ({ ...l }));
  if (time >= last.t) return last.layers.map((l) => ({ ...l }));
  const i = ks.findIndex((q) => q.t > time), p = ks[i - 1] as TimelineKey, q = ks[i] as TimelineKey;
  const raw = (time - p.t) / (q.t - p.t), lead = clamp01(opt.lead ?? 0);
  return blendLayers(p.layers, q.layers, easeFn(opt.ease ?? 'smooth', clamp01(raw * (1 + lead))));
}

/** Suite d'images (une liste de couches par image) à `fps` sur [t0, t1] inclus. */
export function sampleFrames(keys: readonly TimelineKey[], fps: number, t0: number, t1: number, opt: SampleOptions = {}): ExpressionLayerInput[][] {
  const n = Math.max(1, Math.round((t1 - t0) * fps));
  return Array.from({ length: n + 1 }, (_, i) => sampleTimeline(keys, t0 + ((t1 - t0) * i) / n, opt));
}

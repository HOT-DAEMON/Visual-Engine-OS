import { generateRandomFace, type RandomFaceOptions } from '../../src';
import { FaceParams } from '../../src/schema';

/**
 * COUVERTURE DES PLAGES (campagnes NOSE-RND-02/03 de `docs/TODO-RENFORCEMENT.md`, étendues à tout le visage).
 * Les bornes ne sont recopiées nulle part : elles sont LUES dans le schéma Zod. La couverture d'un axe = intervalle central P1–P99
 * observé sur N graines, divisé par l'amplitude permise par le schéma.
 */
export interface Axis { readonly path: string; readonly lo: number; readonly hi: number }
export interface Coverage extends Axis { readonly p1: number; readonly p99: number; readonly share: number }

type Z = { _def: Record<string, any>; shape?: Record<string, Z> };

/** Parcourt un schéma Zod et rend tous les axes NUMÉRIQUES bornés des deux côtés. */
export function numericAxes(schema: unknown = FaceParams, prefix = ''): Axis[] {
  let s = schema as Z;
  for (;;) {
    const t = s._def.typeName as string;
    if (t === 'ZodDefault' || t === 'ZodNullable' || t === 'ZodOptional') s = s._def.innerType as Z;
    else if (t === 'ZodEffects') s = s._def.schema as Z;
    else break;
  }
  const t = s._def.typeName as string;
  if (t === 'ZodObject') return Object.entries(s.shape!).flatMap(([k, v]) => numericAxes(v, prefix ? `${prefix}.${k}` : k));
  if (t !== 'ZodNumber') return [];
  const checks = (s._def.checks ?? []) as { kind: string; value: number }[];
  const lo = checks.find((c) => c.kind === 'min')?.value;
  const hi = checks.find((c) => c.kind === 'max')?.value;
  return lo === undefined || hi === undefined || hi <= lo ? [] : [{ path: prefix, lo, hi }];
}

export const readPath = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((c, k) => (c == null ? c : (c as Record<string, unknown>)[k]), o);

export const quantile = (sorted: readonly number[], q: number): number => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))] as number;

/** Paramètres de visage de N graines consécutives (les mêmes pour toutes les comparaisons avant / après). */
export function sampleFaces(n: number, options: RandomFaceOptions = {}, first = 1): FaceParams[] {
  return Array.from({ length: n }, (_, i) => generateRandomFace(first + i, options).params);
}

export function coverageOf(faces: readonly FaceParams[], axes: readonly Axis[]): Coverage[] {
  return axes.map((a) => {
    const v = faces.map((f) => readPath(f, a.path)).filter((x): x is number => typeof x === 'number').sort((x, y) => x - y);
    if (!v.length) return { ...a, p1: NaN, p99: NaN, share: 0 };
    const p1 = quantile(v, 0.01), p99 = quantile(v, 0.99);
    return { ...a, p1, p99, share: (p99 - p1) / (a.hi - a.lo) };
  });
}

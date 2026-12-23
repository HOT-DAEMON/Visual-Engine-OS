import { z } from 'zod';
import { FaceNose } from '../../src/schema/face-nose';

/**
 * REGISTRE ATOMIQUE des paramètres du nez (spec §6.1), extrait AUTOMATIQUEMENT du schéma Zod : aucune liste tenue à la main,
 * un champ ajouté au schéma apparaît ici (et le test `nose-registry` exige alors sa preuve).
 */
export interface Leaf {
  readonly path: string;
  readonly kind: 'number' | 'enum';
  readonly min?: number; readonly max?: number;
  readonly values?: readonly string[];
  readonly nullable: boolean;
  readonly neutral: unknown;
}

function walk(s: z.ZodTypeAny, path: string, neutral: unknown, nullable: boolean, out: Leaf[]): void {
  const d = s._def as { typeName: string; innerType?: z.ZodTypeAny; defaultValue?: () => unknown; checks?: { kind: string; value: number }[]; values?: string[]; schema?: z.ZodTypeAny };
  switch (d.typeName) {
    case 'ZodDefault': return walk(d.innerType!, path, neutral === undefined ? d.defaultValue!() : neutral, nullable, out);
    case 'ZodOptional': return walk(d.innerType!, path, neutral, nullable, out);
    case 'ZodNullable': return walk(d.innerType!, path, neutral, true, out);
    case 'ZodEffects': return walk(d.schema!, path, neutral, nullable, out);
    case 'ZodObject': {
      for (const [k, v] of Object.entries((s as z.AnyZodObject).shape as Record<string, z.ZodTypeAny>)) walk(v, path ? `${path}.${k}` : k, undefined, false, out);
      return;
    }
    case 'ZodNumber': {
      const at = (k: string): number | undefined => d.checks?.find((c) => c.kind === k)?.value;
      out.push({ path, kind: 'number', min: at('min'), max: at('max'), nullable, neutral });
      return;
    }
    case 'ZodEnum': out.push({ path, kind: 'enum', values: d.values, nullable, neutral }); return;
    default: throw new Error(`registre : type de schéma non géré « ${d.typeName} » sur ${path}`);
  }
}

export function noseRegistry(): Leaf[] {
  const out: Leaf[] = [];
  walk(FaceNose, '', undefined, false, out);
  return out;
}

/** Couples (bas, haut) à comparer : les BORNES du schéma (domaine autorisé), ou chaque valeur d'énumération contre la valeur neutre. */
export function probes(l: Leaf): readonly (readonly [unknown, unknown])[] {
  if (l.kind === 'number') return [[l.min!, l.max!]];
  return l.values!.filter((v) => v !== l.neutral).map((v) => [l.neutral, v] as const);
}

/** Conditions sans lesquelles un paramètre n'a rien à régler (une arête droite n'a pas de courbure). Déclarées, jamais implicites. */
export const PRECONDITIONS: Readonly<Record<string, Record<string, unknown>>> = {
  'dorsum.curvature': { 'dorsum.shape': 'convex' },
  'dorsum.deviation': { 'dorsum.shape': 'asymmetric' },
  'morph.bridge.humpAt': { 'morph.bridge.hump': 0.8 },
};

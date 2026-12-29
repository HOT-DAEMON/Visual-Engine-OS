import { applyMouthExpression } from './grammar/compose';
import { sampleTimeline, type TimelineKey } from './grammar/timeline';
import type { ExpressionLayerInput } from '../../schema/face-mouth-grammar';
import type { FaceParamsInput } from '../../schema';
import type { Phone } from './shared/anatomy';

/**
 * PAROLE EN 2D : mêmes phonèmes horodatés que la 3D (`shared/g2p-fr.ts`), rendus par les visèmes de la GRAMMAIRE 2D (source unique des formes) et la
 * chronologie existante (`grammar/timeline.ts`). Ce que les visèmes dessinés ne disent pas (dos de la langue, voile) est ajouté en continu.
 */
interface Pose2D { readonly layers: readonly [variant: string, intensity: number][]; readonly back?: number; readonly velum?: number }
/* La pointe contre les alvéoles est déjà dessinée par les visèmes « L » et « TH » (`tongue.position`). */
const L: Pose2D = { layers: [['L', 1]] };
const K: Pose2D = { layers: [['AH', 0.4]], back: 1 }, R: Pose2D = { layers: [['AH', 0.35]], back: 0.75 };
export const VISEME_2D: Readonly<Record<string, Pose2D>> = {
  sil: { layers: [['rest', 1]] }, m: { layers: [['MBP', 1]], velum: 0 }, b: { layers: [['MBP', 1]] }, p: { layers: [['MBP', 1]] },
  a: { layers: [['AH', 1]] }, an: { layers: [['AH', 0.85], ['OH', 0.2]], velum: 0.05 }, e: { layers: [['EE', 0.85]] }, E: { layers: [['EE', 0.55], ['AH', 0.4]] }, i: { layers: [['EE', 1]] },
  o: { layers: [['OH', 1]], back: 0.35 }, on: { layers: [['OH', 0.7], ['OO', 0.35]], velum: 0.05, back: 0.5 }, u: { layers: [['OO', 0.9]], back: 0.5 }, ou: { layers: [['OO', 1]], back: 0.6 },
  ue: { layers: [['OO', 0.9], ['EE', 0.15]] }, eu: { layers: [['OO', 0.55], ['OH', 0.35]] }, '@': { layers: [['OH', 0.4]] }, in: { layers: [['EE', 0.45], ['AH', 0.45]], velum: 0.05 },
  f: { layers: [['FV', 1]] }, v: { layers: [['FV', 1]] }, th: { layers: [['TH', 1]] }, t: L, d: L, l: L, n: { ...L, velum: 0 },
  s: { layers: [['SZ', 1]] }, z: { layers: [['SZ', 1]] }, ch: { layers: [['SH', 1]] }, j: { layers: [['SH', 1]] }, k: K, g: K, R, r: R,
  gn: { layers: [['EE', 0.5]], back: 0.45, velum: 0 }, w: { layers: [['OO', 0.8]] }, y: { layers: [['EE', 0.8]] }, ui: { layers: [['OO', 0.7], ['EE', 0.25]] },
};
const layersOf = (pose: Pose2D): ExpressionLayerInput[] => pose.layers.map(([variant, intensity]) => ({ family: 'speech', variant, intensity }) as ExpressionLayerInput);

/** La bouche 2D à l'instant `time` d'une suite de phonèmes, posée sur `base`. `lead` : anticipation (coarticulation). */
export function speak2D(base: FaceParamsInput, phones: readonly Phone[], time: number, lead = 0.25): FaceParamsInput {
  const poses = phones.map((ph) => ({ t: ph.start + ph.dur / 2, pose: VISEME_2D[ph.p] ?? VISEME_2D['sil']! }));
  const first = phones[0], last = phones[phones.length - 1];
  const keys: TimelineKey[] = [
    { t: (first?.start ?? 0) - 0.08, layers: layersOf(VISEME_2D['sil']!) },
    ...poses.map(({ t, pose }) => ({ t, layers: layersOf(pose) })),
    { t: (last ? last.start + last.dur : 0) + 0.12, layers: layersOf(VISEME_2D['sil']!) },
  ];
  const out = applyMouthExpression(base, sampleTimeline(keys, time, { lead })) as Record<string, unknown>;
  // Canaux continus (langue, voile) : interpolation linéaire entre les deux centres de phonèmes qui encadrent l'instant.
  const i = poses.findIndex((q) => q.t > time), a = poses[i < 0 ? poses.length - 1 : Math.max(0, i - 1)], b = poses[i < 0 ? poses.length - 1 : i];
  const k = a && b && b.t > a.t ? Math.min(1, Math.max(0, (time - a.t) / (b.t - a.t))) : 0;
  const mixed = (key: 'back' | 'velum', rest: number): number => (a?.pose[key] ?? rest) * (1 - k) + (b?.pose[key] ?? rest) * k;
  const mouth = (out['mouth'] ?? {}) as Record<string, unknown>, oral = (mouth['oral'] ?? {}) as Record<string, unknown>;
  return {
    ...out,
    mouth: { ...mouth, oral: { ...oral, tongue: { ...((oral['tongue'] as object) ?? {}), back: mixed('back', 0) }, isthmus: { ...((oral['isthmus'] as object) ?? {}), velum: mixed('velum', 0.55) } } },
  } as FaceParamsInput;
}

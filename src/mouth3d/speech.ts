import { clamp } from './math';
import type { Mouth3DInput } from './schema';

/**
 * PAROLE. Entrée : phonèmes horodatés (sortie d'un aligneur forcé, p. ex. MFA) et, si disponible, une enveloppe d'énergie audio. Coarticulation par DOMINANCE
 * (Cohen & Massaro) : chaque phonème tire chaque articulateur avec une force propre, qui décroît hors de sa durée — les contacts (M B P, F V) dominent.
 */
export const CHANNELS = ['open', 'pucker', 'stretch', 'seal', 'press', 'tuck', 'lift', 'advance', 'raise', 'out'] as const;
type Channel = (typeof CHANNELS)[number];
type Target = Partial<Record<Channel, readonly [value: number, dominance: number]>>;
const vowel = (open: number, pucker: number, stretch: number, lift = 0.2, advance = 0.35): Target => ({ open: [open, 1], pucker: [pucker, 1], stretch: [stretch, 0.8], lift: [lift, 0.5], advance: [advance, 0.5], seal: [0, 1], press: [0, 1], tuck: [0, 0.6], raise: [0.05, 0.3], out: [0, 0.5] });
const cons = (o: Target): Target => ({ open: [0.08, 0.35], seal: [0, 0.6], press: [0, 0.4], tuck: [0, 0.4], out: [0, 0.4], ...o });
const closed: Target = { open: [0.03, 2], seal: [1, 14], press: [0.35, 8], tuck: [0, 2] };
const labiodental: Target = { open: [0.07, 2], tuck: [1, 12], seal: [0, 4], raise: [0.35, 3], pucker: [0, 1] };
export const PHONEMES: Readonly<Record<string, Target>> = {
  sil: { open: [0, 0.6], seal: [0.4, 0.5], pucker: [0, 0.4], stretch: [0, 0.4], press: [0, 0.3], tuck: [0, 0.3], lift: [0.25, 0.2], advance: [0.3, 0.2], raise: [0, 0.3], out: [0, 0.4] },
  a: vowel(0.48, 0, 0.1, 0.05), e: vowel(0.26, 0, 0.35, 0.35, 0.5), i: vowel(0.14, 0, 0.6, 0.55, 0.55), o: vowel(0.33, 0.55, 0, 0.15, 0.15), u: vowel(0.12, 0.7, 0, 0.55, 0.45), ou: vowel(0.14, 0.9, 0, 0.45, 0.05), '@': vowel(0.22, 0.12, 0.05),
  m: closed, b: closed, p: closed, f: labiodental, v: labiodental,
  t: cons({ lift: [0.95, 4], advance: [0.75, 3] }), d: cons({ lift: [0.95, 4], advance: [0.75, 3] }), n: cons({ lift: [0.9, 3], advance: [0.7, 2] }), l: cons({ open: [0.2, 1], lift: [1, 6], advance: [0.65, 3] }),
  s: cons({ open: [0.05, 2], stretch: [0.4, 2], lift: [0.55, 2], advance: [0.7, 2] }), z: cons({ open: [0.05, 2], stretch: [0.4, 2], lift: [0.55, 2], advance: [0.7, 2] }),
  ch: cons({ open: [0.09, 2], pucker: [0.55, 3], lift: [0.6, 2] }), j: cons({ open: [0.09, 2], pucker: [0.55, 3], lift: [0.6, 2] }),
  k: cons({ open: [0.2, 1], lift: [0.6, 1], advance: [0, 4] }), g: cons({ open: [0.2, 1], lift: [0.6, 1], advance: [0, 4] }), r: cons({ open: [0.16, 0.8], pucker: [0.2, 1], advance: [0.15, 2] }),
  w: cons({ open: [0.08, 2], pucker: [0.95, 4] }), y: cons({ stretch: [0.55, 2], lift: [0.8, 2] }),
  th: cons({ open: [0.12, 3], lift: [0.45, 4], advance: [1, 6], out: [0.16, 6], raise: [0.2, 2] }),
};

export interface Phone { p: string; start: number; dur: number }
export type Pose = Record<Channel, number>;

export function poseAt(phones: readonly Phone[], t: number): Pose {
  const out = {} as Pose;
  for (const c of CHANNELS) {
    let sum = 0, w = 0;
    for (const ph of [{ p: 'sil', start: -1, dur: 1 }, ...phones]) {
      const tg = PHONEMES[ph.p]?.[c];
      if (!tg) continue;
      const centre = ph.start + ph.dur / 2, away = Math.max(0, Math.abs(t - centre) - ph.dur * 0.25);
      const d = tg[1] * Math.exp(-away / 0.035);
      sum += d * tg[0]; w += d;
    }
    out[c] = w > 1e-9 ? sum / w : 0;
  }
  return out;
}
/** Articulateurs → contrat de la bouche, par-dessus une anatomie et éventuellement une expression. */
export function toMouth(base: Mouth3DInput, P: Pose, energy = 1): Mouth3DInput {
  const m = base.muscles ?? {}, mix = (a: number, b: number): number => clamp(1 - (1 - a) * (1 - b), 0, 1);
  return {
    ...base,
    jaw: { ...base.jaw, open: clamp(P.open * (0.65 + 0.35 * energy), 0, 1) },
    muscles: { ...m, pucker: mix(m.pucker ?? 0, P.pucker), stretch: mix(m.stretch ?? 0, P.stretch), seal: clamp(P.seal, 0, 1), press: mix(m.press ?? 0, P.press), lowerTuck: clamp(P.tuck, 0, 1), upperRaise: mix(m.upperRaise ?? 0, P.raise) },
    tongue: { ...base.tongue, lift: clamp(P.lift, 0, 1), advance: clamp(P.advance, 0, 1), out: clamp(P.out, 0, 1) },
  };
}
/** Suite d'images à `fps`, synchronisées sur les temps des phonèmes ; `envelope(t)` ∈ [0, 1] = énergie audio (optionnelle). */
export function animate(base: Mouth3DInput, phones: readonly Phone[], fps = 24, envelope?: (t: number) => number): { t: number; pose: Pose; mouth: Mouth3DInput }[] {
  const end = Math.max(0, ...phones.map((p) => p.start + p.dur)), n = Math.round(end * fps);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / fps, pose = poseAt(phones, t); return { t, pose, mouth: toMouth(base, pose, envelope ? clamp(envelope(t), 0, 1) : 1) }; });
}

/** Interpolation entre deux descriptions (transitions d'expressions) : nombres interpolés, choix discrets basculés à mi-course. */
export function blend<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * t) as T;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => { const x = (a as Record<string, unknown>)[k], y = (b as Record<string, unknown>)[k]; return [k, blend(x ?? y, y ?? x, t)]; })) as T;
  return t < 0.5 ? a : b;
}

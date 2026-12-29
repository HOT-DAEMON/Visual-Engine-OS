import type { Phone } from '../face/mouth/shared/anatomy';
import { clamp } from './math';
import type { Mouth3DInput } from './schema';

/**
 * PAROLE. Entrée : phonèmes horodatés (sortie d'un aligneur forcé, p. ex. MFA) et, si disponible, une enveloppe d'énergie audio. Coarticulation par DOMINANCE
 * (Cohen & Massaro) : chaque phonème tire chaque articulateur avec une force propre, qui décroît hors de sa durée — les contacts (M B P, F V) dominent.
 */
export const CHANNELS = ['open', 'pucker', 'stretch', 'seal', 'press', 'tuck', 'lift', 'advance', 'raise', 'out', 'tip', 'back', 'velum'] as const;
type Channel = (typeof CHANNELS)[number];
type Target = Partial<Record<Channel, readonly [value: number, dominance: number]>>;
/** Voyelle orale : voile relevé ; `back` = dos levé vers le voile (voyelles postérieures). */
const vowel = (open: number, pucker: number, stretch: number, lift = 0.2, advance = 0.35, back = 0): Target => ({ open: [open, 1], pucker: [pucker, 1], stretch: [stretch, 0.8], lift: [lift, 0.5], advance: [advance, 0.5], seal: [0, 1], press: [0, 1], tuck: [0, 0.6], raise: [0.05, 0.3], out: [0, 0.5], tip: [-0.15, 0.4], back: [back, 0.8], velum: [1, 1] });
/** Voyelle nasale : même bouche, voile ABAISSÉ. */
const nasal = (v: Target): Target => ({ ...v, velum: [0.05, 3] });
const cons = (o: Target): Target => ({ open: [0.08, 0.35], seal: [0, 0.6], press: [0, 0.4], tuck: [0, 0.4], out: [0, 0.4], tip: [0, 0.3], back: [0, 0.3], velum: [1, 1], ...o });
const closed: Target = { open: [0.03, 2], seal: [1, 14], press: [0.35, 8], tuck: [0, 2], velum: [1, 1] };
const labiodental: Target = { open: [0.07, 2], tuck: [1, 12], seal: [0, 4], raise: [0.35, 3], pucker: [0, 1], velum: [1, 1] };
/** Occlusives et liquides apicales : la POINTE monte aux alvéoles. Vélaires : le DOS monte au voile, pointe basse. */
const apical: Target = cons({ tip: [1, 6], lift: [0.55, 2], advance: [0.75, 3] });
const velar: Target = cons({ open: [0.2, 1], back: [1, 7], tip: [-0.6, 3], advance: [0.1, 3], lift: [0.2, 1] });
const sib: Target = cons({ open: [0.05, 2], stretch: [0.4, 2], tip: [0.35, 3], lift: [0.55, 2], advance: [0.7, 2] });
const hush: Target = cons({ open: [0.09, 2], pucker: [0.55, 3], tip: [0.45, 3], lift: [0.6, 2] });
export const PHONEMES: Readonly<Record<string, Target>> = {
  sil: { open: [0, 0.6], seal: [0.4, 0.5], pucker: [0, 0.4], stretch: [0, 0.4], press: [0, 0.3], tuck: [0, 0.3], lift: [0.25, 0.2], advance: [0.3, 0.2], raise: [0, 0.3], out: [0, 0.4], tip: [0, 0.2], back: [0, 0.2], velum: [0.55, 0.3] },
  a: vowel(0.48, 0, 0.1, 0.05), e: vowel(0.24, 0, 0.4, 0.4, 0.5), E: vowel(0.33, 0, 0.28, 0.28, 0.45), i: vowel(0.14, 0, 0.6, 0.55, 0.55), o: vowel(0.3, 0.65, 0, 0.15, 0.15, 0.45), u: vowel(0.12, 0.7, 0, 0.55, 0.45, 0.6), ou: vowel(0.13, 0.95, 0, 0.3, 0.05, 0.75),
  /* /y/ (« tu ») : lèvres de « ou », langue de « i ». /ø/ (« deux ») : arrondi, mi-fermé. */
  ue: vowel(0.11, 0.9, 0, 0.55, 0.6), eu: vowel(0.21, 0.6, 0, 0.35, 0.45), '@': vowel(0.22, 0.2, 0.05),
  an: nasal(vowel(0.44, 0.15, 0, 0.05, 0.15, 0.35)), on: nasal(vowel(0.22, 0.75, 0, 0.15, 0.1, 0.6)), in: nasal(vowel(0.34, 0, 0.25, 0.25, 0.45)),
  m: { ...closed, velum: [0, 8] }, b: closed, p: closed, f: labiodental, v: labiodental,
  t: apical, d: apical, n: { ...apical, velum: [0, 8] }, l: cons({ open: [0.2, 1], tip: [1, 7], lift: [0.6, 2], advance: [0.65, 3] }),
  s: sib, z: sib, ch: hush, j: hush, k: velar, g: velar,
  /* `r` : approximante groupée (anglais) ; `R` : fricative UVULAIRE française, dos en arrière, pointe basse. */
  r: cons({ open: [0.16, 0.8], pucker: [0.2, 1], advance: [0.15, 2], back: [0.4, 2] }), R: cons({ open: [0.18, 0.8], back: [0.75, 5], tip: [-0.5, 3], advance: [0.05, 3] }),
  gn: cons({ lift: [0.95, 4], back: [0.45, 3], velum: [0, 8] }),
  w: cons({ open: [0.08, 2], pucker: [0.95, 4], back: [0.6, 3] }), y: cons({ stretch: [0.55, 2], lift: [0.8, 2] }), ui: cons({ open: [0.08, 2], pucker: [0.85, 4], lift: [0.8, 2] }),
  th: cons({ open: [0.12, 3], lift: [0.45, 4], advance: [1, 6], out: [0.16, 6], raise: [0.2, 2] }),
};

export type { Phone };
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
    tongue: { ...base.tongue, lift: clamp(P.lift, 0, 1), advance: clamp(P.advance, 0, 1), out: clamp(P.out, 0, 1), tip: clamp(P.tip, -1, 1), back: clamp(P.back, 0, 1) },
    palate: { ...base.palate, velum: clamp(P.velum, 0, 1) },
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

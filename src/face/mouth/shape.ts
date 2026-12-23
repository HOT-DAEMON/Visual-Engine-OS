import type { MouthShape } from '../../schema/face-mouth-form';

/** Profil résolu d'une silhouette : nombres seuls, sans dépendance au repère. `u` ∈ [−1, 1] le long de la bouche. */
export interface ShapeProfile { readonly upperFull: number; readonly lowerFull: number; readonly bow: number; readonly sharp: number; readonly keel: number; readonly round: number }

export const SHAPE_PRESETS: Readonly<Record<Exclude<MouthShape['preset'], 'off'>, ShapeProfile>> = {
  plumpRound: { upperFull: 0.8, lowerFull: 0.85, bow: 0.25, sharp: 0.1, keel: 0.25, round: 0.9 },
  sharpBow: { upperFull: 0.85, lowerFull: 0.45, bow: 0.95, sharp: 0.95, keel: 0.7, round: 0.45 },
  softRound: { upperFull: 0.65, lowerFull: 0.65, bow: 0.55, sharp: 0.45, keel: 0.55, round: 0.65 },
  fullLower: { upperFull: 0.55, lowerFull: 0.8, bow: 0.4, sharp: 0.6, keel: 0.25, round: 0.75 },
  rosebud: { upperFull: 0.75, lowerFull: 0.7, bow: 0.7, sharp: 0.3, keel: 0.4, round: 0.55 },
  thinUpper: { upperFull: 0.3, lowerFull: 0.9, bow: 0.45, sharp: 0.3, keel: 0.45, round: 0.85 },
  flatBow: { upperFull: 0.6, lowerFull: 0.75, bow: 0.05, sharp: 0.2, keel: 0.6, round: 0.7 },
};

export interface ResolvedShape extends ShapeProfile { readonly amount: number; readonly pucker: number }

/** `null` = rien à faire : la géométrie historique passe telle quelle. */
export function resolveShape(s: MouthShape): ResolvedShape | null {
  const base = s.preset === 'off' ? null : SHAPE_PRESETS[s.preset];
  const amount = base ? s.amount : 0;
  if (amount === 0 && s.pucker === 0) return null;
  const b = base ?? SHAPE_PRESETS.softRound;
  return { upperFull: s.upperFull ?? b.upperFull, lowerFull: s.lowerFull ?? b.lowerFull, bow: s.bow ?? b.bow, sharp: s.sharp ?? b.sharp, keel: s.keel ?? b.keel, round: s.round ?? b.round, amount, pucker: s.pucker };
}

const g = (x: number, m: number, s: number): number => Math.exp(-(((x - m) / s) ** 2));
/** Super-ellipse : 1 au centre, 0 aux commissures, sans pointe au milieu (dérivée nulle en u = 0). */
const dome = (u: number, a: number, b: number): number => Math.max(0, 1 - Math.abs(u) ** a) ** b;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const full = (f: number): number => 0.4 + 1.2 * f;

/** Épaisseur supérieure relative (× `ul`) ; `ub` = position des pics ; `hist` = valeur historique au même point. */
export function upperThickness(s: ResolvedShape, u: number, ub: number, hist: number): number {
  const d = Math.abs(Math.abs(u) - ub) / 0.2;
  const peak = Math.exp(-(d ** (2 - 1.1 * s.sharp)));
  const target = dome(u, 2, 1.05) * (1 + 0.42 * s.bow * peak - 0.34 * s.bow * g(u, 0, 0.13 + 0.08 * (1 - s.sharp)));
  return mix(hist, target * full(s.upperFull), s.amount);
}
/** Épaisseur inférieure relative (× `ll`). */
export function lowerThickness(s: ResolvedShape, u: number, hist: number): number {
  // La moue arrondit aussi le bord bas (jamais de « V » sous un « O »).
  const base = mix(hist, dome(u, 2.6, 0.62), Math.min(1, 1.6 * s.pucker));
  return mix(base, dome(u, 2 + 0.7 * s.round, 1.1 - 0.45 * s.round) * full(s.lowerFull), s.amount);
}
/** Décalage vertical de la ligne de fermeture (× `ul`, + = vers le bas), nul aux commissures. */
export function keelOffset(s: ResolvedShape, u: number): number {
  return s.amount * s.keel * (0.34 * g(u, 0, 0.17) - 0.2 * g(Math.abs(u), 0.42, 0.2)) * (1 - u * u);
}

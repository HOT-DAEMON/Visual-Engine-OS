import { darken, lighten, luminance, mix } from '../core/color';
import { mulberry32 } from '../core/prng';
import { pupilOccludedByStar } from '../geometry/eye';
import { irisTint } from './eye-pupil-variation';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const r2 = (n: number): number => Math.round(n * 100) / 100;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const pick = <T>(xs: readonly T[], t: number): T => xs[Math.min(xs.length - 1, Math.floor(t * xs.length))]!;

/**
 * Passe 48 — VARIATION de l'iris par les deux nouveaux atomes (`iris.detail.flower`, réfs 30 / 33 / 34 ; `iris.detail.halftone`, réf. 44), dans le mode `eyeFeatureVariation: 'rich'`
 * (appelée en dernier par `richFeaturePatch`, flux dérivé `seed ^ IRIS48_SALT` : les tirages des passes précédentes ne bougent pas). Même tirage pour les deux yeux.
 * Composition, pas de nouveau moteur : un œil du pool reçoit, à ≈ 26 %, soit une trame de points, soit une fleur ; jamais sur un œil dont une étoile centrée noie la pupille (recettes 04 / 10a / 10b),
 * ni sur un œil `flat` (encre), ni sur un iris qui porte déjà une constellation. La fleur exige une pupille ronde, qu'elle réduit (les pétales naissent à son bord) ; ses teintes dérivent de l'iris.
 * Les couleurs sont choisies pour CONTRASTER avec l'iris (écart de luminance ≥ `MIN_CONTRAST`) : un atome invisible serait un paramètre orphelin (règle `iris48-contrast`).
 */
export const IRIS48_SALT = 0x48b10061;
export const IRIS48_SHARES = { none: 0.74, halftone: 0.14, flower: 0.12 } as const;
export const MIN_CONTRAST = 0.08;

/** Teinte claire ou foncée qui contraste avec `ref` d'au moins `MIN_CONTRAST` en luminance (le clair d'abord, sinon l'obscur). */
export function contrastingTint(ref: string, want: string): string {
  const L = luminance(ref); let c = want;
  if (Math.abs(luminance(c) - L) >= MIN_CONTRAST) return c;
  c = lighten(want, 0.5); if (Math.abs(luminance(c) - L) >= MIN_CONTRAST) return c;
  c = darken(want, 0.6); return Math.abs(luminance(c) - L) >= MIN_CONTRAST ? c : '#ffffff';
}

export function irisBloomPatch(seed: number, finish: 'shaded' | 'flat' | 'cel', eye: Obj, patch: Obj): Obj {
  if (finish === 'flat') return patch;
  const rnd = mulberry32((seed ^ IRIS48_SALT) >>> 0); const u = Array.from({ length: 24 }, () => rnd());
  const iris = { ...obj(eye.iris), ...obj(patch.iris) }; const det = { ...obj(iris.detail), ...obj(obj(patch.iris).detail) };
  if (det.constellation) return patch;
  const pupil = { ...obj(eye.pupil), ...obj(patch.pupil) }; if (pupil.visible === false) return patch;
  const hl = { ...obj(eye.highlights), ...obj(patch.highlights) }; const list = (Array.isArray(hl.list) ? hl.list : []) as Obj[];
  if (pupilOccludedByStar({ pupil: { size: Number(pupil.size ?? 0.36) }, highlights: { list } } as never)) return patch;
  const kind = u[0]! < IRIS48_SHARES.none ? 'none' : u[0]! < IRIS48_SHARES.none + IRIS48_SHARES.halftone ? 'halftone' : 'flower';
  if (kind === 'none') return patch;
  const tint = irisTint({ ...eye, iris }); const next: Obj = { ...det };
  if (!Object.keys(det).length) { next.density = 0.5; next.contrast = 0.5; next.collarette = null; next.innerZone = null; }
  if (kind === 'halftone') {
    const white = u[7]! < 0.4;
    next.halftone = { pitch: r2(lerp(0.07, 0.12, u[1]!)), angle: pick([45, 0, 30, 60], u[2]!), size: r2(lerp(0.28, 0.42, u[3]!)), falloff: r2(lerp(0.5, 0.95, u[4]!)), axisDeg: pick([-90, -90, -60, 90], u[5]!), shape: u[6]! < 0.7 ? 'dot' : 'diamond',
      color: contrastingTint(tint, white ? '#ffffff' : lighten(tint, 0.7)), opacity: r2(lerp(0.4, 0.75, u[8]!)) };
    return { ...patch, iris: { ...iris, detail: next } };
  }
  if (String(pupil.shape ?? 'round') !== 'round') return patch;   // les pétales naissent au bord d'une pupille ronde
  const count = pick([5, 5, 5, 6, 4, 8], u[1]!); const petal = contrastingTint(tint, lighten(tint, 0.55));
  next.flower = { count, reach: r2(lerp(0.7, 0.88, u[2]!)), width: r2(lerp(0.85, 1.15, u[3]!)), notch: r2(u[4]! < 0.35 ? lerp(0.6, 1, u[5]!) : lerp(0, 0.3, u[5]!)), vein: r2(lerp(0.2, 0.8, u[6]!)), rim: r2(lerp(0.2, 0.6, u[7]!)), gap: r2(lerp(0.5, 0.9, u[8]!)),
    tint: petal, twist: r2(lerp(-180 / count, 180 / count, u[9]!)), irregularity: r2(lerp(0.1, 0.4, u[10]!)), stamens: pick([0, 6, 8, 12], u[11]!), core: u[12]! < 0.5 ? darken(mix(tint, '#c040d0', 0.5), 0.2) : null, coreSize: r2(lerp(0.05, 0.1, u[13]!)), opacity: r2(lerp(0.85, 1, u[14]!)) };
  return { ...patch, iris: { ...iris, detail: next }, pupil: { ...obj(patch.pupil), size: r2(lerp(0.12, 0.2, u[15]!)), response: { model: 'fixed', light: 0.5, follow: 0 } } };
}

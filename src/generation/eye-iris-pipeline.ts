import { mulberry32 } from '../core/prng';
import { PHOTO5_IRIS_FAMILIES } from './eye-iris-families-photo5';
import { applyIrisPreset } from './eye-gallery-ext2';
import { IRIS_REGISTRY, irisEntry } from './eye-iris-registry';
import { IRIS_VARIATION_SALT, varyIris } from './eye-iris-variation';
import type { EyeInput } from './random-eye-helpers';

/**
 * FAMILLES D'IRIS DANS LE PIPELINE DE VISAGE (passe 53). Jusqu'à la passe 52, aucune des familles mesurées n'atteignait un visage tiré par défaut.
 * La famille habille l'iris, la pupille et les reflets ; la GÉOMÉTRIE (rayon et aspect de l'iris, archétype, forme de l'ouverture) reste celle de l'œil,
 * pour que l'ajustement au visage et la lisibilité de la passe 52 restent valables. Tirage à graine propre : aucun autre tirage ne bouge.
 */
export const IRIS53_SALT = 0x1e15f530;
export const IRIS53_SHARE = 0.4;

/** Familles stylisées fortes (emblèmes, objets) : trois fois plus rares que les iris « peints » dans le tirage par défaut. */
export const IRIS53_RARE: ReadonlySet<string> = new Set(['wheel', 'sun-medallion', 'moon-night', 'full-moon', 'crimson-star', 'sun-gold', 'scallop-bloom', 'prism-star', 'fire-halo', 'pop-halftone',
  'kaleido-star', 'astrolabe-moon', 'ember-target', 'hanging-moon', 'spiral-sun', 'confetti-mosaic', 'ink-wash', 'pen-sketch', 'rain-ring', 'snow-dots']);
const weight = (id: string): number => (IRIS53_RARE.has(id) ? 1 : 3);

/** Passe 54 : les familles de la photo 5 ne s'ajoutent qu'aux visages AVEC diversité, par un second tirage ; le premier reste celui des 26 familles (`diversity: null` = anciens visages à l'octet près). */
export const IRIS54_PIPE_SALT = 0x54d1a7e9;
const isNew = (id: string): boolean => (PHOTO5_IRIS_FAMILIES as readonly string[]).includes(id);
const total = (list: typeof IRIS_REGISTRY): number => list.reduce((s, e) => s + weight(e.id), 0);
const draw = (list: typeof IRIS_REGISTRY, u: number): string => { let t = u * total(list); for (const e of list) { t -= weight(e.id); if (t <= 0) return e.id; } return list[list.length - 1]!.id; };

/** Famille d'iris d'une graine (la même pour les deux yeux) ; `null` = l'iris de l'identité est gardé. `extended: false` = tirage d'avant la passe 54. */
export function irisFamilyForSeed(seed: number, extended = true): string | null {
  const rnd = mulberry32((seed ^ IRIS53_SALT) >>> 0);
  if (rnd() >= IRIS53_SHARE) return null;
  const historic = IRIS_REGISTRY.filter((e) => !isNew(e.id)), id = draw(historic, rnd());
  if (!extended) return id;
  const added = IRIS_REGISTRY.filter((e) => isNew(e.id)), r2 = mulberry32((seed ^ IRIS54_PIPE_SALT) >>> 0);
  return r2() < total(added) / total(IRIS_REGISTRY) ? draw(added, r2()) : id;
}

/** Part des familles tirées qui restent fidèles à leur référence (variante 0). */
export const IRIS53_CANONICAL = 0.25;
/** Variante de famille d'une graine (la même pour les deux yeux) : 0 = fidèle à la référence. */
export function irisVariantForSeed(seed: number): number {
  const rnd = mulberry32((seed ^ IRIS_VARIATION_SALT ^ 0x1234567) >>> 0);
  return rnd() < IRIS53_CANONICAL ? 0 : 1 + Math.floor(rnd() * 1_000_000);
}

/** Pose la famille `id` sur un œil ; un œil en aplats (`flat` / `cel`) la refuse (le fini retirerait ses dégradés et son détail). */
export function applyIrisFamily(eye: EyeInput, id: string, seed: number, variant = 0): EyeInput {
  const entry = irisEntry(id);
  if (eye.kind !== 'eye') return eye;
  const e = eye as unknown as { finish?: string; archetype?: unknown; iris?: { radius?: number; aspect?: number; detail?: unknown }; shape?: { style?: string } };
  if (e.finish === 'flat' || e.finish === 'cel') return eye;
  // La pupille appartient à la famille : la forme, la déformation et les multiples de l'identité ne la suivent pas (seule sa réponse à la lumière est gardée).
  const pupil = (eye as unknown as { pupil?: { response?: unknown } }).pupil;
  const bare = { ...eye, pupil: pupil?.response === undefined ? {} : { response: pupil.response } } as unknown as EyeInput;
  const out = applyIrisPreset(bare, varyIris(entry.build(mulberry32((seed ^ IRIS53_SALT ^ 0x2545f491) >>> 0)), variant), e.shape?.style ?? 'almond', false) as unknown as Record<string, unknown> & { iris: Record<string, unknown> };
  const keep: Record<string, unknown> = {};
  if (e.iris?.radius !== undefined) keep.radius = e.iris.radius;
  if (e.iris?.aspect !== undefined) keep.aspect = e.iris.aspect;
  return { ...out, archetype: e.archetype ?? null, iris: { ...out.iris, ...keep } } as unknown as EyeInput;
}

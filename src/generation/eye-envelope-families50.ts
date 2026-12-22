import { darken, lighten } from '../core/color';
import { mulberry32 } from '../core/prng';

/**
 * FAMILLES D'ENVELOPPE PALPÉBRALE (passe 50) : 14 « maquillages / habillages » de paupière, un par référence (30, 33, 34, 36a / 36b / 36c, 37, 38, 39, 40, 42a, 42c, 43, 46), qui posent les trois composants de la passe 50 (`lids.shadow`, `lids.margin`, `lids.crease.weight / echo`)
 et le profil du bord supérieur (`lids.edge.upperTaper`) sur la paupière d'un œil. La SILHOUETTE de l'ouverture (`shape.style`) reste celle de l'identité : aucune famille ne remplace la forme de l'œil.
 INTERPRÉTÉ à l'œil sur les références (aucune de ces teintes n'est mesurée au pixel : la zone de fard est un dégradé peint, sa couleur dépend du papier / de l'écran) ; les teintes de base viennent de pipettes sur la zone de fard de chaque référence, la richesse vient de la variation DANS la famille
 (hauteur, aile, opacité, nombre de points, éclaircissement de la teinte). Flux dérivé `seed ^ ENV50_SALT`, même tirage pour les deux yeux. Jamais d'effet plus petit que le LOD de l'œil : marge dès 0,7 px d'épaisseur (épaisseur de paupière × rapport h/l × largeur en pixels × `margin`), pli renforcé dès 60 px, points de pigment dès 140 px (rayon ≥ 0,5 px).
 */
export const ENV50_SALT = 0x50e2b017;
export const ENV50_SHARE = 0.34;
/** Largeur d'œil (px) sous laquelle les points de pigment (rayon 0,010 h minimum) tombent sous le demi-pixel, et épaisseur de marge minimale (px) : mêmes seuils que `verify/eye-dressing50.ts` (marge ≥ 0,5 px, points ≥ 0,5 px). */
export const DOTS_MIN_PX = 140;
export const MARGIN_MIN_PX = 0.7;
export const ENV_FAMILIES = ['forget-blue', 'sakura-wing', 'plum-rose', 'sun-orange', 'moon-ash', 'star-lagoon', 'gilt-doll', 'crimson-smoke', 'ink-sketch', 'ember-dusk', 'wheel-steel', 'sun-sand', 'frost-lilac', 'amber-halo'] as const;
export type EnvelopeFamily = (typeof ENV_FAMILIES)[number];
/** Référence de chaque famille (une famille = une référence). */
export const ENV_REF: Record<EnvelopeFamily, string> = { 'forget-blue': '30', 'sakura-wing': '33', 'plum-rose': '34', 'sun-orange': '36a', 'moon-ash': '36b', 'star-lagoon': '36c', 'gilt-doll': '37', 'crimson-smoke': '38', 'ink-sketch': '39', 'ember-dusk': '40', 'wheel-steel': '42a', 'sun-sand': '42c', 'frost-lilac': '43', 'amber-halo': '46' };
/** Famille d'iris (passe 50) → famille d'enveloppe de la MÊME référence (appariement cohérent quand l'iris vient d'une référence de la passe 50). */
export const ENV_OF_IRIS: Record<string, EnvelopeFamily> = { 'forget-me-not': 'forget-blue', sakura: 'sakura-wing', camellia: 'plum-rose', 'sun-flare': 'sun-orange', 'full-moon': 'moon-ash', 'galaxy-lime': 'star-lagoon', 'scallop-bloom': 'gilt-doll', 'crimson-star': 'crimson-smoke', 'molten-core': 'ember-dusk', wheel: 'wheel-steel', 'sun-medallion': 'sun-sand', 'frost-sparkle': 'frost-lilac', 'amber-lantern': 'amber-halo' };

interface Recipe { readonly c1: string; readonly c2: string; readonly h: readonly [number, number]; readonly spread: readonly [number, number]; readonly op: readonly [number, number]; readonly lower: number; readonly dots: readonly [number, number]; readonly margin: number; readonly weight: number; readonly echo: number; readonly taper: number }
const RECIPES: Record<EnvelopeFamily, Recipe> = {
  'forget-blue': { c1: '#6fa0c8', c2: '#cfe2f0', h: [0.4, 0.6], spread: [0.3, 0.6], op: [0.45, 0.6], lower: 0.3, dots: [3, 6], margin: 0.45, weight: 0.3, echo: 0, taper: 0.4 },
  'sakura-wing': { c1: '#e0508f', c2: '#f9b4cf', h: [0.6, 0.8], spread: [0.7, 1], op: [0.65, 0.8], lower: 0.25, dots: [0, 0], margin: 0.55, weight: 0.5, echo: 0, taper: 1 },
  'plum-rose': { c1: '#7a2d8f', c2: '#d060c0', h: [0.5, 0.7], spread: [0.4, 0.7], op: [0.6, 0.75], lower: 0.4, dots: [0, 0], margin: 0.5, weight: 0.45, echo: 0.5, taper: 0.7 },
  'sun-orange': { c1: '#f07a10', c2: '#ffc04a', h: [0.7, 0.95], spread: [0.6, 0.9], op: [0.7, 0.85], lower: 0.2, dots: [6, 10], margin: 0.5, weight: 0.3, echo: 0, taper: 0.6 },
  'moon-ash': { c1: '#8a8d9e', c2: '#c5c7d2', h: [0.8, 1], spread: [0.5, 0.8], op: [0.6, 0.75], lower: 0.25, dots: [4, 8], margin: 0.5, weight: 0.2, echo: 0, taper: 0.5 },
  'star-lagoon': { c1: '#1d4fa8', c2: '#2fc7a8', h: [0.6, 0.85], spread: [0.7, 1], op: [0.75, 0.9], lower: 0.8, dots: [10, 16], margin: 0.6, weight: 0.4, echo: 0, taper: 0.8 },
  'gilt-doll': { c1: '#d4a843', c2: '#ecd08a', h: [0.4, 0.6], spread: [0.2, 0.45], op: [0.5, 0.65], lower: 0, dots: [0, 0], margin: 0.4, weight: 0.4, echo: 0.9, taper: 0.5 },
  'crimson-smoke': { c1: '#4a4650', c2: '#8d8b96', h: [0.7, 0.95], spread: [0.2, 0.5], op: [0.6, 0.78], lower: 0.7, dots: [0, 0], margin: 0.7, weight: 0.8, echo: 0.5, taper: 0.3 },
  'ink-sketch': { c1: '#2a2630', c2: '#2a2630', h: [0.15, 0.25], spread: [0, 0.2], op: [0.25, 0.4], lower: 0, dots: [0, 0], margin: 0.8, weight: 1, echo: 0.8, taper: 0.9 },
  'ember-dusk': { c1: '#7a0f0a', c2: '#e02a18', h: [0.85, 1.1], spread: [0.5, 0.8], op: [0.6, 0.78], lower: 0.3, dots: [6, 10], margin: 0.5, weight: 0.6, echo: 0, taper: 0.7 },
  'wheel-steel': { c1: '#3a3d6a', c2: '#7a7ea8', h: [0.3, 0.45], spread: [0.2, 0.4], op: [0.45, 0.6], lower: 0.2, dots: [0, 0], margin: 0.3, weight: 0.5, echo: 0, taper: 0.3 },
  'sun-sand': { c1: '#c9a85a', c2: '#ecd49a', h: [0.4, 0.6], spread: [0.5, 0.8], op: [0.5, 0.65], lower: 0.15, dots: [0, 0], margin: 0.4, weight: 0.4, echo: 0.3, taper: 0.8 },
  'frost-lilac': { c1: '#8f86d8', c2: '#c8bdf5', h: [0.5, 0.7], spread: [0.4, 0.7], op: [0.45, 0.6], lower: 0.6, dots: [8, 14], margin: 0.45, weight: 0.3, echo: 0, taper: 0.6 },
  'amber-halo': { c1: '#a2653c', c2: '#e7b36a', h: [0.7, 0.9], spread: [0.3, 0.55], op: [0.5, 0.65], lower: 0.3, dots: [0, 0], margin: 0.5, weight: 0.3, echo: 0, taper: 0.5 },
};
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const r2 = (n: number): number => Math.round(n * 100) / 100;

/** Pose la famille `fam` sur les paupières `lids` (objet `lids` de l'œil) : rend le nouvel objet `lids` (autres feuilles gardées). `px` = largeur de l'œil en pixels (LOD). */
export function envelopeLids(fam: EnvelopeFamily, rnd: () => number, lids: Obj, px: number, hRatio = 0.45): Obj {
  const R = RECIPES[fam]; const lerp = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * rnd(); const k = (rnd() - 0.5) * 0.16;   // éclaircissement de la teinte dans la famille
  const tone = (c: string): string => (k >= 0 ? lighten(c, k) : darken(c, -k));
  const ink = fam === 'ink-sketch'; const crease = obj(lids.crease); const edge = obj(lids.edge);
  const out: Obj = { ...lids };
  if (!ink) out.shadow = { color: tone(R.c1), color2: tone(R.c2), height: r2(lerp(R.h)), spread: r2(lerp(R.spread)), opacity: r2(lerp(R.op)), lower: R.lower, dots: px >= DOTS_MIN_PX ? Math.round(lerp(R.dots)) : 0 };
  if (Number(lids.thickness ?? 0.06) * hRatio * px * R.margin >= MARGIN_MIN_PX) out.margin = { width: R.margin, visibility: 0.65, tint: null, edge: r2(0.3 + 0.4 * rnd()) };
  if (px >= 60) out.crease = { ...crease, weight: r2(Math.min(1, R.weight + (rnd() - 0.5) * 0.2)), echo: R.echo };
  out.edge = { ...edge, upperTaper: r2(Math.max(Number(edge.upperTaper ?? 0), R.taper * (0.8 + 0.2 * rnd()))) };
  return out;
}

/** Tirage de la famille d'enveloppe d'un œil : `null` = aucune (≈ 66 % des yeux). `pair` = famille d'enveloppe de la référence de l'iris échangé (appariée avec 60 % de chance). Même tirage pour les deux yeux. */
export function envelopeFamilyPick(seed: number, pair: EnvelopeFamily | null): EnvelopeFamily | null {
  const rnd = mulberry32((seed ^ ENV50_SALT) >>> 0); const a = rnd(); const b = rnd(); const c = rnd();
  if (pair && b < 0.6) return pair;
  if (a >= ENV50_SHARE) return null;
  return ENV_FAMILIES[Math.min(ENV_FAMILIES.length - 1, Math.floor(c * ENV_FAMILIES.length))] as EnvelopeFamily;
}
/** Flux de variation du CONTENU de la famille (second flux, graine dérivée). */
export const envelopeRnd = (seed: number): (() => number) => mulberry32((seed ^ ENV50_SALT ^ 0x6c8e9cf5) >>> 0);

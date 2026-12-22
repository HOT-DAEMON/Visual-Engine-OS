import { mix, parseHex } from '../../../../core/color';
import type { FaceParams } from '../../../../schema';
import type { LipFinish } from '../../../../schema/face-mouth-ext';
import { LIP_PALETTES } from '../../../../schema/face-mouth-ext2';
import { resolveVis } from '../../../../face/mouth/ext';
import type { Vis } from '../../../../face/mouth/ext';

/** Propriétés optiques de chaque fini : brillance (largeur/intensité du reflet), humidité (points lumineux + muqueuse), rugosité (étalement du reflet), indicateurs. */
interface Optics { readonly gloss: number; readonly wet: number; readonly rough: number; readonly metal?: boolean; readonly velvet?: boolean }
export const OPTICS: Readonly<Record<LipFinish, Optics>> = {
  natural: { gloss: 0.35, wet: 0.25, rough: 0.35 },
  matte: { gloss: 0.05, wet: 0, rough: 0.85 },
  satin: { gloss: 0.3, wet: 0.1, rough: 0.55 },
  gloss: { gloss: 0.72, wet: 0.4, rough: 0.2 },
  veryGloss: { gloss: 1, wet: 0.6, rough: 0.08 },
  wet: { gloss: 0.8, wet: 1, rough: 0.3 },
  velvet: { gloss: 0.12, wet: 0, rough: 0.95, velvet: true },
  metallic: { gloss: 0.9, wet: 0.2, rough: 0.15, metal: true },
};

export interface LipMaterial {
  /** Couleur de base (inchangée par la brillance) ; couleurs finales par lèvre après pigmentation, luminosité et saturation. */
  readonly base: string;
  readonly upper: string;
  readonly lower: string;
  /** Couleur d'arrivée du dégradé et sa répartition (0 si aucun dégradé). */
  readonly gradientTo: string | null;
  readonly gradientAmount: number;
  readonly gradientCenter: number;
  readonly optics: Optics;
  /** `true` : lèvres historiques et aucun réglage de matériau → reflets et couleurs de l'historique (les lèvres détaillées reçoivent l'optique `natural`, plus douce). */
  readonly legacy: boolean;
  readonly liner: { readonly color: string | null; readonly width: number; readonly opacity: number };
  /** Peau (pour les zones de transition) et visibilités propres des deux contours. */
  readonly skin: string;
  readonly contour: { readonly upper: Vis; readonly lower: Vis };
}

const hex = (c: readonly number[]): string => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
/** Saturation : écarte (s > 0) ou rapproche (s < 0) chaque canal du gris de même luminance. */
function saturate(c: string, s: number): string {
  if (s === 0) return c;
  const [r, g, b] = parseHex(c);
  const y = 0.299 * r + 0.587 * g + 0.114 * b, k = 1 + 0.8 * s;
  return hex([y + (r - y) * k, y + (g - y) * k, y + (b - y) * k]);
}
const luminous = (c: string, l: number): string => (l === 0 ? c : l > 0 ? mix(c, '#ffffff', 0.4 * l) : mix(c, '#000000', 0.45 * -l));

/** Résout le matériau des lèvres : pigmentation (couleur différente haut/bas, dégradé, liner), puis luminosité/saturation, puis optique du fini. */
export function resolveMaterial(p: FaceParams, skin: string): LipMaterial {
  const F = p.mouth.finish;
  // Priorité : couleurs par lèvre > palette nommée > `mouth.color` > teinte déduite de la peau. La visibilité de pigmentation (`finish.vis.pigment`) règle l'écart à la base.
  const base = (F.palette ? LIP_PALETTES[F.palette] : null) ?? p.mouth.color ?? mix(skin, '#b8434f', 0.55);
  const pv = resolveVis(F.vis.pigment), gv = resolveVis(F.vis.gloss), kPig = pv.geo > 0 ? Math.min(1, pv.light * pv.amp) : 0, kGl = gv.geo > 0 ? Math.min(1.4, gv.light * gv.amp) : 0;
  const dry = F.surface.dryness;
  const adj = (c: string): string => luminous(saturate(c, F.saturation), F.luminosity);
  const o = F.preset === 'off' ? OPTICS.natural : OPTICS[F.preset];
  // Sécheresse : elle ternit (brillance et humidité en baisse, rugosité en hausse) mais ne touche JAMAIS à la couleur de base.
  const optics: Optics = { ...o, gloss: (F.gloss ?? o.gloss) * kGl * (1 - 0.6 * dry), wet: (F.wetness ?? o.wet) * kGl * (1 - 0.85 * dry), rough: Math.min(1, (F.roughness ?? o.rough) + 0.4 * dry) };
  const legacy = p.mouth.lips.mode === 'legacy' && F.preset === 'off' && F.upperColor === null && F.lowerColor === null && F.gradient.to === null && F.liner.color === null && F.luminosity === 0 && F.saturation === 0 && F.gloss === null && F.wetness === null && F.roughness === null && F.palette === null && F.surface.dryness === 0 && F.sculpt.mode === 'off';
  return { base, upper: adj(mix(base, F.upperColor ?? base, kPig)), lower: adj(mix(base, F.lowerColor ?? base, kPig)), gradientTo: F.gradient.to, gradientAmount: F.gradient.to ? F.gradient.amount * kPig : 0, gradientCenter: F.gradient.center, optics, legacy, liner: { color: F.liner.color, width: F.liner.width, opacity: F.liner.opacity }, skin, contour: { upper: resolveVis(F.vis.upperContour), lower: resolveVis(F.vis.lowerContour) } };
}

import { mix, parseHex } from '../../../../core/color';
import type { FaceParams } from '../../../../schema';
import type { LipFinish } from '../../../../schema/face-mouth-ext';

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
  const base = p.mouth.color ?? mix(skin, '#b8434f', 0.55);
  const adj = (c: string): string => luminous(saturate(c, F.saturation), F.luminosity);
  const o = F.preset === 'off' ? OPTICS.natural : OPTICS[F.preset];
  const optics: Optics = { ...o, gloss: F.gloss ?? o.gloss, wet: F.wetness ?? o.wet, rough: F.roughness ?? o.rough };
  const legacy = p.mouth.lips.mode === 'legacy' && F.preset === 'off' && F.upperColor === null && F.lowerColor === null && F.gradient.to === null && F.liner.color === null && F.luminosity === 0 && F.saturation === 0 && F.gloss === null && F.wetness === null && F.roughness === null;
  return { base, upper: adj(F.upperColor ?? base), lower: adj(F.lowerColor ?? base), gradientTo: F.gradient.to, gradientAmount: F.gradient.to ? F.gradient.amount : 0, gradientCenter: F.gradient.center, optics, legacy, liner: { color: F.liner.color, width: F.liner.width, opacity: F.liner.opacity } };
}

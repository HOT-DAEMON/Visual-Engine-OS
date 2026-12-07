import { darken, lightenKeepHue } from '../../core/color';
import { LOWER_BAND_DEPTH } from '../../geometry/eye/periocular-ref';
import { el, urlRef } from '../../core/svg';
import { MARGIN_END_FADE, MARGIN_END_SPAN, MARGIN_WEIGHTS, orbitMargin, type MarginBand, type MarginCtx, type OpeningGeometry } from '../../geometry/eye';
import { halfVectorXY, type LightVector } from '../../lighting/light';
import { gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import { P, smoothThrough } from './helpers';

/**
 * EYE-02 marge orbitaire osseuse (passe 31). Géométrie : geometry/eye/orbit-margin.ts. Chaque bande (arcade au-dessus du pli, rebord infra-orbitaire sous le bourrelet) est faite de
 * `MARGIN_LAYERS` couches CUMULÉES sans filtre : l'ombre part du bord côté ouverture et s'éteint vers l'extérieur (couches de plus en plus larges, opacités qui s'additionnent), la crête
 * claire part du bord extérieur et s'éteint vers l'intérieur. Le poids le long de la paupière (ombre dominante côté nez sous l'œil, crête dominante côté externe) est un dégradé linéaire
 * porté par l'axe des canthi. La lumière de la scène règle le contraste : source par le haut → arcade plus lumineuse et ombre du dessous plus nette.
 */
export const MARGIN_LAYERS = 6;
/** Débordement doux de chaque bord (fraction de l'épaisseur) : les premières couches dépassent le bord, les dernières non — l'opacité s'éteint par paliers au lieu de s'arrêter net. */
export const MARGIN_FEATHER = 0.6;
export const MARGIN_SHADE_SPAN = 0.6;   // part de l'épaisseur couverte par l'ombre (depuis le bord côté ouverture)
export const MARGIN_LIGHT_SPAN = 0.55;  // part couverte par la crête (depuis le bord extérieur) : les deux se recouvrent un peu au milieu (biseau sans trou)
/** Opacité TOTALE (couches cumulées) de l'ombre et de la crête à poids 1 et gain nominal ; source UNIQUE du rendu et de la vérification. */
/** Part de luminance retirée par l'ombre à opacité pleine : `darken(peau, 0,45)` mélange vers le noir en lumière linéaire, donc la luminance est multipliée par 0,55 QUELLE QUE SOIT la peau. */
export const MARGIN_SHADE_DARKEN = 0.45;
/**
 * Chute de luminance RELATIVE prédite au creux de l'ombre du rebord infra-orbitaire (couches cumulées × assombrissement × poids max de l'ombre basse) : à comparer à `LOWER_BAND_DEPTH`
 * (creux de marge mesuré sur les références, passe 32 : médiane 0,147). Au-delà, l'ombre se lit comme des cernes (règle `margin-shade-within-measure`).
 */
export const marginShadeDrop = (p: NonNullable<EyeSpec['periocular']>, L?: LightVector): number => (1 - (1 - marginAlphas(p, L).shade / MARGIN_LAYERS) ** MARGIN_LAYERS) * MARGIN_SHADE_DARKEN * Math.max(...MARGIN_WEIGHTS.lower.shade);
export const MARGIN_SHADE_DROP_MAX = LOWER_BAND_DEPTH;
export const MARGIN_ALPHA = { shade: 0.22, light: 0.34 } as const;
export const marginAlphas = (p: NonNullable<EyeSpec['periocular']>, L?: LightVector): { readonly shade: number; readonly light: number } => {
  const m = p.orbit?.margin ?? 0; if (m <= 0) return { shade: 0, light: 0 };
  const gain = 2 * p.volume * p.visibility * m; const hy = L ? halfVectorXY(L).y : 0; const up = Math.min(1, Math.max(0, 0.5 - hy));   // lumière par le haut (hy < 0) : 0,5 → 1
  return { shade: MARGIN_ALPHA.shade * gain * (0.7 + 0.3 * up), light: MARGIN_ALPHA.light * gain * (0.6 + 0.4 * up) };
};

export function renderMargin(eye: EyeSpec, g: OpeningGeometry, L: LightVector, skin: string, id: string, ctx: MarginCtx): { readonly defs: string[]; readonly under: string[] } {
  const defs: string[] = []; const under: string[] = []; const p = eye.periocular!; const a = marginAlphas(p, L);
  if (a.shade < 0.004 && a.light < 0.004) return { defs, under };
  const geo = orbitMargin(g, ctx); const shade = darken(skin, MARGIN_SHADE_DARKEN); const tone = lightenKeepHue(skin, 0.7);   // passe 32 : la crête garde la teinte de la peau (lighten la désaturait : anneau gris-rosé sur peau mate)
  const gradient = (name: string, color: string, w: readonly [number, number]): string => {
    const gid = `${id}-mrg-${name}-g`;
    defs.push(el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: g.pi.x, y1: g.pi.y, x2: g.po.x, y2: g.po.y },
      [stop(0, color, w[0] * MARGIN_END_FADE), stop(MARGIN_END_SPAN, color, w[0] + (w[1] - w[0]) * MARGIN_END_SPAN), stop(1 - MARGIN_END_SPAN, color, w[0] + (w[1] - w[0]) * (1 - MARGIN_END_SPAN)), stop(1, color, w[1] * MARGIN_END_FADE)]));
    return gid;
  };
  const slab = (b: MarginBand, from: number, to: number): string => {   // tranche [from, to] de l'épaisseur, comptée depuis le bord côté ouverture
    const at = (i: number, f: number): { x: number; y: number } => ({ x: b.inner[i]!.x + (b.outer[i]!.x - b.inner[i]!.x) * f, y: b.inner[i]!.y + (b.outer[i]!.y - b.inner[i]!.y) * f });
    const near = b.inner.map((_, i) => at(i, from)); const far = b.inner.map((_, i) => at(i, to)).reverse();
    return `M${P(near[0]!)}${smoothThrough(near)}L${P(far[0]!)}${smoothThrough(far)}Z`;
  };
  const put = (name: 'upper' | 'lower', b: MarginBand): void => {
    const W = MARGIN_WEIGHTS[name];
    const gs = gradient(`${name}-shade`, shade, W.shade); const gl = gradient(`${name}-light`, tone, W.light);
    for (let k = 0; k < MARGIN_LAYERS; k++) {
      const f = (k + 1) / MARGIN_LAYERS;
      if (a.shade >= 0.004) under.push(el('path', { id: `${id}-mrg-${name}-s${k}`, d: slab(b, -MARGIN_FEATHER * (1 - f), MARGIN_SHADE_SPAN * f), fill: urlRef(gs), 'fill-opacity': +(a.shade / MARGIN_LAYERS).toFixed(4) }));
    }
    for (let k = 0; k < MARGIN_LAYERS; k++) {
      const f = (k + 1) / MARGIN_LAYERS;
      if (a.light >= 0.004) under.push(el('path', { id: `${id}-mrg-${name}-l${k}`, d: slab(b, 1 - MARGIN_LIGHT_SPAN * f, 1 + MARGIN_FEATHER * (1 - f)), fill: urlRef(gl), 'fill-opacity': +(a.light / MARGIN_LAYERS).toFixed(4) }));
    }
  };
  put('upper', geo.upper); put('lower', geo.lower);
  return { defs, under };
}

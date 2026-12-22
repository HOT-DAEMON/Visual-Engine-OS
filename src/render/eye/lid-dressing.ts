import { darken, lighten, mix } from '../../core/color';
import { el, urlRef } from '../../core/svg';
import { creaseEchoOffset, creaseRibbon, marginBand, shadowDots, shadowLowerOutline, shadowOutline, sampleCubic, type Vec } from '../../geometry/eye';
import { gradientStop as stop } from '../../materials';
import type { EyeSpec } from '../../schema';
import type { OpeningGeometry, Frame } from '../../geometry/eye';
import { smoothClosed } from './helpers';

/**
 * PARURE DES PAUPIÈRES (passe 50) : rendu de `lids.shadow` (fard), `lids.margin` (marge de la paupière inférieure) et de `lids.crease.weight` / `echo` (pli renforcé, double pli).
 * Aucune géométrie ici : tout vient de `geometry/eye/lid-dressing.ts` (même source que les cils du bas et la vérification). Fini ombré : couches translucides (aucun filtre) ; fini plat / cel : aplat unique.
 * `outside` est composé par `lids-fold.ts` : le fard SOUS le pli et les bords libres, la marge juste après la paupière inférieure.
 */
type Fr = (t: number) => Frame;
const poly = (pts: readonly Vec[]): string => smoothClosed([...pts]);
/** Couches du fard : [part de la hauteur, part de l'opacité] — 12 couches du plus large (1) au plus étroit (0,23), l'accumulation donne un bord estompé sans marche visible. */
export const SHADOW_LAYERS: readonly (readonly [number, number])[] = Array.from({ length: 12 }, (_, i): readonly [number, number] => [1 - i * 0.07, 0.1]);

export function renderShadow(eye: EyeSpec, g: OpeningGeometry, upper: Fr, lower: Fr, th: number, flat: boolean, id: string): { readonly defs: string[]; readonly nodes: string[] } {
  const o = eye.lids.shadow; if (!o || o.opacity <= 0.005) return { defs: [], nodes: [] };   // opacité 0 : fard retiré par l'élagage
  const defs: string[] = []; const nodes: string[] = []; const c2 = o.color2 ?? o.color;
  defs.push(el('linearGradient', { id: `${id}-shadow-g`, gradientUnits: 'userSpaceOnUse', x1: g.pi.x, y1: g.pi.y, x2: g.po.x + (g.po.x - g.pi.x) * 0.25 * o.spread, y2: g.po.y }, [stop(0, o.color, 1), stop(1, c2, 1)]));
  const fill = urlRef(`${id}-shadow-g`);
  if (flat) nodes.push(el('path', { id: `${id}-shadow`, d: poly(shadowOutline(upper, g, o, 0.8)), fill, 'fill-opacity': +o.opacity.toFixed(3) }));
  else for (const [k, a] of SHADOW_LAYERS) nodes.push(el('path', { d: poly(shadowOutline(upper, g, o, k)), fill, 'fill-opacity': +(a * o.opacity).toFixed(3) }));
  if (o.lower > 0.005) nodes.push(el('path', { id: `${id}-shadow-lower`, d: poly(shadowLowerOutline(lower, g, th, o)), fill: c2, 'fill-opacity': +(o.opacity * (flat ? 0.9 : 0.55)).toFixed(3) }));
  for (const d of shadowDots(upper, g, o, eye.seed)) nodes.push(el('circle', { cx: +d.c.x.toFixed(2), cy: +d.c.y.toFixed(2), r: +d.r.toFixed(2), fill: o.color, 'fill-opacity': +Math.min(1, o.opacity + 0.15).toFixed(3) }));
  return { defs, nodes };
}

/** Marge de la paupière inférieure : bande de chair claire entre le trait du bord libre et la peau, liseré sombre sur son bord externe (la ligne des racines des cils). */
export function renderMargin(eye: EyeSpec, lower: Fr, th: number, skin: string, flat: boolean, id: string): string[] {
  const o = eye.lids.margin; if (!o) return [];
  const b = marginBand(lower, th, o); const tint = o.tint ?? lighten(mix(skin, eye.canthi.inner.color, 0.35), 0.12);
  const out = [el('path', { id: `${id}-margin`, d: poly([...b.inner, ...b.outer.slice().reverse()]), fill: tint, 'fill-opacity': +(flat ? 1 : o.visibility).toFixed(3) })];
  if (o.edge > 0.01 && !flat) out.push(el('path', { id: `${id}-margin-edge`, d: `M${b.outer.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join('L')}`, fill: 'none', stroke: darken(skin, 0.45), 'stroke-opacity': +(0.5 * o.edge).toFixed(3), 'stroke-width': +(th * 0.1).toFixed(3), 'stroke-linecap': 'round' }));
  return out;
}

/** Pli renforcé : ruban effilé + liseré de peau éclairée sous le pli (`weight`), seconde ligne de pli (`echo`) ; `crease` = cubique du pli (geometry `creaseCurve`). */
export function renderCreaseDressing(eye: EyeSpec, g: OpeningGeometry, crease: { p0: Vec; p1: Vec; p2: Vec; p3: Vec }, ink: string, skin: string, flat: boolean, id: string): string[] {
  const w = eye.lids.crease.weight; const e = eye.lids.crease.echo; const out: string[] = [];
  const pts = sampleCubic(crease.p0, crease.p1, crease.p2, crease.p3, 28);
  if (w > 0.005) {
    out.push(el('path', { id: `${id}-crease-ribbon`, d: poly(creaseRibbon(pts, g, w)), fill: ink, 'fill-opacity': flat ? 1 : +(0.45 + 0.35 * w).toFixed(3) }));
    if (!flat) { const dy = g.h * 0.016; out.push(el('path', { id: `${id}-crease-lit`, d: `M${pts.map((p) => `${p.x.toFixed(2)},${(p.y + dy).toFixed(2)}`).join('L')}`, fill: 'none', stroke: lighten(skin, 0.3), 'stroke-opacity': +(0.4 * w).toFixed(3), 'stroke-width': +(g.h * 0.012).toFixed(3), 'stroke-linecap': 'round' })); }
  }
  if (e > 0.005) {
    const dy = -creaseEchoOffset(g, e);
    out.push(el('path', { id: `${id}-crease-echo`, d: `M${pts.map((p) => `${p.x.toFixed(2)},${(p.y + dy * Math.sin(Math.PI * (pts.indexOf(p) / (pts.length - 1))) ** 0.5).toFixed(2)}`).join('L')}`, fill: 'none', stroke: ink, 'stroke-opacity': flat ? 1 : +(0.5 * e).toFixed(3), 'stroke-width': +(g.h * 0.007).toFixed(3), 'stroke-linecap': 'round' }));
  }
  return out;
}

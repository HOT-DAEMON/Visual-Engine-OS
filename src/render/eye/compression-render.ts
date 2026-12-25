import { darken } from '../../core/color';
import { inkMixOf } from '../../geometry/eye/envelope-ink';
import { el } from '../../core/svg';
import { compressionFolds, edgeFrames, LOWER_FOLD_STEP, lidCompression, lidTension, upperEdgeShift, type EdgeIrregularity, type OpeningGeometry } from '../../geometry/eye';
import type { EyeSpec } from '../../schema';
import { hasCastShadow, isFlat } from './flat-finish';
import { P, smoothThrough } from './helpers';
import { legibleStroke, resolvable } from './legibility';
import type { EyeLook } from './look';

/**
 * EYE-01 compression des paupières (passe 30). Géométrie : geometry/eye/lid-compression.ts.
 *   plis du raccord paupière-joue : 1 à 3 arcs sous le bourrelet, trait net + deux passes translucides (comme le pli inférieur), de plus en plus pâles ;
 *   plis de peau repoussée au-dessus du pli palpébral : trait + cale d'ombre entre le pli principal et le secondaire.
 * Fini `flat` : un seul trait dur par pli, la cale n'existe que si l'ombre portée est active (aplat à bord dur). `lids.compression: null` : aucun octet de plus.
 */
export const COMPRESSION_FOLD_ALPHA = 0.5;
/** Largeur NOMINALE du trait net d'un pli (fraction de h) ; à petite échelle `legibleStroke` la relève à 0,9 px (render/eye/legibility.ts). */
const COMPRESSION_STROKE = 0.011;
export function renderCompression(eye: EyeSpec, g: OpeningGeometry, skin: string, lidColor: string, id: string, look: EyeLook | null, edges: EdgeIrregularity | null, pxPerUnit: number | null = null): string[] {
  if (!eye.lids.compression) return [];
  const c = lidCompression(eye); const out: string[] = [];
  if (inkMixOf(eye.shape)) return out;   // passe 51 : sur une enveloppe tracée, seuls les plis de la référence sont dessinés (envelope-ink.ts)
  const flat = isFlat(eye); const ink = flat ? lidColor : look ? look.skin.shadow : darken(skin, 0.5);
  const geo = compressionFolds(g, c, { lower: eye.lids.lower, creaseHeight: eye.lids.crease.height, tensionLower: lidTension(eye).lower, frames: edges ? edgeFrames(g, edges) : undefined, edgeShift: edges ? (t) => upperEdgeShift(g, edges, t) : undefined });
  const stroke = (d: string, k: number, cc: number): string[] => {
    const a = Math.min(1, COMPRESSION_FOLD_ALPHA * (0.3 + 0.7 * cc) * (1 - 0.25 * k)); const common = { d, fill: 'none', stroke: ink, 'stroke-linecap': 'round' };
    return flat ? [el('path', { ...common, 'stroke-width': legibleStroke(g.h * 0.006, pxPerUnit), 'stroke-opacity': 1 })]
      : [el('path', { ...common, 'stroke-width': g.h * 0.04, 'stroke-opacity': +(0.3 * a).toFixed(3) }), el('path', { ...common, 'stroke-width': legibleStroke(g.h * COMPRESSION_STROKE, pxPerUnit), 'stroke-opacity': +a.toFixed(3) })];
  };
  geo.lowerFolds.filter((_, k) => k === 0 || resolvable(g.h * LOWER_FOLD_STEP, pxPerUnit)).forEach((line, k) => out.push(el('g', { id: `${id}-compress-lower-${k}` }, stroke(`M${P(line[0]!)}${smoothThrough(line)}`, k, c.lower))));
  if (geo.upperWedge && geo.upperFolds.length) {
    const m = geo.upperWedge; const f = geo.upperFolds[0]!;
    const wedge = `M${P(m.p0)}C${P(m.p1)} ${P(m.p2)} ${P(m.p3)}L${P(f.p3)}C${P(f.p2)} ${P(f.p1)} ${P(f.p0)}Z`;
    if (!flat) out.push(el('path', { id: `${id}-compress-wedge`, d: wedge, fill: ink, 'fill-opacity': +(0.04 + 0.12 * c.upper).toFixed(3) }));
    else if (hasCastShadow(eye)) out.push(el('path', { id: `${id}-compress-wedge`, d: wedge, fill: ink, 'fill-opacity': +(0.25 * c.upper).toFixed(3) }));
    geo.upperFolds.forEach((cv, k) => out.push(el('g', { id: `${id}-compress-upper-${k}` }, stroke(`M${P(cv.p0)}C${P(cv.p1)} ${P(cv.p2)} ${P(cv.p3)}`, k, c.upper))));
  }
  return out;
}

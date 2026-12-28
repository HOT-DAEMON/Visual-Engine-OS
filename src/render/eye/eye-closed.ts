import { dominantColor } from '../../materials';
import { closedCurve, closedFrame, closedParts, closedPolyline } from '../../geometry/eye/closed';
import { inkPath } from '../../geometry/eye/envelope-ink';
import type { OpeningGeometry } from '../../geometry/eye/opening';
import { el, num, urlRef } from '../../core/svg';
import { gradientStop } from '../../materials';
import { renderLashGroup } from './lashes-render';
import type { EyeSpec } from '../../schema';
import type { Vec } from '../../geometry/eye/primitives';

/**
 * ŒIL FERMÉ (passe 53, `lids.closed`) : bombement du globe sous la paupière, pli, ligne de fermeture effilée et cils du haut qui retombent.
 * Aucun aplat de peau : seules des ombres et lumières translucides, donc aucun raccord de teinte possible avec le visage. Le globe, l'iris, la pupille et
 * les reflets ne sont pas dessinés. Cils, liner, aile et encre tracée sont CEUX de l'œil, transportés sur la ligne fermée (leur forme est conservée).
 */
export const CLOSED53_LINE = {
  /** Épaisseur du ruban de fermeture : part fixe puis ventre, en épaisseurs de paupière. */
  base: 0.3,
  belly: 1.05,
  /** Hauteur du pli au-dessus de la ligne, en fraction de la hauteur ouverte, ajoutée à `lids.crease.height`. */
  creaseRise: 0.34,
} as const;

const xy = (p: Vec): string => `${num(p.x)} ${num(p.y)}`;

export function renderClosedEye(eye: EyeSpec, g: OpeningGeometry): { defs: string[]; markup: string[] } {
  const state = eye.lids.closed;
  const defs: string[] = [];
  if (!state) return { defs, markup: [] };
  const curve = closedCurve(g, state.mood);
  const h = g.hEff;
  const color = dominantColor(eye.lids.material.base);
  const th = eye.lids.thickness * eye.shape.height;
  const pts = closedPolyline(curve);
  const out: string[] = [];
  const arc = (dy: number, k: number): string => `M${xy({ x: curve.p0.x, y: curve.p0.y + dy * 0.25 })}C${xy({ x: curve.c1.x, y: curve.c1.y * k + dy })} ${xy({ x: curve.c2.x, y: curve.c2.y * k + dy })} ${xy({ x: curve.p3.x, y: curve.p3.y + dy * 0.25 })}`;
  // Bombement du globe sous la paupière : lumière au sommet, ombre sous la ligne.
  const cx = (curve.p0.x + curve.p3.x) / 2, top = Math.min(...pts.map((p) => p.y)), bot = Math.max(...pts.map((p) => p.y));
  const soft = (id: string, col: string, op: number, y: number, rx: number, ry: number): void => {
    defs.push(el('radialGradient', { id: `${eye.id}-${id}` }, [gradientStop(0, col, op), gradientStop(1, col, 0)]));
    out.push(el('ellipse', { cx: num(cx), cy: num(y), rx: num(rx), ry: num(ry), fill: urlRef(`${eye.id}-${id}`) }));
  };
  soft('dome', '#ffffff', 0.2, top - h * 0.14, g.w * 0.42, h * 0.3);
  soft('under', '#3a1c18', 0.22, bot + h * 0.1, g.w * 0.46, h * 0.17);
  const paint = eye.lids.paint;
  if (paint?.halo) soft('fard', paint.halo, paint.haloStrength, top - h * 0.04, g.w * (0.42 + 0.14 * paint.spread), h * (0.22 + 0.2 * paint.spread));
  // Pli de la paupière haute, au-dessus de la ligne.
  if (eye.lids.crease.height > 0) {
    const rise = -h * (CLOSED53_LINE.creaseRise + eye.lids.crease.height * 0.5);
    out.push(el('path', { d: arc(rise, state.mood === 'smile' ? 1 : 0.45), fill: 'none', stroke: color, 'stroke-opacity': num(0.18 + 0.3 * eye.lids.crease.depth), 'stroke-width': num(th * 0.22), 'stroke-linecap': 'round' }));
  }
  // Le dessin des paupières de CET œil, transporté sur la ligne (geometry/eye/closed.ts).
  const parts = closedParts(eye, g, state.mood);
  const lashColor = eye.lashes.upper.material ? dominantColor(eye.lashes.upper.material.base) : color;
  const n = 24;
  const edge = (side: 1 | -1): string[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, f = closedFrame(curve, t);
    const w = th * (parts.traced.length ? 0.35 : CLOSED53_LINE.base + CLOSED53_LINE.belly * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.05)) ** 0.8 * (0.55 + 0.45 * t));
    return xy({ x: f.pos.x + f.N.x * w * 0.5 * side, y: f.pos.y + f.N.y * w * 0.5 * side });
  });
  out.push(el('path', { id: `${eye.id}-shut-line`, d: `M${edge(1).join('L')}L${edge(-1).reverse().join('L')}Z`, fill: color }));
  if (parts.rim) out.push(el('path', { id: `${eye.id}-shut-rim`, d: inkPath([parts.rim]), fill: lashColor, 'fill-opacity': eye.lashes.upper.opacity }));
  if (parts.traced.length) out.push(el('path', { id: `${eye.id}-shut-ink`, d: inkPath(parts.traced), fill: lashColor, 'fill-rule': 'evenodd', 'fill-opacity': eye.lashes.upper.opacity }));
  if (parts.liner) out.push(el('path', { id: `${eye.id}-shut-liner`, d: inkPath([parts.liner]), fill: eye.lids.liner!.color ?? color, 'fill-opacity': eye.lids.liner!.opacity }));
  if (parts.wing) out.push(el('path', { id: `${eye.id}-shut-wing`, d: inkPath([parts.wing]), fill: color }));
  const light = { x: -0.5, y: -0.85 };
  if (parts.upper.length) out.push(el('g', { id: `${eye.id}-shut-lashes` }, renderLashGroup(parts.upper, lashColor, eye.lashes.upper.opacity, eye.lashes.upper.gloss, light)));
  if (parts.lower.length) out.push(el('g', { id: `${eye.id}-shut-lashes-low` }, renderLashGroup(parts.lower, eye.lashes.lower.material ? dominantColor(eye.lashes.lower.material.base) : color, eye.lashes.lower.opacity * 0.8, eye.lashes.lower.gloss, light)));
  // Paupières serrées : deux plis de compression à l'angle externe.
  if (state.mood === 'tight') {
    for (const [dy, len] of [[-0.2, 0.16], [0.18, 0.13]] as const) {
      const a = { x: curve.p3.x + g.s * g.w * 0.035, y: curve.p3.y + dy * h * 0.35 };
      out.push(el('path', { d: `M${xy(a)}Q${xy({ x: a.x + g.s * g.w * len * 0.5, y: a.y + dy * h * 0.18 })} ${xy({ x: a.x + g.s * g.w * len, y: a.y + dy * h * 0.55 })}`, fill: 'none', stroke: color, 'stroke-opacity': 0.55, 'stroke-width': num(th * 0.2), 'stroke-linecap': 'round' }));
    }
  }
  return { defs, markup: out };
}

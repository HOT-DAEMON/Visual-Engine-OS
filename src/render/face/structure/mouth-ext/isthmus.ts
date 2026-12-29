import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { IsthmusGeo } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import type { Poly } from '../../../../face/poly';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';

/** Isthme du gosier en aplats et traits, découpé par la cavité : paroi, arcs postérieurs, voile et arcs antérieurs (bord éclairé), amygdales, luette. */
export function renderIsthmus(c: StructureCtx, I: IsthmusGeo, cavity: Poly, dark: string): { defs: string[]; markup: string[] } {
  const { u, ra, detail } = c, clip = `${c.id}-isthmus`, grad = `${c.id}-fauces`;
  const flesh = mix('#b4545c', ra.shadow, 0.2), deep = mix(flesh, dark, 0.45);
  const defs = [el('clipPath', { id: clip }, [el('path', { d: polyD(cavity) })]), el('linearGradient', { id: grad, x1: 0, y1: 0, x2: 0, y2: 1 }, [stop(0, mix(flesh, ra.light, 0.14), 1), stop(1, mix(flesh, dark, 0.6), 1)])];
  const out: string[] = [], line = (pts: readonly { x: number; y: number }[], col: string, w: number, o: number): string => el('path', { d: lineD([...pts]), fill: 'none', stroke: col, 'stroke-width': w * u, 'stroke-opacity': o, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  if (I.presence > 0) {
    out.push(blobEl(c, I.wall, mix('#8c323c', dark, 0.25), 0.75 * I.presence, 3 * u));
    out.push(el('path', { d: polyD(I.back), fill: deep, 'fill-opacity': I.presence }));
    out.push(line(I.rimBack, mix(flesh, ra.light, 0.25), 0.7, 0.5 * I.presence * detail));
  }
  for (const t of I.tonsils) {
    out.push(blobEl(c, t, mix('#c4626c', ra.shadow, 0.15), 0.95, 0.4 * u));
    for (const [dx, dy] of [[-0.25, -0.3], [0.2, 0.15], [-0.1, 0.45]] as const) out.push(el('ellipse', { cx: t.c.x + dx * t.rx, cy: t.c.y + dy * t.ry, rx: 0.12 * t.rx, ry: 0.09 * t.ry, fill: deep, 'fill-opacity': 0.7 * detail }));
  }
  if (I.presence > 0) {
    out.push(el('path', { d: polyD(I.velum), fill: urlRef(grad), 'fill-opacity': I.presence }));
    out.push(el('path', { d: polyD(I.front), fill: urlRef(grad), 'fill-opacity': I.presence }));
    out.push(line(I.rim, mix(flesh, '#ffd9d0', 0.55), 1.1, 0.85 * I.presence), line(I.rim.map((q) => ({ x: q.x, y: q.y + 1.3 * u })), dark, 0.9, 0.45 * I.presence));
  }
  out.push(el('path', { d: polyD(I.uvula), fill: mix(flesh, ra.light, 0.12) }), el('path', { d: polyD(I.uvula), fill: 'none', stroke: deep, 'stroke-width': 0.5 * u, 'stroke-linejoin': 'round' }));
  return { defs, markup: [el('g', { 'clip-path': urlRef(clip) }, out)] };
}

import { el, num } from '../../core/svg';
import { ornamentShapes } from '../../geometry/eye/ornament';
import type { OrnamentSpec } from '../../schema/eye-ornament';

/** Peinture des ORNEMENTS autour de (`cx`, `cy`), d'unité (`rx`, `ry`). `seed` distingue les couches. */
export function renderOrnaments(list: readonly OrnamentSpec[], cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const out: string[] = [];
  list.forEach((o, k) => {
    const shapes = ornamentShapes(o, seed + k * 4099);
    const d = (pts: readonly { x: number; y: number }[], grow = 1): string => {
      const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length, my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      return `M${pts.map((p) => `${num(cx + (mx + (p.x - mx) * grow) * rx)},${num(cy + (my + (p.y - my) * grow) * ry)}`).join('L')}Z`;
    };
    for (const col of new Set(shapes.map((s) => s.color))) {
      const set = shapes.filter((s) => s.color === col);
      if (o.glow > 0) for (const [grow, op] of [[1.9, 0.14], [1.4, 0.24]] as const) out.push(el('path', { d: set.map((s) => d(s.pts, grow)).join(''), fill: col, 'fill-opacity': +(op * o.glow * o.opacity).toFixed(3) }));
      if (o.fill) out.push(el('path', { d: set.map((s) => d(s.pts)).join(''), fill: col, 'fill-opacity': o.opacity }));
    }
    if (o.stroke || !o.fill) {
      const w = o.strokeWidth * rx;
      out.push(el('path', {
        d: shapes.map((s) => d(s.pts)).join(''), fill: 'none', stroke: o.stroke ?? shapes[0]!.color, 'stroke-width': num(w), 'stroke-opacity': o.opacity, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
        ...(o.continuity < 1 ? { 'stroke-dasharray': `${num(w * 1.5 + rx * 0.12 * o.continuity)} ${num(w * 1.5 + rx * 0.2 * (1 - o.continuity))}` } : {}),
      }));
    }
  });
  return out.length ? el('g', {}, out) : '';
}

import { el } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { SalivaGeo } from '../../../../face/mouth/ext';
import { blobEl, type StructureCtx } from '../kit';

/**
 * Salive en vectoriel : l'eau se lit par ses CONTRASTES — corps presque transparent, liseré clair, petit éclat net du côté de la lumière,
 * ombre fine dessous. Peinte après les lèvres ; les filaments passent devant les dents.
 */
export function renderSaliva(c: StructureCtx, S: SalivaGeo, dark: string): string[] {
  const { u, I, dir, detail } = c, water = c.p.mouth.saliva.tint, sharp = c.p.mouth.saliva.glint.sharpness, out: string[] = [];
  const glint = (x: number, y: number, r: number, o: number): string => el('circle', { cx: x + dir.x * 0.35 * r, cy: y - 0.35 * r, r: Math.max(0.25 * u, 0.3 * r), fill: '#ffffff', 'fill-opacity': Math.min(1, o * I) });
  const drop = (x: number, y: number, r: number, k = 1): void => {
    out.push(el('ellipse', { cx: x, cy: y + 0.35 * r, rx: 0.95 * r, ry: 1.05 * r * k, fill: dark, 'fill-opacity': 0.22 }));
    out.push(el('ellipse', { cx: x, cy: y, rx: 0.9 * r, ry: r * k, fill: water, 'fill-opacity': 0.2, stroke: '#ffffff', 'stroke-width': 0.3 * u, 'stroke-opacity': 0.45 }), glint(x, y, r, 0.8));
  };
  if (S.pool) out.push(el('path', { d: polyD(S.pool), fill: water, 'fill-opacity': 0.3, stroke: '#ffffff', 'stroke-width': 0.45 * u, 'stroke-opacity': 0.6 }));
  for (const f of S.film) out.push(blobEl(c, f, '#ffffff', Math.min(0.5, 0.3 * S.opacity * I * detail), (0.9 - 0.9 * sharp) * u));
  for (const g of S.glints) out.push(blobEl(c, g, '#ffffff', Math.min(0.9, 0.75 * S.opacity * I), (1.2 - 1.2 * sharp) * u));
  for (const s of S.strings) {
    const path = (a: { x: number; y: number }, m: { x: number; y: number }, b: { x: number; y: number }): string => `M${a.x.toFixed(2)} ${a.y.toFixed(2)}Q${m.x.toFixed(2)} ${m.y.toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
    const wire = (d: string): void => { out.push(el('path', { d, fill: 'none', stroke: water, 'stroke-width': s.width, 'stroke-opacity': 0.6, 'stroke-linecap': 'round' }), el('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': Math.max(0.3 * u, 0.35 * s.width), 'stroke-opacity': 0.9, 'stroke-linecap': 'round' })); };
    if (s.broken) {
      for (const [from, k] of [[s.a, 0.3], [s.b, -0.2]] as const) { const end = { x: from.x + (s.mid.x - from.x) * 0.3, y: from.y + (s.b.y - s.a.y) * k }; wire(path(from, from, end)); drop(end.x, end.y, 1.3 * s.width + 0.4 * u, 1.3); }
    } else { wire(path(s.a, s.mid, s.b)); drop(s.mid.x, (s.a.y + 2 * s.mid.y + s.b.y) / 4, 1.1 * s.width, 1.4); }
  }
  for (const d of S.drops) drop(d.c.x, d.c.y, d.r);
  if (S.drip) {
    const { from, end, width, bead } = S.drip;
    const d = `M${from.x.toFixed(2)} ${from.y.toFixed(2)}C${(from.x + 2 * u).toFixed(2)} ${(from.y + 0.35 * (end.y - from.y)).toFixed(2)} ${(end.x - 1.5 * u).toFixed(2)} ${(from.y + 0.7 * (end.y - from.y)).toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    out.push(el('path', { d, fill: 'none', stroke: dark, 'stroke-width': width * 1.6, 'stroke-opacity': 0.16, 'stroke-linecap': 'round' }), el('path', { d, fill: 'none', stroke: water, 'stroke-width': width, 'stroke-opacity': 0.55, 'stroke-linecap': 'round' }), el('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': Math.max(0.3 * u, 0.3 * width), 'stroke-opacity': 0.85, 'stroke-linecap': 'round' }));
    drop(end.x, end.y, bead, 1.35);
  }
  return out;
}

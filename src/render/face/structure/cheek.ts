import { el } from '../../../core/svg';
import { mix } from '../../../core/color';
import type { CheekGeo } from '../../../face/mouth/cheek';
import { lineD } from '../soft';
import { blobEl, litSide, type StructureCtx } from './kit';

/** Peinture des volumes de joue et de menton : uniquement des ombres et des lumières douces, la peau garde sa teinte. */
export function renderCheek(c: StructureCtx, g: CheekGeo): string[] {
  const { u, ra, p } = c, out: string[] = [];
  const shade = mix(ra.shadow, '#7a3a34', 0.35), light = ra.light;
  for (const a of g.apples) {
    const k = a.weight * (litSide(c, a.side) ? 1 : 0.6);
    out.push(blobEl(c, { c: { x: a.c.x, y: a.c.y - a.ry * 0.25 }, rx: a.rx * 0.8, ry: a.ry * 0.6, rotDeg: a.rot }, light, 0.26 * k * c.I, 7 * u));
    out.push(blobEl(c, { c: { x: a.c.x - a.side * a.rx * 0.1, y: a.c.y + a.ry * 1.05 }, rx: a.rx * 0.85, ry: a.ry * 0.32, rotDeg: a.rot }, shade, 0.17 * a.weight, 5 * u));
  }
  for (const d of g.dimples) {
    // Une fossette est discrète au repos et se creuse au sourire.
    const k = 0.25 + 0.75 * ((d[0] as { x: number }).x < 0 ? g.lift.left : g.lift.right);
    out.push(c.kit.stroke(lineD(d), shade, 2.6 * u, 0.55 * k * p.mouth.cheek.dimple, 1.1 * u));
    out.push(c.kit.stroke(lineD(d.map((q) => ({ x: q.x + c.dir.x * 2.4 * u, y: q.y }))), light, 1.6 * u, 0.3 * k * p.mouth.cheek.dimple, 1 * u));
  }
  const k = p.mouth.cheek.chin;
  if (g.chin.length) {
    // La masse d'abord (le menton remonte et se bombe sous un sillon), les fossettes ensuite.
    const xs = g.chin.map((s) => s.c.x), ys = g.chin.map((s) => s.c.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, rx = (Math.max(...xs) - Math.min(...xs)) / 2, top = Math.min(...ys), h = Math.max(...ys) - top;
    out.push(blobEl(c, { c: { x: cx, y: top - 3 * u }, rx: rx * 1.15, ry: 3 * u, rotDeg: 0 }, shade, 0.3 * k, 3 * u));
    out.push(blobEl(c, { c: { x: cx + c.dir.x * 4 * u, y: top + h * 0.55 }, rx: rx * 0.95, ry: h * 0.75, rotDeg: 0 }, light, 0.14 * k * c.I, 7 * u));
  }
  for (const s of g.chin) {
    out.push(blobEl(c, { c: s.c, rx: s.rx, ry: s.ry, rotDeg: s.rot }, shade, 0.2 * k, 2.2 * u));
    out.push(blobEl(c, { c: { x: s.c.x + c.dir.x * u, y: s.c.y + 1.8 * s.ry }, rx: s.rx, ry: s.ry, rotDeg: s.rot }, light, 0.15 * k * c.I, 2.2 * u));
  }
  return out.filter((s) => s !== '');
}
export const cheekGroup = (parts: string[]): string[] => (parts.length ? [el('g', {}, parts)] : []);

import { mulberry32 } from '../../../../core/prng';
import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import type { Vec } from '../../../../geometry/eye/primitives';
import type { Poly } from '../../../../face/poly';
import { dryWeight, surfaceActive } from '../../../../face/mouth/ext/surface-plan';
import { gradientStop as stop } from '../../../../materials';
import type { StructureCtx } from '../kit';

/**
 * Surface des lèvres : grain, sécheresse (voile mat + gerçures), microrelief. Tout est confiné à la lèvre par un clipPath et déterministe (graine) ; la
 * couleur de base n'est jamais modifiée (le voile est un calque semi-transparent, pas un changement de pigment). Les éléments restent sous 0,6 px de rayon :
 * ils se lisent comme une TEXTURE, pas comme des taches. Le nombre d'éléments est borné (≤ 420 par lèvre) pour le coût de rendu.
 */
export function renderSurface(c: StructureCtx, lips: readonly { poly: Poly; color: string; upper: boolean }[], halfWidth: number): { defs: string[]; markup: string[] } {
  const S = c.p.mouth.finish.surface, defs: string[] = [], markup: string[] = [];
  if (!surfaceActive(S)) return { defs, markup };
  const { u, detail, dir, I, ra } = c;
  for (const lip of lips) {
    const xs = lip.poly.map((q) => q.x), ys = lip.poly.map((q) => q.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (!(x1 > x0 && y1 > y0)) continue;
    const id = `${c.id}-sf-${lip.upper ? 'up' : 'lo'}`, rnd = mulberry32((S.seed ^ (lip.upper ? 0x51 : 0xa7)) >>> 0), g: string[] = [];
    defs.push(el('clipPath', { id }, [el('path', { d: polyD(lip.poly) })]));
    const inside = (): Vec => ({ x: x0 + (x1 - x0) * rnd(), y: y0 + (y1 - y0) * rnd() });
    const u01 = (q: Vec): number => (q.x / Math.max(1e-6, halfWidth));
    const light = mix(lip.color, '#ffffff', 0.4), shade = mix(lip.color, ra.shadow, 0.45);
    // Grain : petits points clairs et sombres alternés.
    const nG = Math.min(420, Math.round(S.grain * 380));
    for (let k = 0; k < nG; k++) {
      const q = inside(), r = (0.22 + 0.34 * rnd()) * u, lit = rnd() < 0.5;
      g.push(el('ellipse', { cx: q.x, cy: q.y, rx: r, ry: r * (0.7 + 0.5 * rnd()), fill: lit ? light : shade, 'fill-opacity': (lit ? 0.2 : 0.26) * (0.5 + 0.5 * S.grain) * detail }));
    }
    // Microrelief : paires clair/sombre décalées le long de la lumière (le relief se lit par son éclairage).
    const nM = Math.min(300, Math.round(S.micro * 260));
    for (let k = 0; k < nM; k++) {
      const q = inside(), w = (0.5 + 0.8 * rnd()) * u, h = 0.18 * u + 0.1 * u * rnd(), o = 0.35 * u;
      g.push(el('ellipse', { cx: q.x - dir.x * o, cy: q.y + 0.3 * o, rx: w, ry: h, fill: shade, 'fill-opacity': 0.2 * S.micro * detail }));
      g.push(el('ellipse', { cx: q.x + dir.x * o, cy: q.y - 0.3 * o, rx: w, ry: h, fill: light, 'fill-opacity': 0.22 * S.micro * I * detail }));
    }
    // Sécheresse : voile mat (plus fort là où `dryZone` le concentre) + gerçures fines presque verticales.
    if (S.dryness > 0) {
      const gid = `${id}-dry`, zone = S.dryZone, pale = mix(lip.color, '#eadccf', 0.55);
      const edge = Math.min(0.5, 0.42 * S.dryness * dryWeight(1, zone)), mid = Math.min(0.5, 0.42 * S.dryness * dryWeight(0, zone));
      defs.push(el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: -halfWidth, y1: 0, x2: halfWidth, y2: 0 }, [stop(0, pale, edge), stop(0.5, pale, mid), stop(1, pale, edge)]));
      g.push(el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: urlRef(gid) }));
      const nC = Math.round(2 + 16 * S.dryness);
      for (let k = 0; k < nC; k++) {
        const q = inside(), w = dryWeight(u01(q), zone);
        if (rnd() > w) continue;
        const len = (y1 - y0) * (0.25 + 0.5 * rnd()), sx = (rnd() - 0.5) * 1.2 * u;
        g.push(el('path', { d: `M${q.x.toFixed(2)} ${q.y.toFixed(2)} L${(q.x + sx).toFixed(2)} ${(q.y + len * 0.5).toFixed(2)} L${(q.x - 0.3 * sx).toFixed(2)} ${(q.y + len).toFixed(2)}`, fill: 'none', stroke: mix(lip.color, '#fbefe4', 0.7), 'stroke-width': (0.26 + 0.2 * rnd()) * u, 'stroke-opacity': 0.5 * S.dryness * detail, 'stroke-linecap': 'round' }));
      }
    }
    if (g.length) markup.push(el('g', { 'clip-path': urlRef(id) }, g));
  }
  return { defs, markup };
}

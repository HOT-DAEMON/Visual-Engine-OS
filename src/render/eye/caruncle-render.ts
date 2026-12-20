import { darken, lighten } from '../../core/color';
import { el, num, urlRef } from '../../core/svg';
import { caruncleFreeEdge, type CaruncleBody } from '../../geometry/eye/caruncle-body';
import { gradientStop as stop } from '../../materials';
import { P, smoothThrough } from './helpers';

/**
 * CARONCULE LACRYMALE (passe 40) : monticule charnu adossé au canthus interne, lu comme un volume et non comme un disque. Le groupe `inner` est déjà clippé par l'ouverture : la
 * demi-ellipse (`caruncleBodyOf`) y devient un coin rempli à bout arrondi. Couches :
 *  1. teinte le long de l'axe : sombre au creux du lac (côté nez, ombre des deux bords libres qui se rejoignent), nette au milieu, claire vers le bout libre ;
 *  2. ombre portée de la paupière supérieure sur le tiers haut, éclat de peau humide sur le bord bas (le lac retient la lumière) — `shaded` / `reference` seulement ;
 *  3. deux lobules clairs (surface granuleuse de la caroncule) ;
 *  4. sillon (ligne d'ombre) sur le bout libre, qui la sépare de la plica ; en fini plat, ce sillon est le seul trait ;
 *  5. `relief` (EYE-02C, inchangé dans son sens) : liseré à la base, modelé d'ombre côté opposé à la lumière, reflet humide côté lumière.
 */
export interface CaruncleRenderIn {
  readonly id: string;
  readonly body: CaruncleBody;
  readonly color: string;
  /** `canthi.inner.relief` (0–1). */
  readonly relief: number;
  readonly flat: boolean;
  /** Demi-vecteur lumière en repère écran (`halfVectorXY(L)`) : où tombe le reflet humide. */
  readonly half: { readonly x: number; readonly y: number };
}

export function renderCaruncle(i: CaruncleRenderIn): { defs: string[]; nodes: string[] } {
  const out = drawCaruncle(i);
  if (i.body.tiltDeg === 0) return out;
  // Passe 47 : inclinaison autour du centre du corps ; le groupe `inner` (clip de l'ouverture) enveloppe déjà ce groupe, la découpe par les paupières reste celle du dessin.
  const a = i.body.tiltDeg * i.body.dir;
  return { defs: out.defs, nodes: [el('g', { id: `${i.id}-caruncle-tilt`, transform: `rotate(${+a.toFixed(3)} ${num(i.body.x0)} ${num(i.body.cy)})` }, out.nodes)] };
}

function drawCaruncle(i0: CaruncleRenderIn): { defs: string[]; nodes: string[] } {
  // la lumière est donnée en repère écran : dans le groupe incliné on la ramène dans le repère du corps (rotation inverse)
  const ar = (-i0.body.tiltDeg * i0.body.dir * Math.PI) / 180; const i: CaruncleRenderIn = i0.body.tiltDeg === 0 ? i0 : { ...i0, half: { x: i0.half.x * Math.cos(ar) - i0.half.y * Math.sin(ar), y: i0.half.x * Math.sin(ar) + i0.half.y * Math.cos(ar) } };
  const { body: b, color: col, id } = i; const s = b.dir; const rl = i.relief; const defs: string[] = []; const nodes: string[] = [];
  const xEnd = b.x0 + s * b.length;
  const shape = { cx: b.x0, cy: b.cy, rx: b.length, ry: b.ry };
  if (i.flat) {
    nodes.push(el('ellipse', { ...shape, fill: col }));
  } else {
    defs.push(el('linearGradient', { id: `${id}-car-axis`, gradientUnits: 'userSpaceOnUse', x1: b.x0, y1: b.cy, x2: xEnd, y2: b.cy }, [
      stop(0, darken(col, 0.42)), stop(0.28, darken(col, 0.12)), stop(0.5, col), stop(0.75, lighten(col, 0.16)), stop(1, lighten(col, 0.04)),
    ]));
    defs.push(el('linearGradient', { id: `${id}-car-lid`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: b.cy - b.ry, x2: 0, y2: b.cy + b.ry }, [
      stop(0, darken(col, 0.55), 0.5), stop(0.38, darken(col, 0.4), 0), stop(0.78, lighten(col, 0.3), 0), stop(1, lighten(col, 0.4), 0.35),
    ]));
    nodes.push(el('ellipse', { id: `${id}-caruncle`, ...shape, fill: urlRef(`${id}-car-axis`) }));
    nodes.push(el('ellipse', { ...shape, fill: urlRef(`${id}-car-lid`) }));
    const lobe = (t: number, dy: number, a: number): string => el('ellipse', { cx: b.x0 + s * b.length * t, cy: b.cy + b.ry * dy, rx: b.length * 0.17, ry: b.ry * 0.2, fill: lighten(col, 0.34), 'fill-opacity': +(a * (0.7 + 0.5 * rl)).toFixed(3) });
    nodes.push(lobe(0.52, -0.22, 0.28), lobe(0.74, 0.16, 0.22));
  }
  // sillon avec la plica : arc du bout libre (la plica est accolée à lui, côté globe)
  const edge = caruncleFreeEdge(b);
  nodes.push(el('path', { d: `M${P(edge[0]!)}${smoothThrough(edge)}`, fill: 'none', stroke: darken(col, 0.5), 'stroke-width': +(b.ry * (i.flat ? 0.08 : 0.07)).toFixed(3), 'stroke-opacity': +(i.flat ? 0.55 : 0.3 + 0.3 * rl).toFixed(3), 'stroke-linecap': 'round' }));
  if (!i.flat) {
    // reflet humide : petite lentille claire sur le bout libre, côté source ; plus marquée avec `relief`
    nodes.push(el('ellipse', { cx: num(b.x0 + s * b.length * 0.6 + i.half.x * b.length * 0.1), cy: num(b.cy - b.ry * 0.36 + i.half.y * b.ry * 0.1), rx: num(b.length * 0.3), ry: num(b.ry * 0.26), fill: '#ffffff', 'fill-opacity': +(0.3 + 0.6 * rl).toFixed(3) }));
  }
  if (rl > 0 && !i.flat) {
    nodes.push(
      el('ellipse', { ...shape, fill: 'none', stroke: darken(col, 0.45), 'stroke-width': +(b.ry * 0.14).toFixed(3), 'stroke-opacity': +(0.45 * rl).toFixed(3) }),
      el('ellipse', { cx: num(b.x0 + s * b.length * 0.5 - i.half.x * b.length * 0.3), cy: num(b.cy - i.half.y * b.ry * 0.3), rx: num(b.length * 0.5), ry: num(b.ry * 0.62), fill: darken(col, 0.4), 'fill-opacity': +(0.3 * rl).toFixed(3) }),
    );
  }
  return { defs, nodes };
}

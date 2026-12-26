import { cubicAt, type OpeningGeometry, type Vec } from '../../geometry/eye';
import { darken, mix } from '../../core/color';
import { el, num, urlRef } from '../../core/svg';
import type { EyeSpec } from '../../schema';
import { openingPath, smoothClosed } from './helpers';

/** HABILLAGE COLORÉ (`lids.paint`, passe 52) : fard autour des paupières et ombre portée teintée. Aucun filtre ni mode de fusion (liste blanche SVG). */

/** Silhouette du fard à l'échelle `k` : bande au-dessus du bord haut, pointe au-delà du canthus externe, fin liseré sous le bord bas. */
function haloPolygon(g: OpeningGeometry, spread: number, k: number): Vec[] {
  const N = 24; const side = Math.sign(g.po.x - g.pi.x) || 1; const reach = (0.55 + 0.9 * spread) * k;
  const edge = (a: Vec, b: Vec, c: Vec, d: Vec, out: 1 | -1, depth: (t: number) => number): Vec[] => Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N; const p = cubicAt(a, b, c, d, t); const q = cubicAt(a, b, c, d, Math.min(1, t + 0.01)), r = cubicAt(a, b, c, d, Math.max(0, t - 0.01));
    const len = Math.hypot(q.x - r.x, q.y - r.y) || 1; const h = depth(t) * g.hEff * reach;
    return { x: p.x + (out * side * (q.y - r.y) * h) / len, y: p.y - (out * side * (q.x - r.x) * h) / len };
  });
  const upper = edge(g.pi, g.u1, g.u2, g.po, 1, (t) => 0.04 + 0.34 * Math.sin(Math.PI * Math.min(1, 0.9 * t + 0.04)));
  const lower = edge(g.po, g.l1, g.l2, g.pi, 1, (t) => 0.03 + 0.11 * Math.sin(Math.PI * t));
  const tail = { x: g.po.x + side * g.w * 0.26 * reach, y: g.po.y - g.hEff * 0.16 * reach };
  return [...upper, tail, ...lower.slice(0, -1)];
}

/** Fard : quatre aplats emboîtés, de plus en plus denses vers la paupière (dégradé par paliers comme le pigment posé des réfs 33 / 36a), dessinés SOUS la sclère. */
export function lidHalo(eye: EyeSpec, g: OpeningGeometry, id: string): string[] {
  const p = eye.lids.paint; if (!p?.halo || p.haloStrength <= 0) return [];
  const rings = ([[1, 0.24], [0.76, 0.34], [0.52, 0.48], [0.3, 0.62]] as const).map(([k, a]) => el('path', { d: smoothClosed(haloPolygon(g, p.spread, k)), fill: p.halo!, 'fill-opacity': +(p.haloStrength * a).toFixed(3) }));
  return [el('g', { id: `${id}-paint-halo` }, rings)];
}

/** Part de l'ombre de la tête dans l'ombre teintée d'un visage. */
export const CAST_HEAD_SHARE = 0.2;
/** Profondeur de l'ombre teintée (fraction de la hauteur d'ouverture), mesurée sur la réf. 14. */
export const CAST_DEPTH = 0.24;
/**
 * Ombre teintée : croissant à bord dur sous le bord haut. `sclera` = couleur mesurée, opaque (sur la sclère, avant l'iris) ;
 * `iris` = la même teinte assombrie en voile, découpée sur le disque de l'iris (après l'iris) : la fusion « produit » sans `mix-blend-mode`.
 */
export function castShade(eye: EyeSpec, g: OpeningGeometry, id: string, iris: { cx: number; cy: number; rx: number; ry: number }, levers = 0): { defs: string[]; under: string[]; over: string[] } {
  const own = eye.lids.paint?.cast; if (!own) return { defs: [], under: [], over: [] };
  // Sur un visage, l'ombre de la référence s'ACCORDE à l'ombre de la tête (`appearance.light.shadow`, passes 38 / 39) sans s'y substituer ; hors visage, couleur mesurée pure.
  const head = eye.appearance?.light?.shadow; const c = head ? mix(own, head, CAST_HEAD_SHARE) : own;
  const m = Math.max(g.bbox.w, g.bbox.h) * 0.3; const b = g.bbox;
  const outer = `M${num(b.x - m)} ${num(b.y - m)}H${num(b.x + b.w + m)}V${num(b.y + b.h + m)}H${num(b.x - m)}Z`;
  const d = outer + openingPath(g, 0, g.hEff * CAST_DEPTH * (1 + 0.5 * levers));
  const clip = `${id}-cast-iris`;
  return {
    defs: [el('clipPath', { id: clip }, [el('ellipse', { cx: iris.cx, cy: iris.cy, rx: iris.rx, ry: iris.ry })])],
    under: [el('path', { id: `${id}-paint-cast`, d, 'fill-rule': 'evenodd', fill: c })],
    over: [el('g', { 'clip-path': urlRef(clip) }, [el('path', { d, 'fill-rule': 'evenodd', fill: head ? darken(head, 0.25) : darken(own, 0.6), 'fill-opacity': 0.42 })])],
  };
}

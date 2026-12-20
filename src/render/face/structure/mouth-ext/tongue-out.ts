import { mulberry32 } from '../../../../core/prng';
import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import { inPoly, type Poly } from '../../../../face/poly';
import { resolveVis, type TongueContact, type TongueOut } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';

/**
 * Langue SORTIE : peinte APRÈS la lèvre inférieure (elle passe par-dessus) et avant la lèvre supérieure. Ombre portée sur la lèvre et sur le menton
 * (côté opposé à la lumière), dégradé racine → pointe (la racine, dans la bouche, est plus sombre), sillon médian qui s'échancre à la pointe,
 * bords éclairés côté lumière, papilles, reflet d'humidité.
 */
export function renderTongueOut(c: StructureCtx, o: TongueOut, dark: string, upperTeeth: readonly Poly[]): { defs: string[]; markup: string[] } {
  const { p, ra, I, u, detail, dir } = c, O = p.mouth.oral, T = O.tongue, V = resolveVis(O.vis.tongue);
  const tc = T.color ?? '#c25c6a', id = `${c.id}-tongue-out`, defs: string[] = [], out: string[] = [];
  const ys = o.body.map((q) => q.y), y1 = Math.min(...ys), y2 = Math.max(...ys);
  const k = o.amount * V.light * V.amp * detail;
  out.push(blobEl(c, { ...o.shadowOnLip, c: { x: o.shadowOnLip.c.x - dir.x * 0.5 * u, y: o.shadowOnLip.c.y } }, ra.shadow, Math.min(0.5, 0.42 * k), 1.2 * u));
  out.push(blobEl(c, { ...o.shadowOnChin, c: { x: o.shadowOnChin.c.x - dir.x * 1.4 * u, y: o.shadowOnChin.c.y + 0.6 * u } }, ra.shadow, Math.min(0.5, 0.4 * k * (0.5 + 0.5 * I)), 1.6 * u));
  defs.push(el('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1, x2: 0, y2 }, [stop(0, mix(tc, dark, 0.55), 1), stop(0.28, mix(tc, dark, 0.12), 1), stop(0.65, tc, 1), stop(1, mix(tc, '#ffffff', 0.1), 1)]));
  out.push(el('path', { d: polyD(o.body), fill: urlRef(id) }));
  // Modelé latéral : les bords de la langue tournent vers l'arrière, donc plus sombres ; le dos est plus clair au centre.
  const xa = Math.min(...o.body.map((q) => q.x)), xb = Math.max(...o.body.map((q) => q.x)), gx = `${id}-x`;
  defs.push(el('linearGradient', { id: gx, gradientUnits: 'userSpaceOnUse', x1: xa, y1: 0, x2: xb, y2: 0 }, [stop(0, dark, 0.42), stop(0.28, dark, 0), stop(0.72, dark, 0), stop(1, dark, 0.42)]));
  out.push(el('path', { d: polyD(o.body), fill: urlRef(gx), 'fill-opacity': Math.min(1, 0.5 + 0.5 * detail) }));
  out.push(c.kit.stroke(polyD(o.body), mix(dark, tc, 0.4), 0.7 * u, 0.55, 0.3 * u));
  if (V.light > 0) for (const b of [o.borderLeft, o.borderRight]) out.push(c.kit.stroke(lineD(b), mix(tc, ra.light, 0.5), 1.1 * u * (0.5 + T.borders), Math.min(0.55, 0.32 * T.borders * V.light * V.amp * detail * (b === o.borderLeft ? (dir.x < 0 ? 1.3 : 0.7) : (dir.x > 0 ? 1.3 : 0.7))), 0.6 * u));
  if (V.ink > 0 && o.groove.length > 1) out.push(el('path', { d: lineD(o.groove), fill: 'none', stroke: mix(dark, tc, 0.45), 'stroke-width': (0.5 + 0.9 * T.groove) * u, 'stroke-opacity': Math.min(0.8, 0.5 * T.groove * V.ink * V.amp), 'stroke-linecap': 'round' }));
  const rnd = mulberry32(0x70a1 ^ Math.round(o.tip.y * 100)), x0 = Math.min(...o.body.map((q) => q.x)), x1 = Math.max(...o.body.map((q) => q.x));
  for (let n = 0, tries = 0; n < Math.round(T.papillae * 36) && tries < 500; tries++) {
    const q = { x: x0 + (x1 - x0) * rnd(), y: y1 + (y2 - y1) * (0.1 + 0.8 * rnd()) };
    if (inPoly(o.body, q.x, q.y)) { out.push(el('ellipse', { cx: q.x, cy: q.y, rx: (0.4 + 0.5 * rnd()) * u, ry: (0.32 + 0.4 * rnd()) * u, fill: mix(tc, '#ffffff', 0.3), 'fill-opacity': 0.35 * detail })); n++; }
  }
  const mid = o.groove[Math.floor(o.groove.length * 0.6)] ?? o.tip;
  if (T.wet > 0.05 && V.light > 0) out.push(blobEl(c, { c: { x: mid.x + dir.x * 2 * u, y: mid.y }, rx: 3.8 * u, ry: 1.3 * u, rotDeg: -8 }, '#ffffff', 0.34 * T.wet * I * detail * V.light, 0.8 * u));
  // La langue sort ENTRE les arcades : les incisives supérieures restent devant. clipPath pair-impair = rectangle MOINS la silhouette des dents (la liste blanche SVG du dépôt exclut `mask`).
  const clipId = `${id}-clip`, pad = 80 * u, rect = `M${xa - pad} ${y1 - pad}H${xb + pad}V${y2 + pad}H${xa - pad}Z`;
  defs.push(el('clipPath', { id: clipId }, [el('path', { d: `${rect}${upperTeeth.map((t) => polyD(t)).join('')}`, 'clip-rule': 'evenodd' })]));
  return { defs, markup: [el('g', { 'clip-path': urlRef(clipId) }, out.filter((s) => s !== ''))] };
}

/** Contact calculé de la langue : ombre de l'arcade (ou du palais) sur la pointe, et point d'humidité à la jonction. */
export function renderTongueContact(c: StructureCtx, k: TongueContact, dark: string): string[] {
  const { u, I, detail } = c;
  return [
    blobEl(c, { c: { x: k.c.x, y: k.c.y + 0.4 * u }, rx: 3.2 * u, ry: 1.1 * u, rotDeg: 0 }, dark, Math.min(0.5, 0.4 * detail), 0.9 * u),
    blobEl(c, { c: { x: k.c.x, y: k.c.y + 1.3 * u }, rx: 1.8 * u, ry: 0.5 * u, rotDeg: 0 }, '#ffffff', Math.min(0.4, 0.26 * I * detail), 0.5 * u),
  ].filter((s) => s !== '');
}

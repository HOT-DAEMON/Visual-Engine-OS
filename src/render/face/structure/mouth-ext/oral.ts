import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import { resolveVis, type OralGeo } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';

/**
 * Palais et langue anatomiques. Le palais est un dégradé qui s'éclaircit vers l'avant (près des dents supérieures) et sombre au fond ; la langue a un corps
 * modelé (dégradé vertical, bords latéraux plus clairs, sillon médian sombre, papilles, reflet d'humidité) et une ombre de contact sur le plancher buccal.
 */
export function renderOral(c: StructureCtx, o: OralGeo, dark: string): { defs: string[]; markup: string[] } {
  const { p, ra, I, u, detail } = c;
  const O = p.mouth.oral, defs: string[] = [], out: string[] = [];
  const P = o.palate, T = o.tongue;
  if (P) {
    const V = resolveVis(O.vis.palate), id = `${c.id}-palate`;
    defs.push(el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, [stop(0, mix('#c9737e', ra.shadow, 0.3), 1), stop(1, mix(dark, '#7a2a35', 0.4), 1)]));
    out.push(el('path', { d: polyD(P.poly), fill: urlRef(id), 'fill-opacity': Math.min(1, 0.35 + 0.65 * V.geo) }));
    if (V.ink > 0) for (const r of P.rugae) out.push(el('path', { d: lineD(r), fill: 'none', stroke: mix(dark, '#a04755', 0.4), 'stroke-width': 0.5 * u, 'stroke-opacity': Math.min(0.7, 0.4 * V.ink * V.amp), 'stroke-linecap': 'round' }));
    if (P.uvula) out.push(blobEl(c, P.uvula, mix('#b85c68', dark, 0.3), 0.85 * V.geo, 0.5 * u));
  }
  if (T) {
    const V = resolveVis(O.vis.tongue), tc = O.tongue.color ?? '#c25c6a', id = `${c.id}-tongue`;
    out.push(blobEl(c, { ...T.shadow, ry: T.shadow.ry * (0.5 + O.floor) }, dark, Math.min(0.85, 0.25 + 0.6 * O.floor) * V.light, 1.2 * u));
    defs.push(el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, [stop(0, mix(tc, '#ffffff', 0.12), 1), stop(0.55, tc, 1), stop(1, mix(tc, dark, 0.5), 1)]));
    if (T.dorsum) out.push(el('path', { d: polyD(T.dorsum), fill: mix(tc, dark, 0.32) }), el('path', { d: lineD([T.dorsum[10]!, T.tip]), fill: 'none', stroke: mix(dark, tc, 0.5), 'stroke-width': 0.7 * u, 'stroke-opacity': 0.55 * V.ink }), blobEl(c, { c: { x: T.dorsum[10]!.x, y: T.dorsum[10]!.y + 3.2 * u }, rx: 5 * u, ry: 1.7 * u, rotDeg: 0 }, mix(tc, ra.light, 0.5), 0.6 * V.light, 1.2 * u));
    out.push(el('path', { d: polyD(T.body), fill: urlRef(id) }));
    if (V.light > 0) for (const b of [T.borderLeft, T.borderRight]) out.push(c.kit.stroke(lineD(b), mix(tc, ra.light, 0.5), 0.9 * u * (0.5 + O.tongue.borders), Math.min(0.6, 0.35 * O.tongue.borders * V.light * V.amp) * detail, 0.5 * u));
    if (V.ink > 0 && T.groove.length > 1) out.push(el('path', { d: lineD(T.groove), fill: 'none', stroke: mix(dark, tc, 0.45), 'stroke-width': (0.5 + 0.9 * O.tongue.groove) * u, 'stroke-opacity': Math.min(0.8, 0.5 * O.tongue.groove * V.ink * V.amp), 'stroke-linecap': 'round' }));
    for (const d of T.papillae) out.push(el('ellipse', { cx: d.c.x, cy: d.c.y, rx: d.rx, ry: d.ry, fill: mix(tc, '#ffffff', 0.3), 'fill-opacity': 0.35 * detail }));
    const mid = T.groove[Math.floor(T.groove.length * 0.55)] ?? T.tip;
    if (O.tongue.wet > 0.05 && V.light > 0) out.push(blobEl(c, { c: { x: mid.x + c.dir.x * 1.6 * u, y: mid.y }, rx: 3.4 * u, ry: 1.1 * u, rotDeg: -8 }, '#ffffff', 0.3 * O.tongue.wet * I * detail * V.light, 0.8 * u));
  }
  return { defs, markup: out.filter((s) => s !== '') };
}

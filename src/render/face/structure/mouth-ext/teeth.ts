import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import { FAMILIES, resolveVis, type Dentition, type Tooth } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import { lineD } from '../../soft';
import type { StructureCtx } from '../kit';

export const GUM = '#d4727e';
const ENAMEL = '#f6f1e7';

/**
 * Dents individuelles : émail (jaunissement, translucidité du bord libre), ombre de collet, modelé latéral (les dents éloignées de la lumière s'assombrissent),
 * contour de chaque dent, séparations dessinées. La CONTINUITÉ VISUELLE (`separation`) est un réglage graphique : elle n'altère ni l'espacement ni la géométrie.
 * Gencive : un feston par dent, peint sous les couronnes (la lèvre est peinte après et la recouvre).
 */
export function renderTeeth(c: StructureCtx, d: Dentition): { defs: string[]; gums: string[]; teeth: string[] } {
  const { p, ra, I, u, detail, dir } = c;
  const D = p.mouth.dentition, V = resolveVis(D.vis), G = resolveVis(p.mouth.oral.vis.gums);
  const defs: string[] = [], gums: string[] = [], teeth: string[] = [];
  if (!V.present) return { defs, gums, teeth };
  const enamel = D.tint.color ?? mix(ENAMEL, '#d9c27a', 0.6 * D.tint.yellowing);
  const dark = mix('#1a0709', ra.shadow, 0.2);
  const incisal = mix(enamel, '#b9cfe6', 0.4 * D.tint.translucency);
  const gum = mix(GUM, ra.shadow, 0.15);
  const side = Math.max(1, Math.floor(D.count / 2));
  const sepK = (D.separation ?? FAMILIES[D.family].separation) * V.ink * V.amp;
  for (const lower of [true, false]) {
    const arch = lower ? d.lower : d.upper;
    if (!arch.length) continue;
    const gid = `${c.id}-enamel-${lower ? 'lo' : 'up'}`;
    const cervical = mix(enamel, ra.shadow, lower ? 0.42 : 0.3);
    defs.push(el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, (lower ? [stop(0, incisal, 1), stop(0.25, enamel, 1), stop(1, cervical, 1)] : [stop(0, cervical, 1), stop(0.3, enamel, 1), stop(0.82, enamel, 1), stop(1, incisal, 1)])));
    if (G.present) for (const t of arch) gums.push(el('path', { d: polyD(t.gum), fill: gum, 'fill-opacity': Math.min(1, 0.55 + 0.45 * G.geo) }));
    for (const t of arch) {
      teeth.push(el('path', { d: polyD(t.poly), fill: urlRef(gid) }));
      if (t.yellow !== null) teeth.push(el('path', { d: polyD(t.poly), fill: mix(ENAMEL, '#c9a448', 0.85 * t.yellow), 'fill-opacity': 0.35 + 0.5 * t.yellow }));
      const far = (Math.abs(t.slot) - 1) / side, lit = Math.sign(t.c.x) * dir.x >= 0 ? 0 : 1;
      const shade = Math.min(0.4, (0.05 + 0.2 * far + 0.05 * lit) * V.light * V.amp) + (lower ? 0.08 : 0);
      if (shade > 0.01 * detail) teeth.push(el('path', { d: polyD(t.poly), fill: ra.shadow, 'fill-opacity': shade * detail }));
      if (V.light > 0 && t.heightPx > 2 * u) {
        const top = lower ? t.c.y + 0.1 * t.heightPx : t.c.y - 0.12 * t.heightPx;
        teeth.push(el('ellipse', { cx: t.c.x + dir.x * 0.16 * t.widthPx, cy: top, rx: Math.max(0.5, 0.16 * t.widthPx), ry: Math.max(0.4, 0.1 * t.heightPx), fill: '#ffffff', 'fill-opacity': Math.min(0.5, 0.26 * I * detail * V.light) }));
      }
      if (D.broken.length && t.broken > 0) teeth.push(el('path', { d: lineD(t.edge), fill: 'none', stroke: dark, 'stroke-width': 0.6 * u, 'stroke-opacity': 0.5 * t.broken }));
      if (D.outline > 0 && V.ink > 0) teeth.push(el('path', { d: polyD(t.poly), fill: 'none', stroke: mix(dark, enamel, 0.45), 'stroke-width': (0.35 + 0.5 * D.outline) * u, 'stroke-opacity': Math.min(0.9, 0.55 * D.outline * V.ink * V.amp), 'stroke-linejoin': 'round' }));
    }
    // Séparations : trait au milieu de l'espace entre deux dents voisines (ou sur leur contact), du collet au bord libre.
    const sorted = [...arch].sort((a, b) => a.c.x - b.c.x);
    for (let i = 1; i < sorted.length; i++) {
      const a = sorted[i - 1] as Tooth, b = sorted[i] as Tooth;
      const mx = (a.c.x + a.widthPx / 2 + b.c.x - b.widthPx / 2) / 2;
      const h = Math.min(a.heightPx, b.heightPx), y0 = (a.neck[0]!.y + b.neck[0]!.y) / 2;
      if (sepK > 0.02 && h > 1.2 * u) teeth.push(el('path', { d: lineD([{ x: mx, y: y0 }, { x: mx, y: y0 + (lower ? -1 : 1) * h * 0.92 }]), stroke: dark, 'stroke-width': (0.4 + 0.5 * sepK) * u, 'stroke-opacity': Math.min(0.85, 0.7 * sepK), 'stroke-linecap': 'round', fill: 'none' }));
    }
  }
  return { defs, gums, teeth };
}

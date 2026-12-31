import { mix } from '../../../../core/color';
import { el, urlRef } from '../../../../core/svg';
import { polyD } from '../../../../contact/types';
import { FAMILIES, resolveVis, type Dentition, type Tooth } from '../../../../face/mouth/ext';
import { gradientStop as stop } from '../../../../materials';
import { lineD } from '../../soft';
import { blobEl, type StructureCtx } from '../kit';

export const GUM = '#d4727e';
const ENAMEL = '#f6f1e7';

/** Teinte de gencive selon le biotype (`gumline.thickness`) : fin = plus rouge (racines devinées), épais = rose pâle ; 0,5 = teinte d'origine. */
export function gumTone(c: StructureCtx): string {
  const G = c.p.mouth.dentition.gumline, k = G.thickness - 0.5, base = mix(G.color ?? GUM, c.ra.shadow, 0.15);
  const tone = k > 0 ? mix(base, '#f0b4b0', 1.4 * k) : k < 0 ? mix(base, '#a23c58', -1.4 * k) : base;
  return G.inflammation > 0 ? mix(tone, '#b0202e', 0.75 * G.inflammation) : tone;
}
/** Mélanine physiologique : NUAGES bruns diffus sur la gencive attachée (au-dessus des festons), jamais sur le bord libre — des disques nets liraient comme des caries. */
function melaninClouds(c: StructureCtx, pts: readonly { x: number; y: number; r: number }[]): string[] {
  const m = c.p.mouth.dentition.gumline.melanin, tone = mix('#6e3c34', c.ra.shadow, 0.15);
  return m <= 0 ? [] : pts.map((q, i) => blobEl(c, { c: q, rx: q.r * (0.8 + 0.5 * Math.abs(Math.sin(i * 2.7 + 1))), ry: q.r * (0.34 + 0.16 * Math.abs(Math.cos(i * 1.9))), rotDeg: 14 * Math.sin(i * 3.1) }, tone, 0.7 * m, 1.1 * c.u));
}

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
  const gum = gumTone(c);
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
      // Hypoplasie : plages crayeuses et brunes en bandes. Tartre : collet et embrasures.
      const mark = (x: number, y: number, rx: number, ry: number, col: string, o: number): void => { teeth.push(el('ellipse', { cx: t.c.x + x * t.widthPx, cy: t.c.y + y * t.heightPx * (lower ? -1 : 1), rx: rx * t.widthPx, ry: ry * t.heightPx, fill: col, 'fill-opacity': o })); };
      if (t.form === 'hypoplastic') { mark(-0.1, -0.06, 0.26, 0.07, '#b8894a', 0.75); mark(0.18, 0.04, 0.2, 0.06, '#fffdf2', 0.8); mark(0.02, 0.17, 0.3, 0.05, '#b8894a', 0.6); }
      if (t.stain > 0) { mark(0, -0.34, 0.36, 0.13, '#8a6434', 0.8 * t.stain); mark(-0.3, -0.08, 0.09, 0.24, '#8a6434', 0.55 * t.stain); mark(0.3, -0.12, 0.09, 0.22, '#8a6434', 0.55 * t.stain); }
      if (t.yellow !== null) teeth.push(el('path', { d: polyD(t.poly), fill: mix(ENAMEL, '#c9a448', 0.85 * t.yellow), 'fill-opacity': 0.35 + 0.5 * t.yellow }));
      const far = (Math.abs(t.slot) - 1) / side, lit = Math.sign(t.c.x) * dir.x >= 0 ? 0 : 1;
      const shade = Math.min(0.4, (0.05 + 0.2 * far + 0.05 * lit) * V.light * V.amp) + (lower ? 0.08 : 0);
      if (shade > 0.01 * detail) teeth.push(el('path', { d: polyD(t.poly), fill: ra.shadow, 'fill-opacity': shade * detail }));
      if (V.light > 0 && t.heightPx > 2 * u) {
        const top = lower ? t.c.y + 0.1 * t.heightPx : t.c.y - 0.12 * t.heightPx;
        teeth.push(el('ellipse', { cx: t.c.x + dir.x * 0.16 * t.widthPx, cy: top, rx: Math.max(0.5, 0.16 * t.widthPx), ry: Math.max(0.4, 0.1 * t.heightPx), fill: '#ffffff', 'fill-opacity': Math.min(0.5, 0.26 * I * detail * V.light) }));
      }
      if (t.crack) teeth.push(el('path', { d: lineD([...t.crack]), fill: 'none', stroke: mix(dark, '#8a6a50', 0.5), 'stroke-width': 0.5 * u, 'stroke-opacity': 0.9, 'stroke-linejoin': 'bevel' }));
      // Collet découvert : la dentine prolonge la couronne, à peine plus chaude ; seule la jonction émail-racine se dessine.
      if (t.root) teeth.push(el('path', { d: polyD(t.root), fill: mix(enamel, '#bb9868', 0.42) }), el('path', { d: lineD(t.root.slice(0, 5)), fill: 'none', stroke: mix(enamel, dark, 0.42), 'stroke-width': 0.5 * u, 'stroke-opacity': 0.8, 'stroke-linecap': 'round' }));
      // Teinte propre, translucidité propre du bord, sillons de développement.
      if (t.color) teeth.push(el('path', { d: polyD(t.poly), fill: t.color, 'fill-opacity': 0.85 }));
      if (t.translucency !== null) mark(0, 0.34, 0.36, 0.12, '#9fb8d8', 0.8 * t.translucency);
      for (const g of t.relief) teeth.push(el('path', { d: lineD([...g]), fill: 'none', stroke: mix(dark, enamel, 0.55), 'stroke-width': 0.55 * u, 'stroke-opacity': 0.55, 'stroke-linecap': 'round' }));
      if (t.groove) teeth.push(el('path', { d: lineD([...t.groove]), fill: 'none', stroke: mix(dark, enamel, 0.4), 'stroke-width': 0.8 * u, 'stroke-opacity': 0.75, 'stroke-linecap': 'round' }));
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
  // La gencive est peinte SOUS les dents : ce qui doit se lire au collet (festons déformés, sillon, liseré, piqueté) repasse par-dessus.
  const L = D.gumline, swollen = L.irregularity > 0 || L.papillaAsym !== 0 || L.inflammation > 0;
  if (G.present) for (const t of [...d.upper, ...d.lower]) {
    const edge = t.gum.slice(0, 5), far = t.gum.slice(5), away = Math.sign(far[0]!.y - edge[0]!.y) || -1;
    const along = (off: number): string => lineD(edge.map((q) => ({ x: q.x, y: q.y + away * off })));
    if (swollen) teeth.push(el('path', { d: polyD(t.gum), fill: gum, 'fill-opacity': Math.min(1, 0.55 + 0.45 * G.geo) }));
    if (L.sulcus > 0) teeth.push(el('path', { d: along(-0.5 * u), fill: 'none', stroke: mix(gum, dark, 0.65), 'stroke-width': 1.2 * u, 'stroke-opacity': 0.95 * L.sulcus, 'stroke-linecap': 'round' }));
    if (L.margin > 0) teeth.push(el('path', { d: along(0.9 * u), fill: 'none', stroke: mix(gum, '#ffffff', 0.45), 'stroke-width': 1 * u, 'stroke-opacity': 0.8 * L.margin, 'stroke-linecap': 'round' }));
    if (L.stipple > 0) for (let i = 0; i < 5; i++) {
      const q = edge[i]!, k = 0.45 + 0.3 * Math.abs(Math.sin(i * 3.7 + t.slot));
      teeth.push(el('circle', { cx: q.x, cy: q.y + away * Math.abs(far[0]!.y - edge[0]!.y) * k, r: 0.4 * u, fill: mix(gum, '#ffffff', 0.32), 'fill-opacity': 0.75 * L.stipple }));
    }
  }
  // Nuages de mélanine APRÈS tous les festons : sinon ceux-ci les recouvrent.
  if (G.present) gums.push(...melaninClouds(c, d.upper.flatMap((t) => { const x = (t.neck[0]!.x + t.neck[1]!.x) / 2, y = (t.neck[0]!.y + t.neck[1]!.y) / 2; return [{ x: x + 0.2 * t.widthPx, y: y - 0.2 * t.heightPx, r: 0.55 * t.widthPx }, { x: x - 0.45 * t.widthPx, y: y - 0.3 * t.heightPx, r: 0.4 * t.widthPx }]; })));
  return { defs, gums, teeth };
}

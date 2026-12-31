import type { SkinComplexion, SkinZoneId } from '../../schema';
import { cells, clamp01, fbm, smooth } from './noise';
import { near, vesselTrees } from './curves';
import { zoneWeight, zoneSoft, exposureAt, type SkinPoint } from './chart';
import { generateMarks, indexMarks, markCoverage, type Mark } from './marks';
import { scarCurve, type ReliefField } from './relief';
import type { SkinComposition } from './optics';
import type { Channel, StateField } from './states';
import type { StyleProfile } from './style';

/**
 * GRAPHE DE COMPOSITION TYPÉ : chaque phénomène est un NŒUD (source, profondeur, nature) évalué dans l'ordre du tableau. Les nœuds ne produisent pas
 * des couleurs : ils modifient la composition du tissu (mélanine, sang, oxygénation…), que le modèle optique convertit ensuite une seule fois.
 * Désactiver un nœud (`disable`) l'isole — c'est ainsi que la vérification prouve qu'aucun n'est décoratif.
 */
export interface Accum {
  comp: SkinComposition;
  /** Matière posée SUR la peau (boue, poussière, croûte, squames) : RGB sRGB 0 – 255 et opacité. N'altère pas la pigmentation. */
  coat: [number, number, number, number];
  gloss: number; glint: number; ink: number; depig: number;
}
export interface Pt { readonly p: SkinPoint; readonly s: number; readonly t: number }
export interface SkinNode {
  readonly id: string;
  readonly source: 'intrinsic' | 'physiology' | 'environment' | 'artistic';
  readonly depth: 'surface' | 'epidermis' | 'dermis' | 'relief';
  readonly nature: 'chromatic' | 'optical' | 'material' | 'geometric';
  readonly apply: (a: Accum, q: Pt) => void;
}
export interface NodeContext {
  readonly cx: SkinComplexion; readonly style: StyleProfile; readonly states: StateField; readonly relief: ReliefField; readonly mmPerPx: number; readonly season: number;
}

export function coat(a: Accum, rgb: readonly [number, number, number], alpha: number): void {
  if (alpha <= 0) return;
  const A = alpha + a.coat[3] * (1 - alpha);
  for (let i = 0; i < 3; i++) a.coat[i] = (rgb[i]! * alpha + a.coat[i]! * a.coat[3] * (1 - alpha)) / A;
  a.coat[3] = A;
}
const chan = (st: StateField, c: Channel, p: SkinPoint): number => {
  const m = st.zones.get(c);
  if (!m) return 0;
  let v = 0;
  // Champs circulatoires fondus : union « probabiliste » de cloches, sans arête à la frontière de deux régions.
  for (const [z, k] of m) v = 1 - (1 - v) * (1 - Math.min(1, z === '*' ? k : k * zoneSoft(p, z)));
  return v;
};

/** Marques effectivement rendues : la traduction artistique trie par importance avant de dessiner. */
export function styledMarks(c: NodeContext): Mark[] {
  const all = c.cx.pigmentation.marks.flatMap((g) => generateMarks(g, c.cx.identity.seed, c.season));
  const st = c.style;
  return all.filter((m, i) => m.salience >= 0.7 || st.keepMinor >= 1 || ((i * 0.618034 + 0.13) % 1) < st.keepMinor)
    .map((m) => ({ ...m, rs: m.rs * st.markScale * (m.salience >= 0.7 ? 1 / Math.sqrt(st.markScale) : 1), rt: m.rt * st.markScale * (m.salience >= 0.7 ? 1 / Math.sqrt(st.markScale) : 1), irregularity: m.irregularity * (st.hard ? 0.6 : 1 + 0.4 * st.brush) }));
}

export function buildNodes(c: NodeContext): { nodes: SkinNode[]; marks: Mark[] } {
  const { cx, style, states: st, relief, mmPerPx } = c, seed = cx.identity.seed, nodes: SkinNode[] = [];
  const add = (id: string, source: SkinNode['source'], depth: SkinNode['depth'], nature: SkinNode['nature'], apply: SkinNode['apply']): void => { nodes.push({ id, source, depth, nature, apply }); };
  const u = cx.identity.unevenness * (style.hard ? 0 : 1);
  if (u > 0) add('identity.unevenness', 'intrinsic', 'epidermis', 'chromatic', (a, { s, t }) => {
    a.comp.mel = Math.max(0.003, a.comp.mel * (1 + u * (0.55 * fbm(s / 24, t / 24, 0, seed + 1) + 0.25 * fbm(s / 6, t / 6, 1, seed + 2))));
    a.comp.blood = Math.max(0.001, a.comp.blood * (1 + u * 1.3 * fbm(s / 15, t / 15, 1, seed + 3)));
    a.comp.carotene = Math.max(0, u * 0.12 * fbm(s / 40, t / 40, 2, seed + 4));
  });
  const sun = cx.pigmentation.sunExposure;
  if (sun > 0) add('pigment.sun', 'environment', 'epidermis', 'chromatic', (a, { p }) => { a.comp.mel = Math.max(0.003, a.comp.mel + sun * 0.13 * (exposureAt(p) - 0.3)); });

  const marks = styledMarks(c), minR = 0.62 * mmPerPx, find = indexMarks(marks, minR);
  const cover = (m: Mark, s: number, t: number): number => { const v = markCoverage(m, s, t, minR); return style.hard ? smooth(0.28, 0.55, v) : v; };
  if (marks.length > 0) add('pigment.marks', 'intrinsic', 'epidermis', 'chromatic', (a, { s, t }) => {
    for (const m of find(s, t)) {
      const v = cover(m, s, t);
      if (v <= 0) continue;
      const k = v * style.markContrast;
      a.comp.mel += m.mel * k; a.comp.derm += m.derm * k;
      if (m.blood > 0) { a.comp.blood += m.blood * k; a.comp.oxy += (m.oxy - a.comp.oxy) * v; }
      a.depig = Math.max(a.depig, m.depig * v);
    }
  });

  const va = cx.vascular, lvl = (w: number): number => (style.hard ? smooth(0.3, 0.45, w) : w);
  const regional: readonly (readonly [SkinZoneId, number])[] = [['cheek', va.cheeks], ['noseTip', va.nose], ['noseBridge', va.nose * 0.55], ['ala', va.alae], ['ear', va.ears], ['chin', va.chin]];
  if (regional.some(([, k]) => k > 0) || va.diffuse > 0 || va.lips !== 0) add('vascular.regional', 'physiology', 'dermis', 'chromatic', (a, { p, s, t }) => {
    let w = 0;
    for (const [z, k] of regional) if (k > 0) w = Math.max(w, k * zoneSoft(p, z));
    // Grain capillaire : une rougeur n'est pas un aplat.
    const grain = style.hard ? 1 : 1 + 0.8 * fbm(s / 4.5, t / 4.5, 3, seed + 21);
    a.comp.blood += 0.045 * lvl(w) * grain + 0.014 * va.diffuse;
    // Afflux superficiel : artériel, donc chaud (sans quoi il tire sur le mauve).
    if (va.depth < 0.5) a.comp.oxy += (0.93 - a.comp.oxy) * Math.min(1, w);
    const lip = zoneWeight(p, 'lips');
    if (lip > 0 && va.lips !== 0) a.comp.blood = Math.max(0.001, a.comp.blood + 0.022 * va.lips * lip);
    if (w > 0) a.comp.depth += (va.depth - a.comp.depth) * w;
  });
  if (va.periorbital > 0) add('vascular.periorbital', 'physiology', 'dermis', 'chromatic', (a, { p }) => {
    const w = lvl(Math.max(zoneWeight(p, 'underEye'), 0.6 * zoneWeight(p, 'lidUpper'))) * va.periorbital;
    if (w <= 0) return;
    a.comp.blood += 0.024 * w; a.comp.oxy += (0.3 - a.comp.oxy) * w; a.comp.depth += (1 - a.comp.depth) * w; a.comp.derm += 0.007 * w; a.comp.mel += 0.04 * w;
  });
  if (va.telangiectasia > 0 && style.micro > 0) {
    const trees = vesselTrees(va.telangiectasia, seed + 40);
    add('vascular.telangiectasia', 'physiology', 'dermis', 'chromatic', (a, { s, t }) => {
      let k = 0;
      for (const v of trees) { const n = near(v, s, t); if (n) { const half = v.w * (1 - 0.6 * n.u), r = Math.max(half, 0.5 * mmPerPx); k = Math.max(k, Math.exp(-((n.d / r) ** 2)) * Math.min(1, half / r + 0.25)); } }
      if (k > 0) { a.comp.blood += 0.11 * k * style.micro; a.comp.oxy += (va.oxygenation - a.comp.oxy) * k; a.comp.depth *= 1 - k; }
    });
  }
  if (va.marbling > 0) add('vascular.marbling', 'physiology', 'dermis', 'chromatic', (a, { p, s, t }) => {
    const w = va.marbling * clamp01(zoneSoft(p, 'cheek') + zoneSoft(p, 'jaw') + zoneSoft(p, 'neckSide') + zoneSoft(p, 'neckFront'));
    const cl = cells((s + 4 * fbm(s / 9, t / 9, 0, seed + 30)) / 17, (t + 4 * fbm(s / 9, t / 9, 5, seed + 31)) / 17, seed + 32);
    // Réseau livédoïde : mailles larges, floues et interrompues (ce n'est pas un pavage).
    const net = (1 - smooth(0.02, 0.55, cl.d2 - cl.d1)) * smooth(-0.35, 0.3, fbm(s / 21, t / 21, 7, seed + 33));
    a.comp.blood += 0.022 * net * w; a.comp.oxy += (0.4 - a.comp.oxy) * net * w; a.comp.depth += (1 - a.comp.depth) * net * w;
  });
  if (va.oxygenation !== 0.75) add('vascular.oxygenation', 'physiology', 'dermis', 'chromatic', (a) => { a.comp.oxy = clamp01(a.comp.oxy + va.oxygenation - 0.75); });

  if (['flush', 'pallor', 'cyanosis', 'periorbital'].some((k) => st.zones.has(k as Channel))) add('state.circulation', 'physiology', 'dermis', 'chromatic', (a, { p, s, t }) => {
    const grain = style.hard ? 1 : 1 + 0.75 * fbm(s / 7, t / 7, 8, seed + 50);
    const f = chan(st, 'flush', p), pl = chan(st, 'pallor', p), cy = chan(st, 'cyanosis', p), po = chan(st, 'periorbital', p) * zoneWeight(p, 'underEye');
    a.comp.blood += 0.026 * lvl(f) * grain;
    // Vasodilatation : l'afflux est ARTÉRIEL (mieux oxygéné), la rougeur reste chaude et ne vire pas au mauve.
    if (f > 0) a.comp.oxy += (0.95 - a.comp.oxy) * Math.min(1, f);
    if (pl > 0) { a.comp.blood *= 1 - 0.8 * pl; a.comp.carotene += 0.012 * pl; }
    if (cy > 0) { a.comp.oxy += (0.1 - a.comp.oxy) * cy; a.comp.blood += 0.008 * cy; a.comp.depth = Math.max(a.comp.depth, 0.8 * cy); }
    if (po > 0) { a.comp.blood += 0.014 * po; a.comp.oxy += (0.35 - a.comp.oxy) * po; a.comp.depth = Math.max(a.comp.depth, po); a.comp.mel += 0.012 * po; }
  });

  if (st.lesions.length > 0) add('lesion.timeline', 'environment', 'dermis', 'chromatic', (a, { s, t }) => {
    for (const l of st.lesions) {
      const base: Mark = { family: l.kind, theta: l.theta, v: l.v, s: (l.theta * Math.PI * 78) / 180, t: l.v * 220, rs: l.kind === 'wound' ? 9 : 13, rt: l.kind === 'wound' ? 3 : 10, angle: 0.5, edge: l.kind === 'wound' ? 0.12 : 0.6, irregularity: 0.8, topology: 'solid', seed: l.seed * 911, mel: 0, derm: 0, blood: 0, oxy: 0.75, depig: 0, relief: 0, salience: 1 };
      // Gifle : l'empreinte d'une main (paume et quatre doigts) ; les autres lésions sont une nappe unique.
      let v = markCoverage(base, s, t);
      if (l.kind === 'slap') {
        const side = l.theta < 0 ? -1 : 1;
        v = markCoverage({ ...base, s: base.s + side * 8, t: base.t + 5, rs: 13, rt: 14, irregularity: 0.35 }, s, t);
        for (let i = 0; i < 4; i++) v = Math.max(v, 0.9 * markCoverage({ ...base, s: base.s - side * (10 - Math.abs(i - 1.5) * 2), t: base.t - 13 + i * 8.6, rs: 15, rt: 3.6, angle: side * (0.12 - 0.05 * i), edge: 0.35, irregularity: 0.2 }, s, t));
      }
      v *= l.amount;
      if (v <= 0) continue;
      const d = l.ageDays, bump = (m: number, w: number): number => Math.exp(-(((d - m) / w) ** 2));
      if (l.kind === 'bruise') {
        // Chronologie de l'hémoglobine extravasée : désoxygénée (bleu-violet) → biliverdine (vert) → bilirubine (jaune) → résorption.
        const fade = clamp01(1 - (d - 9) / 6), deox = Math.exp(-d / 3.2);
        a.comp.blood += 0.075 * v * deox; a.comp.oxy += (0.2 - a.comp.oxy) * v * deox; a.comp.depth = Math.max(a.comp.depth, v * deox);
        a.comp.biliverdin += 0.75 * v * bump(5, 2.2) * fade; a.comp.bilirubin += 0.85 * v * bump(8, 3.2) * fade; a.comp.derm += 0.012 * v * deox;
      } else if (l.kind === 'wound') {
        const open = d < 1 ? 1 : 0, crust = d >= 1 && d < 9 ? clamp01((9 - d) / 3) : 0, pink = d >= 3 ? clamp01(1 - (d - 25) / 40) : 0;
        a.comp.blood += v * (0.14 * open + 0.035 * pink); a.glint = Math.max(a.glint, 0.8 * v * open);
        coat(a, [122, 22, 20], 0.85 * v * open);
        coat(a, [88, 40, 24], 0.92 * smooth(0.25, 0.7, v + 0.25 * fbm(s, t, 1, l.seed)) * crust);
      } else { a.comp.blood += 0.055 * v; a.comp.oxy += (0.93 - a.comp.oxy) * v; }
    }
  });

  const scarC = cx.surface.scars.map((sc, i) => ({ sc, c: scarCurve(sc, seed + i) }));
  if (scarC.length > 0) add('tissue.scar', 'intrinsic', 'dermis', 'chromatic', (a, { s, t }) => {
    for (const { sc, c: cv } of scarC) {
      const n = near(cv, s, t);
      if (!n) continue;
      const x = n.d / Math.max(cv.w, 0.8 * mmPerPx), k = Math.exp(-x * x) * clamp01(Math.sin(Math.PI * clamp01(0.04 + 0.92 * n.u)) * 2.2), young = 1 - sc.age;
      if (k < 0.01) continue;
      a.comp.blood += 0.11 * k * young; a.gloss = Math.max(a.gloss, 0.45 * k);
      if (sc.pigment === 'hyper') a.comp.mel += 0.11 * k;
      a.depig = Math.max(a.depig, k * (sc.pigment === 'hypo' ? 0.75 : sc.pigment === 'none' ? 0.3 * sc.age : 0));
    }
  });

  if (cx.surface.wrinkles.pigment > 0 || style.hard || style.mono) add('relief.wrinkleInk', 'artistic', 'epidermis', 'chromatic', (a, { s, t }) => {
    const k = relief.wrinkleInk(s, t);
    if (k <= 0) return;
    a.comp.mel += 0.07 * cx.surface.wrinkles.pigment * k;
    // Trait graphique : seul le CŒUR des plis profonds est encré (une grammaire d'aplats ne trace pas toute la courbe).
    if (style.hard) a.ink = Math.max(a.ink, 0.75 * smooth(0.3, 0.44, k));
  });
  // Dépigmentation APRÈS tous les apports : une plaque sans mélanocytes efface aussi le hâle et les taches.
  add('pigment.depigmentation', 'intrinsic', 'epidermis', 'chromatic', (a, { p }) => {
    if (a.depig <= 0) return;
    // La muqueuse des lèvres a sa propre teinte : le rapport calculé sur la peau l'y ferait virer au rose saturé.
    const k = a.depig * (1 - zoneWeight(p, 'lips'));
    a.comp.mel = a.comp.mel * (1 - k) + 0.004 * k; a.comp.derm *= 1 - k;
  });
  return { nodes, marks };
}

import type { SkinComplexion } from '../../schema';
import { labOfLinear, type Lab } from '../../relief/oklab';
import { applyTint, addTint, compositionOf, regionalTints, shiftedRgb, NO_TINT } from './identity';
import { skinLab, type SkinComposition } from './optics';
import { evaluateStates, type StateField } from './states';
import { styleProfile, type StyleProfile } from './style';
import { reliefField } from './relief';
import { buildNodes, coat, type Accum, type Pt, type SkinNode } from './nodes';
import { droplets, filmNodes } from './film';
import { zoneWeight, sOf, tOf, type SkinPoint } from './chart';
import { markCoverage, indexMarks, type Mark } from './marks';
import { cells, clamp01, fbm, smooth } from './noise';

/**
 * ÉCHANTILLONNEUR DE PEAU : la seule porte d'entrée des moteurs de rendu (visage SVG, turntable, corps). Il ne connaît ni pixels, ni lumière :
 * pour un point anatomique il rend l'ALBÉDO cible, le dépôt de surface, le relief et la réponse de surface. L'éclairage reste à l'hôte.
 */
export interface SkinSample {
  /** Albédo local (RGB linéaire) : identité + phénomènes. `identity` = sans aucun phénomène (référence stable). */
  readonly albedo: readonly [number, number, number];
  readonly identity: readonly [number, number, number];
  readonly coat: readonly [number, number, number, number];
  readonly gloss: number; readonly glint: number; readonly ink: number;
}
export interface SkinSampler {
  readonly sample: (p: SkinPoint) => SkinSample;
  readonly height: (p: SkinPoint) => { h: number; ao: number };
  readonly flat: boolean;
  readonly style: StyleProfile;
  readonly states: StateField;
  readonly comp0: SkinComposition;
  readonly marks: readonly Mark[];
  readonly nodes: readonly SkinNode[];
}
export interface SamplerOptions {
  readonly mmPerPx: number; readonly renderMode?: string;
  /** Faux : identité et marques permanentes seulement (mécanisme de référence). */
  readonly transient?: boolean;
  /** Nœuds à ignorer (vérification d'indépendance). */
  readonly disable?: readonly string[];
}

export function createSampler(cx: SkinComplexion, baseLinear: readonly [number, number, number], o: SamplerOptions): SkinSampler {
  const style = styleProfile(cx.translation, o.renderMode ?? 'cel'), seed = cx.identity.seed, mmPerPx = o.mmPerPx;
  const states = evaluateStates(o.transient === false ? { time: cx.states.time, events: [] } : cx.states);
  const relief = reliefField(cx.surface, style, states.wrinkles, mmPerPx, seed);
  const ctx = { cx, style, states, relief, mmPerPx, season: 0.5 + 0.5 * cx.pigmentation.sunExposure };
  const drops = droplets(ctx), built = buildNodes(ctx), off = new Set(o.disable ?? []);
  const nodes = [...built.nodes, ...filmNodes(ctx, drops)].filter((n) => !off.has(n.id));
  // Le sous-ton GLOBAL est déjà dans la couleur de base (`scene.ts`) : l'appliquer ici le compterait deux fois.
  const regional = regionalTints(cx.identity);
  const comp0 = compositionOf(baseLinear, cx.identity.eumelanin), ref = skinLab(comp0);
  const relMarks = built.marks.filter((m) => m.relief !== 0), findRel = indexMarks(relMarks);

  const identityAt = (p: SkinPoint): Lab => {
    let t = NO_TINT;
    for (const r of regional) { const w = zoneWeight(p, r.zone, r.side); if (w > 0) t = addTint(t, r.tint, w); }
    return labOfLinear(...applyTint(baseLinear, t));
  };
  const hatchAmt = (p: SkinPoint): number => {
    const f = states.zones.get('flush');
    let v = cx.vascular.cheeks * zoneWeight(p, 'cheek');
    if (f) for (const [z, k] of f) if (z === 'cheek') v = Math.max(v, k * zoneWeight(p, 'cheek'));
    return v;
  };

  const sample = (p: SkinPoint): SkinSample => {
    const q: Pt = { p, s: sOf(p.theta), t: tOf(p.v) };
    const a: Accum = { comp: { ...comp0 }, coat: [0, 0, 0, 0], gloss: 0, glint: 0, ink: 0, depig: 0 };
    for (const n of nodes) n.apply(a, q);
    const id = identityAt(p), idRgb = applyTint(baseLinear, NO_TINT);
    let rgb = shiftedRgb(id, ref, skinLab(a.comp), smooth(0.755, 0.86, a.comp.oxy));
    if (style.brush > 0) {
      // Touches de pinceau orientées le long de la surface : variation de valeur ET de teinte, identiques d'une vue à l'autre.
      const c = cells((q.s + 4 * fbm(q.s / 18, q.t / 18, 0, seed + 95)) / 15, (q.t + q.s * 0.35) / 6.5, seed + 96), L = labOfLinear(...rgb);
      rgb = shiftedRgb(L, { L: 0, a: 0, b: 0 }, { L: style.brush * 0.042 * (c.id - 0.5), a: style.brush * 0.02 * (((c.id * 7.31) % 1) - 0.5), b: style.brush * 0.028 * (((c.id * 13.7) % 1) - 0.5) });
    }
    if (style.hatch) {
      const h = hatchAmt(p);
      if (h > 0.12) { const u = (q.s * Math.sign(p.theta || 1) + q.t * 1.35) / 3.6; if (u - Math.floor(u) < 0.2) a.ink = Math.max(a.ink, clamp01(0.35 + 0.5 * h) * smooth(0.12, 0.4, h)); }
    }
    if (style.screentone) {
      const dark = id.L - labOfLinear(...rgb).L;
      if (dark > 0.03) { const u = (q.s + q.t) / 2.1, w = (q.s - q.t) / 2.1; if (Math.hypot(u - Math.round(u), w - Math.round(w)) < clamp01(dark * 4.5)) coat(a, [86, 80, 86], 0.5); }
    }
    return { albedo: rgb, identity: idRgb, coat: a.coat, gloss: a.gloss, glint: a.glint, ink: a.ink };
  };

  const height = (p: SkinPoint): { h: number; ao: number } => {
    const s = sOf(p.theta), t = tOf(p.v), r = relief.empty ? { h: 0, ao: 0 } : relief.at(p, s, t);
    let h = r.h;
    for (const m of findRel(s, t)) { const c = markCoverage(m, s, t, 0.62 * mmPerPx); if (c > 0) h += m.relief * Math.sqrt(c) * style.relief; }
    for (const d of drops) { const q = Math.hypot(s - d.s, t - d.t) / Math.max(d.r, 0.9 * mmPerPx); if (q < 1) h += d.r * 0.55 * Math.sqrt(1 - q * q); }
    return { h, ao: r.ao };
  };
  return { sample, height, flat: relief.empty && relMarks.length === 0 && drops.length === 0, style, states, comp0, marks: built.marks, nodes };
}

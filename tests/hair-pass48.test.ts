import { describe, expect, it } from 'vitest';
import { compileScene } from '../src/compile';
import { resolveAppearance } from '../src/appearance';
import { Appearance } from '../src/schema';
import { genScene } from '../src/verify/hair-depth-scene';
import { lacquerPalette, LQ } from '../src/hair-grammar/repr/palette-lacquer';
import { GRAY_PALETTE, pieceFill } from '../src/hair-grammar/ribbon-scene';
import { band, onSheet, stroke, type Sheet } from '../src/hair-grammar/sheet/surface';
import { sampleSweepHair } from '../src/hair-grammar/sweep/spec';
import { sweepShape } from '../src/hair-grammar/sweep/shape';
import { EAR_WINDOW, verifySweep } from '../src/hair-grammar/sweep/verify';
import { toLab } from '../src/relief/oklab';

const lch = (hex: string): { L: number; h: number } => { const c = toLab(hex); return { L: c.L, h: (((Math.atan2(c.b, c.a) * 180) / Math.PI) + 360) % 360 }; };
const palette = (base: string) => lacquerPalette(resolveAppearance(base, Appearance.parse({}), { model: 'hair' }));
const svgOf = (family: 'sweep' | 'bob', seed: number, color = '#f03d03'): string => { const sc = compileScene(genScene(family, seed, color, 321) as never); if (!sc.ok) throw new Error(sc.issues.join('\n')); return sc.svg; };

describe('passe 48 : palette laquée (réf. 05)', () => {
  it('la clarté croît avec le palier pour des teintes sombres, moyennes et claires', () => {
    for (const base of ['#000000', '#1c1512', '#6b3f26', '#f03d03', '#d9b36c', '#2f5fd0', '#ffffff']) {
      const p = palette(base); const Ls = Object.values(LQ).map((g) => lch(p.gray(g)).L);
      for (let i = 1; i < Ls.length; i++) expect(Ls[i]!, `${base} palier ${i}`).toBeGreaterThan(Ls[i - 1]!);
      expect(lch(p.ink).L).toBeLessThan(Ls[0]!);
    }
  });
  it('sur le cuivre de la référence : lumière = couleur demandée, ombre vers le cramoisi (≈ 29°), cœur du reflet vers le crème', () => {
    const p = palette('#f03d03'); const lit = lch(p.gray(LQ.lit)); const deep = lch(p.gray(LQ.deep)); const core = lch(p.gray(LQ.core));
    expect(Math.abs(lit.L - lch('#f03d03').L)).toBeLessThan(0.01); expect(deep.h).toBeGreaterThan(22); expect(deep.h).toBeLessThan(34); expect(core.h).toBeGreaterThan(55);
  });
  it('blanc et platine : le reflet reste visible (lumière plafonnée) et les paliers restent ordonnés', () => {
    for (const base of ['#ffffff', '#f2ead8']) { const p = palette(base); expect(lch(p.gray(LQ.core)).L - lch(p.gray(LQ.lit)).L, base).toBeGreaterThan(0.08); expect(lch(p.gray(LQ.lit)).L - lch(p.gray(LQ.deep)).L).toBeGreaterThan(0.2); }
  });
  it('un blond garde une ombre chaude (ni olive ni verdâtre)', () => { expect(lch(palette('#d9b36c').gray(LQ.deep)).h).toBeLessThan(72); });
});

describe('passe 48 : primitives génériques (opt-in)', () => {
  it('une pièce sans dégradé ni encre garde le remplissage historique', () => {
    const f = { ox: 0, oy: 0, unit: 100 } as never; const pal = GRAY_PALETTE('#111111');
    expect(pieceFill({ gray: 100 }, f, pal)).toBe('#646464'); expect(pieceFill({ ink: true }, f, pal)).toBe('#111111'); expect(pieceFill({ fill: '#abcdef', gray: 100 }, f, pal)).toBe('#abcdef');
  });
  const S: Sheet = { outer: [[[0, 0], [0, 0.3], [0, 0.7], [0, 1]]], inner: [[[1, 0], [1, 0.3], [1, 0.7], [1, 1]]] };
  it('nappe : v = 0 bord externe, v = 1 bord interne ; mèche et trait effilés aux deux bouts', () => {
    expect(onSheet(S, 0.5, 0)[0]).toBeCloseTo(0, 9); expect(onSheet(S, 0.5, 1)[0]).toBeCloseTo(1, 9);
    const b = band(S, 0, 1, 0.2, 0.6, 0.5, 0.6, 20); expect(Math.hypot(b[0]![0] - onSheet(S, 0, 0.4)[0], b[0]![1])).toBeLessThan(1e-6);
    const t = stroke([[0, 0], [0, 0.5], [0, 1]], 0.1); expect(Math.abs(t[0]![0])).toBeLessThan(1e-9);
  });
});

describe('passe 48 : nappe balayée', () => {
  it('300 graines sans défaut géométrique, anatomique ni de style', () => {
    const bad: string[] = []; for (let s = 0; s < 300; s++) for (const i of verifySweep(sampleSweepHair(s))) bad.push(`${s} ${i.layer} ${i.message}`);
    expect(bad).toEqual([]);
  });
  it('le vérificateur mord : oreille recouverte, mèche libre sur le visage', () => {
    const S = Array.from({ length: 40 }, (_, s) => sampleSweepHair(s)).find((x) => x.tuck)!; const H = sweepShape(S);
    const [es, et] = EAR_WINDOW[1]!; const box = (s: number, t: number): [number, number][] => [[s - 0.05, t - 0.05], [s + 0.05, t - 0.05], [s + 0.05, t + 0.05], [s - 0.05, t + 0.05]];
    expect(verifySweep(S, { ...H, ring: box(S.side * es, et) }).some((i) => i.message.startsWith('oreille couverte'))).toBe(true);
    expect(verifySweep(S, { ...H, flicks: [box(0.16, 0.5)] }).some((i) => i.message.startsWith('cheveux sur le visage'))).toBe(true);
  });
  it('variété : deux ou trois mèches libres selon la graine, toutes en pointe sous le menton', () => {
    const counts = new Set<number>(); for (let s = 0; s < 40; s++) { const H = sweepShape(sampleSweepHair(s)); counts.add(H.flicks.length); for (const r of H.flicks) expect(Math.max(...r.map((p) => p[1]))).toBeGreaterThan(1); }
    expect([...counts].sort()).toEqual([2, 3]);
  });
  it('rendu : déterministe, dégradés présents, identifiants uniques, aucun dégradé de pièce dans les autres familles', () => {
    const a = svgOf('sweep', 3); expect(a).toBe(svgOf('sweep', 3)); expect((a.match(/<linearGradient id="[^"]*rgs/g) ?? []).length).toBeGreaterThan(10);
    const ids = [...a.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); expect(new Set(ids).size).toBe(ids.length);
    for (const m of a.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(m[1]);
    expect(svgOf('bob', 3, '#2a1d18')).not.toMatch(/rgs/);
  });
});

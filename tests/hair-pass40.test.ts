import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

import type { SleekSpec } from '../src/hair-grammar/sleek/spec';
import { sampleBob } from '../src/hair-grammar/bob/spec';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekDescriptors, verifySleek } from '../src/hair-grammar/sleek/verify';
import { ROUGH_RANGES } from '../src/hair-grammar/sleek/rough';
import { slitStats } from '../src/hair-grammar/sleek/verify39';
import { slitShape, verifyPass40, CUT40 } from '../src/hair-grammar/sleek/verify40';
import { TIPW_MAX, TIPW_MIN } from '../src/hair-grammar/sleek/cut';
import { makeClump, widthAt } from '../src/hair-grammar/hime/clump';
import { fingerprint } from '../scripts/hair-grammar/fingerprint-pass39';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

const NOCUT = (S: SleekSpec): SleekSpec => ({ ...(S.p39 ? ({ ...S, p39: { ...S.p39, cut: undefined } } as SleekSpec) : S), hem: undefined, crisp: undefined, contain: undefined });   // passe 41 : `hem` aussi retiré (rejeu fidèle aux empreintes de la passe 39)
const med = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)] as number;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('passe 40 — bout coupé de la frange (réf. 60 : fentes étroites entre blocs à bout franc, pas de dents)', () => {
  it('REJEU : sans `cut`, la sortie de la passe 39 est identique octet pour octet (28 empreintes)', () => {
    const F = JSON.parse(readFileSync('tests/fixtures/hair-pass39-fingerprints.json', 'utf8')) as Record<string, string>;
    for (let s = 1; s <= 14; s++) { expect(fingerprint(NOCUT(sampleSleek(s)))).toBe(F[`sleek-${s}`]); expect(fingerprint(NOCUT(bobToSleek(sampleBob(s))))).toBe(F[`bob-${s}`]); }
  });
  it('mèche : `tipW` absent = fuseau d\'avant (identique), `tipW` = largeur du bout (fraction de la largeur max), jamais en dessous', () => {
    const o = { root: [0, 0.2] as [number, number], tip: [0.02, 0.45] as [number, number], fanTop: 0, fanTip: 4, w0: 0.06, uTaper: 0.55, taperExp: 1.05 };
    const a = makeClump(o); const b = makeClump({ ...o, tipW: undefined }); expect(b).toEqual(a); expect(widthAt(a, 1)).toBeCloseTo(0, 6);
    for (const f of [0.3, 0.6, 0.9]) { const c = makeClump({ ...o, tipW: f }); expect(widthAt(c, 1)).toBeCloseTo(f * 0.06, 4); for (let k = 0; k <= 20; k++) expect(widthAt(c, k / 20)).toBeGreaterThanOrEqual(widthAt(a, k / 20) - 1e-12); expect(c.w.slice(0, 8)).toEqual(a.w.slice(0, 8)); }
  });
  it('plages de `cut` : déterministes, dans leurs bornes (120 graines), tirées d\'un flux propre', () => {
    for (let s = 1; s <= 120; s++) { const S = sampleSleek(s); const C = S.p39!.cut!; expect(C).toEqual(sampleSleek(s).p39!.cut); for (const k of ['gapMed', 'gapSig', 'flat', 'jit'] as const) { expect(C[k]).toBeGreaterThanOrEqual(ROUGH_RANGES[k][0] - 1e-12); expect(C[k]).toBeLessThanOrEqual(ROUGH_RANGES[k][1] + 1e-12); } }
    expect(new Set(Array.from({ length: 30 }, (_, i) => sampleSleek(i + 1).p39!.cut!.gapMed.toFixed(5))).size).toBeGreaterThan(20);
  });
  it('les bouts sont FRANCS : ≥ 60 % des mèches de frange à ≥ 25 % de leur largeur, aucune plus large que TIPW_MAX + 5 %', () => {
    for (const mk of [(s: number) => sampleSleek(s), (s: number) => bobToSleek(sampleBob(s))]) for (const s of SEEDS) { const S = mk(s); if (S.sweep || S.wavy) continue; const r = sleekDescriptors(S).tipRatios; expect(r.filter((x) => x >= CUT40.bluntRatio).length / r.length).toBeGreaterThanOrEqual(CUT40.bluntShare); expect(Math.max(...r)).toBeLessThanOrEqual(TIPW_MAX + 0.05); }
    expect(TIPW_MIN).toBeLessThan(TIPW_MAX);
  });
  it('la frange coupée est plus FRANCHE que celle de la passe 39 (médiane du rapport bout / largeur au moins doublée)', () => {
    const a: number[] = []; const b: number[] = [];
    for (const s of SEEDS) { const S = sampleSleek(s); if (S.sweep || S.wavy) continue; a.push(...sleekDescriptors(S).tipRatios); b.push(...sleekDescriptors(NOCUT(S)).tipRatios); }
    expect(med(a)).toBeGreaterThanOrEqual(2 * med(b));
  });
  it('fentes mesurées comme la réf. 60 (n = 9, une image, IC90 large) : médiane de profondeur, forme en V, part du bord', () => {
    for (const mk of [(s: number) => sampleSleek(s), (s: number) => bobToSleek(sampleBob(s))]) {
      const dm: number[] = []; const sh: number[] = []; const sr: number[] = []; const nn: number[] = [];
      for (const s of SEEDS) { const S = mk(s); if (S.sweep || S.wavy) continue; const H = slitShape(buildSleek(S).op); dm.push(H.depthMed); sh.push(H.shapeMed); sr.push(H.share); nn.push(slitStats(buildSleek(S).op, S.partOff).n); }   // le compte de fentes (n = 9 observé) est celui de la passe 39 ; slitShape.n compte plus strictement (seuil 2 px)
      expect(med(dm)).toBeGreaterThan(0.004); expect(med(dm)).toBeLessThan(0.025);   // observé 0,016, IC90 [0,004 ; 0,02]
      expect(med(sh)).toBeGreaterThan(0.35); expect(med(sh)).toBeLessThan(0.75);       // observé 0,556 [0,43 ; 0,64]
      expect(med(sr)).toBeGreaterThan(0.1); expect(med(sr)).toBeLessThan(0.3);         // observé 0,18
      expect(med(nn)).toBeGreaterThanOrEqual(6); expect(med(nn)).toBeLessThanOrEqual(12); // observé 9
    }
  });
  it('plus de « dents » : la part du bord en fente est plus proche de la réf. 60 qu\'en passe 39 (0,32)', () => {
    const c: number[] = []; const o: number[] = [];
    for (const s of SEEDS) { const S = sampleSleek(s); if (S.sweep || S.wavy) continue; c.push(slitShape(buildSleek(S).op).share); o.push(slitShape(buildSleek(NOCUT(S)).op).share); }
    expect(Math.abs(med(c) - 0.179)).toBeLessThan(Math.abs(med(o) - 0.179));
  });
  it('60 graines (mèche longue et carré) : vérificateur propre à ≥ 95 %', () => {
    for (const mk of [(s: number) => sampleSleek(s), (s: number) => bobToSleek(sampleBob(s))]) { let bad = 0; for (let s = 1; s <= 60; s++) if (verifySleek(mk(s)).length) bad++; expect(bad).toBeLessThanOrEqual(3); }
  });
  it('le vérificateur MORD : plage `cut` violée, bouts effilés, bloc carré, bord sans fente', () => {
    const S = sampleSleek(3); const B = buildSleek(S); const r = sleekDescriptors(S).tipRatios;
    expect(verifyPass40(S, B, r)).toEqual([]);
    expect(verifyPass40({ ...S, p39: { ...S.p39!, cut: { ...S.p39!.cut!, gapMed: 0.2 } } } as SleekSpec, B, r).some((i) => i.layer === 'family')).toBe(true);
    expect(verifyPass40(S, B, r.map(() => 0.05)).some((i) => i.layer === 'style')).toBe(true);
    expect(verifyPass40(S, B, r.map(() => 1)).some((i) => i.layer === 'family')).toBe(true);
    expect(verifyPass40(NOCUT(S), B, r.map(() => 0.05))).toEqual([]);   // sans `cut` : couche inerte (rejeu)
  });
  it('la règle « pointe ≤ 15 % » reste vive hors coupe franche (passe 39 rejouée)', () => {
    const S = NOCUT(sampleSleek(3)); expect(verifySleek(S).filter((i) => /pointe franche/.test(i.detail))).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekLook } from '../src/hair-grammar/sleek/look';
import type { SleekSpec } from '../src/hair-grammar/sleek/spec';
import { sampleBob, bobToSleek } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { sampleSleek } from '../src/hair-grammar/sleek/spec';
import { HEM_LAYERS, HEM_RANGES, hemRetreat, sampleHem } from '../src/hair-grammar/sleek/hem';
import { TIP_ROUND_MIN, tipRoundness, verifyPass41 } from '../src/hair-grammar/sleek/verify41';
import { makeClump, widthAt } from '../src/hair-grammar/hime/clump';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const fams: Record<string, (s: number) => SleekSpec> = { carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const fp = (S: SleekSpec): string => createHash('sha256').update(JSON.stringify(sleekLook(buildSleek(S)))).digest('hex').slice(0, 16);
const q = (a: number[], p: number): number => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))] as number;

describe('passe 41 — ourlet des rideaux du carré et des ondulés (réf. 06 : courbe lisse à marches, pas un peigne de pointes)', () => {
  it('REJEU : sans `hem`, la sortie est celle de la passe 40 (les empreintes d\'origine sont gardées par les tests 36-40) ; avec `hem`, elle change et reste déterministe', () => {
    for (const [name, f] of Object.entries(fams)) for (const s of [1, 2, 3, 4]) {
      const S = f(s); expect(S.hem, `${name} ${s} porte hem`).toBeDefined();
      expect(fp({ ...S, hem: undefined }), `${name} ${s} : hem change la sortie`).not.toBe(fp(S)); expect(fp(S)).toBe(fp(S));
    }
    for (let s = 1; s <= 6; s++) expect(sampleSleek(s).hem, 'sleek (longs lisses) : non concerné').toBeUndefined();
  });
  it('descripteurs dans leurs plages ; le retrait garde la couche la plus longue (le bas visible mesuré en passe 31 ne bouge pas)', () => {
    for (const s of SEEDS) {
      const H = sampleHem(s); expect(H.cap).toBeGreaterThanOrEqual(HEM_RANGES.cap[0]); expect(H.cap).toBeLessThanOrEqual(HEM_RANGES.cap[1]);
      expect(H.stepAmp).toBeGreaterThanOrEqual(HEM_RANGES.stepAmp[0]); expect(H.stepAmp).toBeLessThanOrEqual(HEM_RANGES.stepAmp[1]);
      expect(H.offs[0]).toHaveLength(HEM_LAYERS);
      for (const side of [0, 1] as const) {
        const full = [0.5, 0.52, 0.54, 0.56]; const r = hemRetreat(H, side, full); const tips = full.map((f, k) => f - (r[k] as number));
        expect(Math.max(...tips)).toBeCloseTo(Math.max(...full), 9);
        for (const t of tips) expect(t).toBeLessThanOrEqual(Math.max(...full) + 1e-9);
      }
    }
  });
  it('la couche de vérification (géométrie, anatomie, style, famille) ne signale rien sur 40 graines × 3 familles', () => {
    for (const [name, f] of Object.entries(fams)) for (const s of SEEDS) { const S = f(s); const is = verifyPass41(S, buildSleek(S)); expect(is, `${name} ${s} : ${is.map((i) => i.layer + ' ' + i.detail).join(' | ')}`).toEqual([]); }
  });
  it('STYLE mesuré : le bout garde ≥ 56 % de sa largeur (p05) avec `hem`, contre une médiane ≤ 39 % sans ; la borne sépare les deux populations', () => {
    for (const [name, f] of Object.entries(fams)) {
      const on: number[] = []; const off: number[] = [];
      for (const s of SEEDS) { const S = f(s); for (const [dst, spec] of [[on, S], [off, { ...S, hem: undefined }]] as const) for (const c of buildSleek(spec as SleekSpec).curt) (dst as number[]).push(tipRoundness(c.clump)); }
      expect(q(on, 0.05), `${name} avec hem`).toBeGreaterThan(TIP_ROUND_MIN); expect(q(off, 0.5), `${name} sans hem`).toBeLessThan(TIP_ROUND_MIN);
    }
  });
  it('TÉMOINS NÉGATIFS : la vérification refuse un bout pointu, une couche remontée au-dessus de la mâchoire, un descripteur hors plage', () => {
    const S = bobToSleek(sampleBob(3)); const H = S.hem as NonNullable<SleekSpec['hem']>;
    const pointu = { ...S, hem: { ...H, cap: 1.0 } }; expect(verifyPass41(pointu, buildSleek(pointu)).some((i) => i.layer === 'style')).toBe(true);
    const hors = { ...S, hem: { ...H, cap: 9 } }; expect(verifyPass41(hors, buildSleek(hors)).some((i) => i.layer === 'family' && /hem\.cap/.test(i.detail))).toBe(true);
    const haut = { ...S, hem: { ...H, offs: [[0, 0.6, 0.6, 0, 0, 0], [0, 0.6, 0.6, 0, 0, 0]] as unknown as typeof H.offs } };
    const is = verifyPass41(haut, buildSleek(haut)); expect(is.some((i) => i.layer === 'anatomy'), is.map((i) => i.detail).join(' | ')).toBe(true);
  });
  it('bout arrondi (`tipShape`) : absent = effilement d\'avant (identique) ; p = 2 = quart de cercle, plus large que le fuseau au même point', () => {
    const o = { root: [0, 0] as [number, number], tip: [0, 1] as [number, number], fanTop: 0, fanTip: 0, w0: 0.1, tail: 0.3 };
    const a = makeClump({ ...o, tipShape: undefined } as never); const b = makeClump(o as never); expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const r = makeClump({ ...o, tipShape: 2 } as never); expect(widthAt(r, 0.97)).toBeGreaterThan(widthAt(a, 0.97)); expect(widthAt(r, 1)).toBeLessThan(0.02);
  });
});

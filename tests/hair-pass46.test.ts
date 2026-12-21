import { describe, expect, it } from 'vitest';
import { napeHemOffset } from '../src/hair-grammar/bob/profile';
import { sampleBob, bobToSleek } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { MIN_TIPS, napeHem46, napeStyle, sampleNape46, type Nape46Spec } from '../src/hair-grammar/sleek/nape46';
import { N46, nape46Metrics, verifyPass46 } from '../src/hair-grammar/sleek/verify46';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import type { SleekSpec } from '../src/hair-grammar/sleek/spec';
import { legacy44 } from './pass44-regime';

/** Passe 46 (docs/HAIR-PASS46.md) : ourlet de nuque en grands lobes irréguliers (carré, carré ondulé, long ondulé). */
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const FEW = Array.from({ length: 24 }, (_, i) => i + 1);
const fams: Record<string, (s: number) => SleekSpec> = { carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const med = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] as number;
/** Scie synthétique : 6 lobes de même largeur, même creux, pointe centrée : exactement ce que faisait l'ancien ourlet. */
const SAW: Nape46Spec = { tips: Array.from({ length: 6 }, () => ({ w: 1 / 6, skew: 0.5, lift: 0.01, qL: 1.2, qR: 1.2, valley: 0.05 })), endValley: 0.05, tilt: 0 };
/** Aplat synthétique : creux quasi nuls : aucune pointe lisible. */
const FLAT: Nape46Spec = { tips: Array.from({ length: 5 }, (_, i) => ({ w: 0.2, skew: 0.5, lift: 0.01 * (i % 2), qL: 2.5, qR: 2.5, valley: 0.004 })), endValley: 0.004, tilt: 0 };

describe('passe 46 — ourlet de nuque en grands lobes irréguliers', () => {
  it('REJEU : sans `nape46`, les familles redonnent l\'ourlet de la passe 45 (le régime 44 le retire)', () => {
    for (const [name, f] of Object.entries(fams)) for (const s of [1, 2, 3]) { const S = f(s); expect(S.nape46, name).toBeDefined(); expect(legacy44(S).nape46, name).toBeUndefined(); }
    // l'octet pour octet de la sortie est garanti par les empreintes de tests/hair-pass45.test.ts (régime 44, `nape46` retiré)
  });
  it('invariants du décalage (200 graines) : fini, ≤ 0, nul aux deux bouts, sans falaise', () => {
    for (const s of SEEDS) {
      const f = napeHem46(sampleNape46(s)); expect(Math.abs(f(0)), `graine ${s}`).toBeLessThan(1e-9); expect(Math.abs(f(1)), `graine ${s}`).toBeLessThan(1e-6);
      let prev = f(0); for (let i = 1; i <= 600; i++) { const v = f(i / 600); expect(Number.isFinite(v)).toBe(true); expect(v).toBeLessThanOrEqual(1e-12); expect(Math.abs(v - prev), `graine ${s} a=${i / 600}`).toBeLessThan(0.02); prev = v; }
    }
  });
  it('déterminisme : même graine, même spécification', () => { for (const s of [1, 17, 99]) expect(JSON.stringify(sampleNape46(s))).toBe(JSON.stringify(sampleNape46(s))); });
  it('lecture (400 graines, MÊME estimateur avant / après) : moins périodique, largeurs inégales, pointes lisibles', () => {
    const N = 400; const old = Array.from({ length: N }, (_, i) => napeStyle(napeHemOffset({ seed: i + 1 } as never))); const neu = Array.from({ length: N }, (_, i) => napeStyle(napeHem46(sampleNape46(i + 1))));
    const pOld = med(old.map((r) => r.periodicity)); const pNew = med(neu.map((r) => r.periodicity));
    expect(pOld - pNew, `périodicité médiane ${pOld.toFixed(2)} → ${pNew.toFixed(2)}`).toBeGreaterThan(0.1);
    expect(neu.filter((r) => r.n >= MIN_TIPS).length / N, 'au moins 3 pointes').toBeGreaterThan(0.98);
    expect(neu.filter((r) => r.n < 2).length, 'jamais moins de 2 pointes').toBe(0);
    // largeurs de lobes franchement inégales dans la spécification (l'ancien : cellules égales, cv = 0)
    const cv = (a: number[]): number => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / m; };
    expect(med(SEEDS.map((s) => cv(sampleNape46(s).tips.map((t) => t.w)))), 'cv médian des largeurs').toBeGreaterThan(0.25);
  });
  it('la couche de vérification est SILENCIEUSE sur la sortie des 3 familles (24 graines) et mesure sur l\'anneau construit', () => {
    for (const [name, f] of Object.entries(fams)) for (const s of FEW) {
      const S = f(s); const B = buildSleek(S); expect(verifyPass46(S, B), `${name} ${s}`).toEqual([]);
      const m = nape46Metrics(B); expect(m.finite).toBe(true); expect(m.samples).toBeGreaterThan(150); expect(m.maxStep).toBeLessThanOrEqual(N46.maxStep);
      expect(verifySleek(S, sleekProfileOf(B)).filter((i) => /ourlet de nuque|pointe\(s\) de nuque|pointes de nuque/.test(i.detail)), `${name} ${s} via verifySleek`).toEqual([]);
    }
  });
  it('la couche DÉTECTE : une scie et un aplat sont refusés (sinon « 0 problème » ne prouve rien)', () => {
    const base = fams['carré']!(3);
    const saw = verifyPass46({ ...base, nape46: SAW }, buildSleek({ ...base, nape46: SAW })); expect(saw.some((i) => i.layer === 'style' && /scie/.test(i.detail)), JSON.stringify(saw)).toBe(true);
    const flat = verifyPass46({ ...base, nape46: FLAT }, buildSleek({ ...base, nape46: FLAT })); expect(flat.some((i) => i.layer === 'style' && /pointe\(s\) lisible/.test(i.detail)), JSON.stringify(flat)).toBe(true);
  });
  it('sans `nape46` (ou sans nuque en mèches) : aucune exigence', () => {
    const base = fams['carré']!(3); expect(verifyPass46({ ...base, nape46: undefined }, buildSleek({ ...base, nape46: undefined }))).toEqual([]);
  });
});

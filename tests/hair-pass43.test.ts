import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { Clump } from '../src/hair-grammar/hime/clump';
import { containClump, containLocks, snapClump, CONTAIN } from '../src/hair-grammar/sleek/contain';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { sampleBob } from '../src/hair-grammar/bob/spec';
import { type SleekSpec } from '../src/hair-grammar/sleek/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { CONTAIN43, domeMetrics, skullExcess, verifyPass43 } from '../src/hair-grammar/sleek/verify43';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

const fams: Record<string, (s: number) => SleekSpec> = { longs: sampleSleek, carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
const off = (S: SleekSpec): SleekSpec => ({ ...S, contain: undefined });
const metrics = (S: SleekSpec): ReturnType<typeof domeMetrics> => { const B = buildSleek(S); return domeMetrics(S, B, sleekProfileOf(B)); };
/** Empreintes de la sortie de la PASSE 42 (profil complet de 12 graines), prises sur HEAD avant la passe 43 (git worktree sur d50dea5). */
const FP42: Record<string, string> = { longs: '72585ed93e2f47b8', carré: '1a778412fa451639', 'carré ondulé': 'f4d2969d9b57af65', 'long ondulé': '4def30954b4644bd' };
const fp = (f: (s: number) => SleekSpec): string => { const h = createHash('sha256'); for (const s of SEEDS) h.update(JSON.stringify(sleekProfileOf(buildSleek(off(f(s)))))); return h.digest('hex').slice(0, 16); };
/** Mèche synthétique : arc posé sur le dôme, large, qui en sort (le cas mesuré : calotte à demi-largeur 0,05 H). */
const dome = { domeTop: -0.3, tSide: 0.28, rD: 0.45 } as unknown as SleekSpec;
const arc = (w: number): Clump => { const c: [number, number][] = []; const ws: number[] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * 1.3; c.push([0.45 * Math.sin(a), 0.28 - 0.58 * Math.cos(a)]); ws.push(w); } return { c, w: ws, len: 1 }; };

describe('passe 43 — mèches de calotte contenues dans le dôme (le dépassement dessinait la silhouette : escalier à la raie, croissant d\'encre mort de l\'autre côté)', () => {
  it('REJEU : sans `contain`, les 4 familles redonnent les octets de la passe 42 (12 graines chacune, empreintes prises sur le code d\'avant)', () => {
    for (const [name, f] of Object.entries(fams)) expect(fp(f), name).toBe(FP42[name]);
  });
  it('les familles échantillonnées posent `contain` (carré et ondulés héritent de `sampleSleek`)', () => { for (const [name, f] of Object.entries(fams)) expect(f(1).contain, name).toEqual({ margin: 0.004 }); });
  it('containClump : une mèche qui sort du dôme y est ramenée (bords à la marge près) ; largeur, longueur et nombre d\'échantillons ne changent pas', () => {
    const cl = arc(0.1); const before = Math.max(...cl.c.flatMap((c) => [skullExcess(dome, [c[0] + 0.05, c[1]]), skullExcess(dome, [c[0], c[1] - 0.05]), skullExcess(dome, [c[0] - 0.05, c[1]])]));
    expect(before).toBeGreaterThan(0.02);
    const out = containClump(dome, cl); expect(out.c.length).toBe(cl.c.length); expect(out.w).toBe(cl.w); expect(out.len).toBe(cl.len);
    for (let i = 0; i < out.c.length; i++) { const c = out.c[i]!; const a = out.c[Math.max(0, i - 1)]!; const b = out.c[Math.min(out.c.length - 1, i + 1)]!; const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = -(b[1] - a[1]) / m; const ny = (b[0] - a[0]) / m; const h = out.w[i]! / 2; for (const k of [-1, 1]) expect(skullExcess(dome, [c[0] + nx * h * k, c[1] + ny * h * k]), `échantillon ${i}`).toBeLessThan(0.006); }
  });
  it('containClump : une mèche déjà dedans est rendue telle quelle (même objet) ; le décalage n\'a pas d\'angle (écart de courbure borné)', () => {
    const small = { c: arc(0.1).c.map(([x, y]) => [x * 0.5, y * 0.5 + 0.1] as [number, number]), w: new Array(21).fill(0.02), len: 1 } as Clump; expect(containClump(dome, small)).toBe(small);
    const out = containClump(dome, arc(0.1)); const src = arc(0.1); const sh = out.c.map((p, i) => Math.hypot(p[0] - src.c[i]![0], p[1] - src.c[i]![1])); for (let i = 1; i < sh.length; i++) expect(Math.abs(sh[i]! - sh[i - 1]!), `pas ${i}`).toBeLessThan(0.02);
  });
  it('snapClump : une mèche externe restée en deçà du dôme est calée sur le bord (rattrapage borné) ; une mèche qui dépasse est rentrée', () => {
    // marge = distance du bord EXTÉRIEUR de la mèche à l'ellipse (> 0 : dedans), mesurée sur les échantillons au-dessus de l'équateur dont la mèche n'est pas une pointe
    const inner = { c: arc(0.1).c.map(([x, y]) => [x * 0.8, y * 0.8 + 0.06] as [number, number]), w: new Array(21).fill(0.1), len: 1 } as Clump;
    const room = (cl: Clump): number[] => cl.c.flatMap((c, i) => { if (c[1] >= dome.tSide - 0.02) return []; const d = Math.hypot(c[0], c[1] - dome.tSide); const r = Math.hypot(c[0] / dome.rD, (c[1] - dome.tSide) / (dome.tSide - dome.domeTop)); return [d / r - d - cl.w[i]! / 2]; });
    const before = room(inner); const out = snapClump(dome, inner); const after = room(out);
    expect(Math.min(...before)).toBeGreaterThan(0.03);   // départ : nettement en deçà du dôme
    expect(Math.max(...after)).toBeLessThan(Math.max(...before) - 0.03); expect(Math.min(...after)).toBeGreaterThan(-0.012);   // calée près du bord, sans en sortir de plus de la tolérance
    const over = snapClump(dome, arc(0.1)); expect(Math.min(...room(over))).toBeGreaterThan(Math.min(...room(arc(0.1))));   // une mèche qui dépasse est rentrée
  });
  it('containLocks : sans `S.contain` le même tableau (aucun objet recréé)', () => { const L = [{ clump: arc(0.1), layer: 1 as const, s: 0, sg: 1 as const }]; expect(containLocks(dome, L)).toBe(L); });
  it('GÉOMÉTRIE mesurée (12 graines × 4 familles) : sans contenance, des pièces de calotte dépassent la masse d\'encre de plus de la borne ; avec, plus aucune', () => {
    for (const [name, f] of Object.entries(fams)) {
      const A = SEEDS.map((s) => metrics(off(f(s)))); const B = SEEDS.map((s) => metrics(f(s)));
      expect(Math.max(...A.map((m) => m.outMax)), `${name} avant`).toBeGreaterThan(CONTAIN43.tol * 2); expect(Math.max(...A.map((m) => m.outFrac)), `${name} avant`).toBeGreaterThan(CONTAIN43.outFrac * 5);
      expect(Math.max(...B.map((m) => m.outMax)), name).toBeLessThanOrEqual(CONTAIN43.tol); expect(Math.max(...B.map((m) => m.outFrac)), name).toBeLessThanOrEqual(CONTAIN43.outFrac);
    }
  });
  it('ANATOMIE mesurée : le bord des mèches reste dans l\'ellipse du crâne ; aucun échantillon déplacé de plus de la borne (la mèche naît toujours à la raie)', () => {
    for (const [name, f] of Object.entries(fams)) {
      expect(Math.max(...SEEDS.map((s) => metrics(off(f(s))).skullMax)), `${name} avant`).toBeGreaterThan(CONTAIN43.tol);
      const B = SEEDS.map((s) => metrics(f(s))); expect(Math.max(...B.map((m) => m.skullMax)), name).toBeLessThanOrEqual(CONTAIN43.tol); expect(Math.max(...B.map((m) => m.shiftMax)), name).toBeLessThanOrEqual(CONTAIN43.shift);
    }
  });
  it('STYLE mesuré : contenir SEUL fait chuter la couverture du dôme ; avec le calage de la mèche externe elle dépasse celle d\'avant et aucun côté ne reste mort', () => {
    for (const [name, f] of Object.entries(fams)) {
      const B = SEEDS.map((s) => metrics(f(s))); const med = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!; const A = SEEDS.map((s) => metrics(off(f(s))));
      expect(Math.min(...B.map((m) => m.cover)), name).toBeGreaterThanOrEqual(CONTAIN43.cover); expect(Math.min(...B.map((m) => Math.min(m.coverL, m.coverR))), name).toBeGreaterThanOrEqual(CONTAIN43.coverSide);
      expect(med(B.map((m) => m.cover)), `${name} couverture médiane`).toBeGreaterThan(med(A.map((m) => m.cover)));
    }
  });
  it('la vérification 43 SIGNALE une tête dont les mèches ne sont pas contenues (spécification avec `contain`, mèches sans) et laisse passer les têtes générées', () => {
    const S = fams['carré']!(1); const bad = buildSleek(off(S)); const issues = verifyPass43(S, bad, sleekProfileOf(bad));
    expect(issues.some((i) => i.layer === 'geometry')).toBe(true); expect(issues.some((i) => i.layer === 'anatomy')).toBe(true);
    expect(verifyPass43(off(S), bad, sleekProfileOf(bad))).toEqual([]);   // sans `contain` : aucune exigence
    for (const [name, f] of Object.entries(fams)) for (const s of [1, 2, 3]) expect(verifySleek(f(s)).filter((i) => /dôme|crâne|calotte|raie|liseré/.test(i.detail)), `${name} ${s}`).toEqual([]);
  });
  it('constantes : la marge de la contenance est celle de la tolérance de la vérification (marge < tolérance)', () => { expect(CONTAIN.margin).toBeLessThan(CONTAIN43.tol); });
});

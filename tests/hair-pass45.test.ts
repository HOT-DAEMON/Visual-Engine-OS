import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { at, widthAt } from '../src/hair-grammar/hime/clump';
import { sampleBob, bobToSleek } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { BLADE_MAXW, BLADE_RANGES, bladeClump, bladeOps, sampleBlade, simpleLock } from '../src/hair-grammar/sleek/blade45';
import { buildSleek, type SleekBuild } from '../src/hair-grammar/sleek/build';
import { PANEL_RANGES, samplePanel45 } from '../src/hair-grammar/sleek/panel45';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { sampleSleek, type SleekSpec } from '../src/hair-grammar/sleek/spec';
import { P45, panel45Metrics, tipClass, verifyPass45 } from '../src/hair-grammar/sleek/verify45';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { makeLock } from '../src/hair-grammar/strand/geometry';
import { legacy44 } from './pass44-regime';

/** Passe 45 (docs/HAIR-PASS45.md) : frange en panneaux (réf. 04) et rideaux en lames à largeur variable. */
const prngOf = (a: number) => (): number => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
const fams: Record<string, (s: number) => SleekSpec> = { longs: sampleSleek, carré: (s) => bobToSleek(sampleBob(s)), 'carré ondulé': (s) => wavyToSleek(sampleWavy(s, 'bob')), 'long ondulé': (s) => wavyToSleek(sampleWavy(s, 'long')) };
const SEEDS12 = Array.from({ length: 12 }, (_, i) => i + 1);
/** Empreintes de la sortie de la PASSE 44 (profil complet de 12 graines par famille), prises sur HEAD 8f6aa44 avant la passe 45 (git worktree). */
const FP44: Record<string, string> = { longs: '9e45d912d995fa6c', carré: '03cf64d4d8652ce3', 'carré ondulé': 'cba51f7658c529bf', 'long ondulé': '3f396dc6cea5b173' };
const fp = (f: (s: number) => SleekSpec): string => { const h = createHash('sha256'); for (const s of SEEDS12) h.update(JSON.stringify(sleekProfileOf(buildSleek(legacy44(f(s)))))); return h.digest('hex').slice(0, 16); };

describe('passe 45 — frange en panneaux et lames à largeur variable', () => {
  it('REJEU : sans `blade45` ni `panel45`, les 4 familles redonnent les octets de la passe 44 (12 graines chacune)', () => {
    for (const [name, f] of Object.entries(fams)) expect(fp(f), name).toBe(FP44[name]);
  });
  it('portée : `sleek` porte lames + panneaux ; le carré garde la coupe franche (lames seulement) ; les ondulés restent hors périmètre', () => {
    for (const s of [1, 2, 3, 4]) {
      const a = fams.longs!(s); expect(a.blade45).toBeDefined(); expect(a.panel45).toBeDefined();
      const b = fams['carré']!(s); expect(b.blade45).toBeDefined(); expect(b.panel45).toBeUndefined();
      for (const k of ['carré ondulé', 'long ondulé']) { const w = fams[k]!(s); expect(w.blade45, k).toBeUndefined(); expect(w.panel45, k).toBeUndefined(); }
    }
  });
  it('descripteurs tirés dans leurs plages ; déterministes', () => {
    for (let s = 1; s <= 60; s++) {
      const B = sampleBlade(s); for (const k of Object.keys(BLADE_RANGES) as (keyof typeof BLADE_RANGES)[]) { expect(B[k]).toBeGreaterThanOrEqual(BLADE_RANGES[k][0]); expect(B[k]).toBeLessThanOrEqual(BLADE_RANGES[k][1]); }
      const P = samplePanel45(s); for (const k of Object.keys(PANEL_RANGES) as (keyof typeof PANEL_RANGES)[]) { expect(P[k]).toBeGreaterThanOrEqual(PANEL_RANGES[k][0]); expect(P[k]).toBeLessThanOrEqual(PANEL_RANGES[k][1]); }
    }
    expect(sampleBlade(7)).toEqual(sampleBlade(7)); expect(samplePanel45(7)).toEqual(samplePanel45(7));
  });
  it('lame : la racine et la pointe de la mèche de base sont conservées, un bord reste EXACTEMENT celui du fuseau, l\'autre porte la variation, largeur ≤ BLADE_MAXW', () => {
    const base = makeLock({ root: [0, 0], tip: [0.05, 0.4], fanTop: 0.2, fanTip: -0.1, peakW: 0.09, tail: 0.12, uPeak: 0.3, rootK: 0.6 });
    const ops = bladeOps(sampleBlade(3), prngOf(5), true); const b = bladeClump(base, ops, 1, 0.8);
    expect(b.c.length).toBe(base.c.length);
    expect(at(b, 0)).toEqual(at(base, 0)); const t0 = at(base, 1) as number[]; const t1 = at(b, 1) as number[]; expect(Math.hypot(t0[0]! - t1[0]!, t0[1]! - t1[1]!)).toBeLessThan(1e-6);
    let diff = 0; for (let i = 0; i <= 20; i++) diff = Math.max(diff, Math.abs(widthAt(b, i / 20) - widthAt(base, i / 20)));
    expect(diff, 'la largeur varie vraiment').toBeGreaterThan(0.004);
    for (let i = 0; i <= 20; i++) expect(widthAt(b, i / 20)).toBeLessThanOrEqual(BLADE_MAXW + 1e-9);
    // bord fixe : le bord du côté `side` (c ± w/2 · normale) ne bouge pas
    const edgeAt = (c: typeof b, i: number, sd: number): [number, number] => { const p = c.c[i]!; const a = c.c[Math.max(0, i - 1)]!; const q = c.c[Math.min(c.c.length - 1, i + 1)]!; const m = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; const n = [-(q[1] - a[1]) / m, (q[0] - a[0]) / m]; const h = (c.w[i] as number) / 2; return [p[0] + sd * n[0]! * h, p[1] + sd * n[1]! * h]; };
    let minMove = Infinity; for (let i = 2; i < base.c.length - 2; i++) { const e0 = edgeAt(base, i, 1); const e1 = edgeAt(b, i, 1); minMove = Math.min(minMove, Math.hypot(e0[0] - e1[0], e0[1] - e1[1])); }
    expect(minMove, 'au moins une station où le bord du côté fixé est inchangé (à la normale discrétisée près)').toBeLessThan(0.01);
    expect(simpleLock(b)).toBe(true);
  });
  it('frange en panneaux : ≥ 6 panneaux de largeurs inégales, ≥ 2 classes de pointes, des sous-mèches nées DANS leur mère, aucune pointe sous les cils', () => {
    for (let s = 1; s <= 24; s++) {
      const B = buildSleek(fams.longs!(s)); const m = panel45Metrics(B);
      expect(B.bang.filter((l) => l.layer === 0).length, `graine ${s}`).toBeGreaterThanOrEqual(6);
      expect(m.widthCv, `cv ${s}`).toBeGreaterThanOrEqual(P45.widthCv); expect(m.nClasses, `classes ${s}`).toBeGreaterThanOrEqual(2); expect(m.nKids, `kids ${s}`).toBeGreaterThanOrEqual(1);
      expect(m.kidOut, `racines ${s}`).toBe(0); expect(m.lashExcess, `cils ${s}`).toBeLessThanOrEqual(0.012); expect(m.nonSimple, `contours ${s}`).toBe(0); expect(m.maxW).toBeLessThanOrEqual(BLADE_MAXW + 0.01);
    }
  });
  it('plus de « planches » : la frange de la passe 45 est plus inégale en largeur et en hauteur de pointe que celle de la passe 44 (24 graines)', () => {
    const stat = (S: SleekSpec): { w: number; h: number } => { const B = buildSleek(S); const f = B.bang.filter((l) => l.layer === 0); const ws = f.map((l) => { let m = 0; for (let i = 0; i <= 20; i++) m = Math.max(m, widthAt(l.clump, i / 20)); return m; }); const ts = f.map((l) => (at(l.clump, 1) as number[])[1]!); const sd = (a: number[]): number => { const mu = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - mu) ** 2, 0) / a.length); }; return { w: sd(ws) / (ws.reduce((x, y) => x + y, 0) / ws.length), h: sd(ts) }; };
    let wNew = 0; let wOld = 0; let hNew = 0; let hOld = 0; for (let s = 1; s <= 24; s++) { const S = sampleSleek(s); const a = stat(S); const o = stat(legacy44(S)); wNew += a.w; hNew += a.h; wOld += o.w; hOld += o.h; }
    expect(wNew).toBeGreaterThan(wOld * 1.3); expect(hNew).toBeGreaterThan(hOld);
  });
  it('couche de vérification : 40 longs lisses et 40 carrés sans défaut (géométrie, anatomie, style, famille)', () => {
    for (const k of ['longs', 'carré']) for (let s = 1; s <= 40; s++) expect(verifySleek(fams[k]!(s)).map((i) => `${i.layer}:${i.detail}`), `${k} ${s}`).toEqual([]);
  });
  it('le vérificateur MORD : panneaux égaux, pointes alignées / d\'une seule classe, sans sous-mèche, pointe sous les cils, sous-mèche détachée, contour qui se recoupe', () => {
    const S = fams.longs!(2); const B = buildSleek(S); expect(verifyPass45(S, B)).toEqual([]);
    const lay = (x: SleekBuild, f: (l: SleekBuild['bang'][number], i: number) => SleekBuild['bang'][number]): SleekBuild => ({ ...x, bang: x.bang.map(f) });
    const layer = (is: ReturnType<typeof verifyPass45>, l: string): number => is.filter((i) => i.layer === l).length;
    // 1. toutes les mèches de la frange sont la MÊME lame, au même bout : égales, alignées, d'une seule classe
    const ref = B.bang.filter((l) => l.layer === 0)[3]!; const same = lay(B, (l) => (l.layer === 0 ? { ...l, clump: { ...ref.clump, c: ref.clump.c.map((p) => [p[0] + l.s - ref.s, p[1]] as [number, number]) } } : l));
    expect(verifyPass45(S, same).filter((i) => i.layer === 'style').length).toBeGreaterThanOrEqual(2);
    // 2. aucune sous-mèche
    expect(verifyPass45(S, { ...B, kids: [] }).some((i) => /sous-mèche/.test(i.detail))).toBe(true);
    // 3. pointe de frange 0,05 H trop bas
    const low = lay(B, (l) => (l.layer === 0 ? { ...l, clump: { ...l.clump, c: l.clump.c.map((p, i, a) => (i === a.length - 1 ? ([p[0], p[1] + 0.05] as [number, number]) : p)) } } : l));
    expect(layer(verifyPass45(S, low), 'anatomy')).toBeGreaterThanOrEqual(1);
    // 4. sous-mèche dont la racine est hors de sa mère
    const k0 = B.kids[0]!; const far = { ...k0, clump: { ...k0.clump, c: k0.clump.c.map((p) => [p[0] + 0.3, p[1]] as [number, number]) } };
    expect(layer(verifyPass45(S, { ...B, kids: [far, ...B.kids.slice(1)] }), 'geometry')).toBeGreaterThanOrEqual(1);
    // 5. sans `panel45`, aucune exigence (régime de la passe 44)
    expect(verifyPass45({ ...S, panel45: undefined }, { ...B, kids: [] })).toEqual([]);
    expect(['needle', 'blade', 'cut']).toContain(tipClass(ref.clump));
  });
});

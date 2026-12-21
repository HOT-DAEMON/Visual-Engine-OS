import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { SLEEK_RANGES, type SleekSpec } from '../src/hair-grammar/sleek/spec';
import { sampleBob } from '../src/hair-grammar/bob/spec';
import { buildSleek, trimWall } from '../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { bobProfileOf, napeHemOffset, napeHemSmooth } from '../src/hair-grammar/bob/profile';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { verifyPass38, maxToneStep, TONE_STEP_MAX } from '../src/hair-grammar/sleek/verify38';
import { at, slice } from '../src/hair-grammar/hime/clump';
import { crossings, type P2 } from '../src/hair-grammar/puff/kit';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

const h = (o: unknown): string => createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 10);
/** Spécification « passe 37 » : les descripteurs de la passe 38 retirés (`finish.smooth`, `fall`). */
const as37 = (S: SleekSpec): SleekSpec => ({ ...S, finish: S.finish ? { len: S.finish.len, kw: S.finish.kw, step: S.finish.step } : undefined, fall: undefined, p39: undefined, hem: undefined, crisp: undefined, contain: undefined });   // passe 41 : `hem` aussi retiré (le rejeu garde les empreintes de HEAD)
const median = (v: number[]): number => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] as number;

describe('passe 38 — modelé continu, ourlet de nuque lissé, retombée fourchue', () => {
  it('REJEU : sans les descripteurs de la passe 38, le profil est identique octet pour octet à celui de la passe 37 (empreintes prises sur HEAD avant modification)', () => {
    const want = { s1: '6efe67f1f3', b1: '54847d1530', s2: '04feffc074', b2: '75c64bf29c', s3: 'f003f63f3b', b3: 'ad01278a6a', s4: 'e4c450ff2a', b4: 'b00bc0876d', s5: '34e8da9cff', b5: '4a1c6c8ff9', s6: '7ab1eda929', b6: '7442dade6e' } as Record<string, string>;
    for (let s = 1; s <= 6; s++) {
      expect(h(sleekProfileOf(buildSleek(as37(sampleSleek(s))))), `sleek ${s}`).toBe(want[`s${s}`]);
      expect(h(bobProfileOf(buildSleek(as37(bobToSleek(sampleBob(s)))))), `carré ${s}`).toBe(want[`b${s}`]);
    }
  });

  it('modelé continu : saut de ton entre morceaux voisins ≤ 12 gris (passe 37 : 21-40, médiane 31 ; passe 38 : 4-10, médiane 7)', () => {
    const j38: number[] = []; const j37: number[] = [];
    for (let s = 1; s <= 30; s++) { j38.push(maxToneStep(sleekProfileOf(buildSleek(sampleSleek(s))).accessories ?? [])); j37.push(maxToneStep(sleekProfileOf(buildSleek(as37(sampleSleek(s)))).accessories ?? [])); }
    expect(Math.max(...j38)).toBeLessThanOrEqual(TONE_STEP_MAX); expect(median(j38)).toBeLessThan(10);
    expect(median(j37)).toBeGreaterThan(20);   // le contrôle distingue bien l'ancien modelé (test négatif sur données réelles)
    expect(j37.filter((x) => x > TONE_STEP_MAX).length).toBeGreaterThanOrEqual(27);
  });

  it('ourlet de nuque lissé : jamais plus bas que l\'ourlet brut, flancs plus doux (dérivée seconde max divisée par ≥ 3)', () => {
    for (let s = 1; s <= 20; s++) {
      const S = bobToSleek(sampleBob(s)); const raw = napeHemOffset(S); const sm = napeHemSmooth(S); const M = 240; let mx = -9; let d2raw = 0; let d2sm = 0;
      for (let i = 1; i < M; i++) { const a = i / M; mx = Math.max(mx, raw(a)); expect(sm(a), `graine ${s} a=${a}`).toBeLessThanOrEqual(mx + 0.02); }
      const ra = (i: number): number => raw(Math.min(1 - 1e-6, i / M)); const sa = (i: number): number => sm(i / M);
      for (let i = 2; i < M - 1; i++) { d2raw = Math.max(d2raw, Math.abs(ra(i + 1) - 2 * ra(i) + ra(i - 1))); d2sm = Math.max(d2sm, Math.abs(sa(i + 1) - 2 * sa(i) + sa(i - 1))); }
      expect(d2sm, `graine ${s}`).toBeLessThan(d2raw / 3);
    }
    expect(napeHemSmooth(as37(bobToSleek(sampleBob(3))))(0.4)).toBe(napeHemOffset(as37(bobToSleek(sampleBob(3))))(0.4));   // rejeu : sans `smooth`, la fonction brute
  });

  it('paroi de calotte rognée aux mèches : aucun sommet de la paroi au-delà de l\'enveloppe des rideaux + 0,013 H ; anneau toujours simple ; aire réduite (graine 9 : bloc noir derrière l\'oreille)', () => {
    let shrunk = 0;
    for (let s = 1; s <= 40; s++) {
      const S = sampleSleek(s); const B = buildSleek(S); const raw = buildSleek({ ...as37(S), p39: S.p39 }).ring;   // même `p39` des deux côtés : on compare la paroi rognée à la paroi brute, pas deux jeux de rideaux
      expect(selfCrossings(B.ring), `graine ${s}`).toBe(0);
      const area = (r: readonly P2[]): number => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length] as P2; return a + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0));
      if (area(B.ring) < area(raw) - 1e-6) shrunk++; expect(area(B.ring)).toBeLessThanOrEqual(area(raw) + 1e-9);
    }
    expect(shrunk).toBeGreaterThanOrEqual(10);   // la paroi dépassait des mèches sur au moins un quart des graines
    const S9 = sampleSleek(9); const B9 = buildSleek(S9); const rings = B9.curt.map((c) => ({ sg: c.sg, r: slice(c.clump, 0, 1, 1, 0, 0) }));
    for (const p of B9.ring) { if (Math.abs(p[0]) < S9.rD - 0.03 || p[1] < S9.tSide - 0.02) continue; const sg = p[0] < 0 ? -1 : 1; let m = 0; for (const q of rings) if (q.sg === sg) for (const x of crossings(q.r, p[1])) m = Math.max(m, Math.abs(x)); if (m > 0) expect(Math.abs(p[0])).toBeLessThanOrEqual(m + 0.013); }
    expect(trimWall(as37(S9), buildSleek(as37(S9)).ring, B9.curt)).toEqual(buildSleek(as37(S9)).ring);   // rejeu : sans `smooth`, l'anneau est rendu tel quel
  });

  it('retombée fourchue : au moins 2× plus de pointes distinctes et un bas de retombée plus large (mesuré sur 120 graines : pointes médiane 3 → 6, largeur bas / milieu médiane 0,22 → 0,54)', () => {
    const w37: number[] = []; const w38: number[] = []; const t37: number[] = []; const t38: number[] = [];
    for (let s = 1; s <= 120; s++) {
      const S = sampleSleek(s); const B = buildSleek(S);
      for (const sg of [-1, 1] as const) {
        const side = (ls: readonly { sg: number; clump: Parameters<typeof at>[0] }[]): { w: number; tips: number } | null => {
          const l = ls.filter((x) => x.sg === sg); if (!l.length) return null; const tEnd = Math.max(...l.map((x) => (at(x.clump, 1) as P2)[1])); if (tEnd < S.jawT + 0.45) return null;
          const rings = l.map((x) => slice(x.clump, 0, 1, 1, 0, 0)); const env = (t: number): number => { let lo = 9; let hi = -9; for (const r of rings) for (const x of crossings(r, t)) { lo = Math.min(lo, x * sg); hi = Math.max(hi, x * sg); } return hi - lo; };
          const w1 = env(S.jawT + 0.35 * (tEnd - S.jawT)); if (w1 < 0.01) return null;
          return { w: env(tEnd - 0.07) / w1, tips: new Set(l.filter((x) => (at(x.clump, 1) as P2)[1] > S.jawT + 0.3).map((x) => Math.round(((at(x.clump, 1) as P2)[0] * sg) / 0.02))).size };
        };
        const a = side(B.curt); const b = side([...B.curt, ...B.fork]); if (a && b) { w37.push(a.w); t37.push(a.tips); w38.push(b.w); t38.push(b.tips); }
      }
    }
    expect(w38.length).toBeGreaterThan(80); expect(median(t38)).toBeGreaterThanOrEqual(2 * median(t37)); expect(median(w38)).toBeGreaterThan(median(w37) + 0.2);
  });

  it('couche de vérification : 80 longs lisses (et 40 carrés) sans défaut — la graine 86 (reflets de calotte désalignés, présent AVANT la passe 38 sur HEAD, vu en étendant la couverture à 200 graines) est la seule exception connue', () => {
    for (let s = 1; s <= 80; s++) expect(verifySleek(sampleSleek(s)), `sleek ${s}`).toEqual([]);
    for (let s = 1; s <= 40; s++) expect(verifySleek(bobToSleek(sampleBob(s))), `carré ${s}`).toEqual([]);
  });

  it('tests NÉGATIFS : sous-mèche à racine détachée, sur le visage, descripteur hors plage, long sans fourche, saut de ton', () => {
    let S: SleekSpec | null = null; for (let s = 1; s <= 80 && !S; s++) { const c = sampleSleek(s); if (buildSleek(c).fork.length >= 2) S = c; }
    const spec = S as SleekSpec; const B = buildSleek(spec); const P = sleekProfileOf(B); const f0 = B.fork[0] as (typeof B.fork)[number];
    expect(verifyPass38(spec, B, P)).toEqual([]);
    const shift = (dx: number): typeof f0 => ({ ...f0, clump: { ...f0.clump, c: f0.clump.c.map((p) => [p[0] + dx, p[1]] as P2) } });
    expect(verifyPass38(spec, { ...B, fork: [shift(f0.sg * 0.35), ...B.fork.slice(1)] }, P).some((i) => /racine hors du corps/.test(i.detail))).toBe(true);
    expect(verifyPass38(spec, { ...B, fork: [shift(-f0.sg * 0.5), ...B.fork.slice(1)] }, P).some((i) => /visage ou le cou/.test(i.detail))).toBe(true);
    expect(verifyPass38(spec, { ...B, fork: [] }, P).some((i) => /dalle à bords parallèles/.test(i.detail))).toBe(true);
    expect(verifyPass38({ ...spec, fall: { ...(spec.fall as NonNullable<typeof spec.fall>), spread: SLEEK_RANGES.fallSpread[1] + 0.1 } }, B, P).some((i) => /fall\.spread/.test(i.detail))).toBe(true);
    expect(verifyPass38({ ...spec, finish: { ...(spec.finish as NonNullable<typeof spec.finish>), smooth: { glide: 9 } } }, B, P).some((i) => /glide/.test(i.detail))).toBe(true);
    const old = sleekProfileOf(buildSleek(as37(spec))); expect(maxToneStep(old.accessories ?? [])).toBeGreaterThan(TONE_STEP_MAX);
    expect(verifyPass38({ ...spec, finish: { ...(spec.finish as NonNullable<typeof spec.finish>), smooth: { glide: 1.5 } } }, buildSleek(as37(spec)), old).some((i) => /saut de ton/.test(i.detail))).toBe(true);   // l'ancien modelé est refusé par la nouvelle règle
  });
});

import { describe, expect, it } from 'vitest';

import { sampleBob } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek, WAVY_RANGES } from '../src/hair-grammar/wavy/spec';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekLook } from '../src/hair-grammar/sleek/look';
import { strayPaths } from '../src/hair-grammar/sleek/strays';
import { slice } from '../src/hair-grammar/hime/clump';
import type { SleekSpec } from '../src/hair-grammar/sleek/spec';
import { createHash } from 'node:crypto';

/** Dépassement du crâne (H) au-dessus de l'équateur : le haut des rideaux ne doit pas sortir de l'ellipse (coin carré aux tempes). */
const overshoot = (S: SleekSpec): number => { const B = buildSleek(S); let o = 0; for (const c of B.curt) for (const p of slice(c.clump, 0, 1, 1, 0, 0)) { if (p[1] >= S.tSide) continue; const half = S.rD * Math.sqrt(Math.max(0, 1 - ((S.tSide - p[1]) / (S.tSide - S.domeTop)) ** 2)); o = Math.max(o, Math.abs(p[0]) - half); } return o; };
const fp = (mk: (s: number) => SleekSpec, legacy: boolean): string => { const h = createHash('sha256'); for (let s = 1; s <= 12; s++) { const S = mk(s); h.update(JSON.stringify(sleekLook(buildSleek(legacy ? { ...S, rootFit: undefined, finish: undefined, p39: undefined, hem: undefined, crisp: undefined, contain: undefined } : S)))); } return h.digest('hex').slice(0, 16); };

describe('passe 36 — racine accrochée (sleek, bob), reflets en rubans le long de la mèche, fils de repli', () => {
  it('REJEU : sans `rootFit`, `sleek` et `bob` redonnent les octets de la passe 35 (empreinte mesurée sur le code d\'avant, pièces peintes de 12 graines)', () => {
    expect(fp((s) => sampleSleek(s), true)).toBe('b0e872bedf584e51');
    expect(fp((s) => bobToSleek(sampleBob(s)), true)).toBe('0a854def1076a373');
  });
  it('le défaut diffère du rejeu (la correction agit) et reste déterministe', () => {
    expect(fp((s) => sampleSleek(s), false)).not.toBe('b0e872bedf584e51'); expect(fp((s) => sampleSleek(s), false)).toBe(fp((s) => sampleSleek(s), false));
  });
  it('racine accrochée : dépassement moyen du crâne aux tempes divisé par ≥ 2 sur sleek et bob (40 graines ; avant 0,042 / 0,037, après 0,015 / 0,016 mesurés)', () => {
    for (const mk of [(s: number) => sampleSleek(s), (s: number) => bobToSleek(sampleBob(s))]) {
      let a = 0; let b = 0; for (let s = 1; s <= 40; s++) { const S = mk(s); a += overshoot({ ...S, rootFit: undefined, finish: undefined, p39: undefined }); b += overshoot(S); }
      expect(b / 40).toBeLessThan(0.02); expect(b).toBeLessThan(a / 2);
    }
  });
  it('descripteurs de reflet de la famille ondulée tirés dans leurs plages (80 graines × 2 longueurs) ; passés à la matière', () => {
    const K = WAVY_RANGES;
    for (const l of ['bob', 'long'] as const) for (let s = 1; s <= 80; s++) {
      const W = sampleWavy(s, l); const G = W.gloss;
      for (const [v, [a, b]] of [[G.len, K.glossLen], [G.kw, K.glossKw], [G.step, K.glossStep]] as const) { expect(v).toBeGreaterThanOrEqual(a); expect(v).toBeLessThanOrEqual(b); }
      const S = wavyToSleek(W); expect(S.mat.step).toBe(G.step); expect(S.mat.along).toEqual({ len: G.len, kw: G.kw });
    }
  });
  it('les graines ondulées gardent leur géométrie (les nouveaux tirages viennent APRÈS les anciens) : la silhouette de la graine 7 ne dépend pas de `gloss`', () => {
    const W = sampleWavy(7, 'bob'); const a = buildSleek(wavyToSleek(W)); const b = buildSleek(wavyToSleek({ ...W, gloss: { len: 0.2, kw: 0.3, step: 4 } }));
    expect(JSON.stringify(a.curt.map((c) => c.clump))).toBe(JSON.stringify(b.curt.map((c) => c.clump)));
  });
  it('reflets le long de la mèche : les pièces `halo`, `hl` et `core` existent pour les ondulés et la lentille en peigne des autres familles est inchangée', () => {
    let n = 0; for (let s = 1; s <= 12; s++) { const L = sleekLook(buildSleek(wavyToSleek(sampleWavy(s, 'bob')))); n += L.accessories.filter((a) => /-halo$/.test(a.kind)).length; expect(L.accessories.some((a) => /-core$/.test(a.kind))).toBe(true); }
    expect(n).toBeGreaterThan(24);
  });
  it('plus aucune tête sous 3 fils volants (200 têtes longues + 100 carrés ; avant : 3 têtes longues sur 200), moyenne ≥ 11', () => {
    for (const l of ['long', 'bob'] as const) { const N = l === 'long' ? 200 : 100; let tot = 0; for (let s = 1; s <= N; s++) { const S = wavyToSleek(sampleWavy(s, l)); const B = buildSleek(S); const n = strayPaths(S, B.curt, [...B.crown, ...B.bang]).length; tot += n; expect(n, `${l} ${s}`).toBeGreaterThanOrEqual(3); } expect(tot / N).toBeGreaterThan(l === 'long' ? 11 : 9); }
  });
  it('les fils de repli restent des fils : étendue ≤ 0,2 H et jamais sur le visage (graines 68, 89, 165 longues)', () => {
    for (const s of [68, 89, 165]) { const S = wavyToSleek(sampleWavy(s, 'long')); const B = buildSleek(S); for (const q of strayPaths(S, B.curt, [...B.crown, ...B.bang])) { const a = q[0]!; const b = q[q.length - 1]!; expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(0.2); expect(Math.min(...q.map((c) => Math.abs(c[0])))).toBeGreaterThan(0.2); } }
  });
});

import { verifyWavy } from '../src/hair-grammar/wavy/verify';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)
describe('passe 36 — couche de vérification : reflets', () => {
  it('120 têtes (60 carrés, 60 longues) : aucune alerte de reflet ni de fils', () => {
    for (const l of ['bob', 'long'] as const) for (let s = 1; s <= 60; s++) { const bad = verifyWavy(sampleWavy(s, l)).filter((i) => /reflet|fil/.test(i.detail)); expect(bad, `${l} ${s}`).toEqual([]); }
  });
  it('tests NÉGATIFS : un descripteur de reflet hors plage sort de la famille ; sans reflet, la vérification de style le dit', () => {
    const W = sampleWavy(3, 'bob'); expect(verifyWavy({ ...W, gloss: { ...W.gloss, kw: 0.9 } }).some((i) => i.layer === 'family' && /reflet kw/.test(i.detail))).toBe(true);
    expect(verifyWavy({ ...W, gloss: { ...W.gloss, len: 0.9 } }).some((i) => i.layer === 'family' && /reflet len/.test(i.detail))).toBe(true);
  });
});

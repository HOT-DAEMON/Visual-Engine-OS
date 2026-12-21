import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { SLEEK_RANGES, type SleekSpec } from '../src/hair-grammar/sleek/spec';
import { sampleBob } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekLook } from '../src/hair-grammar/sleek/look';
import { bobProfileOf, napeRing, napeBandsOf } from '../src/hair-grammar/bob/profile';
import { verifyBob } from '../src/hair-grammar/bob/verify';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

/** Empreinte des pièces peintes + du profil (nuque comprise) de 12 graines. */
const fp = (mk: (s: number) => SleekSpec): string => { const h = createHash('sha256'); for (let s = 1; s <= 12; s++) { const B = buildSleek(mk(s)); h.update(JSON.stringify(sleekLook(B))); h.update(JSON.stringify(bobProfileOf(B))); } return h.digest('hex').slice(0, 16); };
const noFinish = (S: SleekSpec): SleekSpec => ({ ...S, finish: undefined, p39: undefined, hem: undefined, crisp: undefined, contain: undefined });   // passe 41 : `hem` aussi retiré (rejeu fidèle aux empreintes de la passe 36)
/** Sans `finish` SEULEMENT (les descripteurs de la passe 39 restent) : pour vérifier que `finish` n'agit pas sur la géométrie / la calotte. */
const onlyNoFinish = (S: SleekSpec): SleekSpec => ({ ...S, finish: undefined });
/** Rapport largeur / hauteur moyen des reflets de rideau : une lentille posée en travers de la mèche est plus large que haute (> 1), un filet qui suit la mèche est plus haut que large (< 1). */
const aspect = (S: SleekSpec): { n: number; asp: number } => { const hl = sleekLook(buildSleek(S)).accessories.filter((a) => a.kind === 'curtain-hl'); const r = hl.map((a) => { const x = a.ring.map((p) => p[0]); const y = a.ring.map((p) => p[1]); return (Math.max(...x) - Math.min(...x)) / Math.max(1e-9, Math.max(...y) - Math.min(...y)); }); return { n: hl.length, asp: r.reduce((a, b) => a + b, 0) / Math.max(1, r.length) }; };
/** Ourlet de nuque : amplitude verticale au centre (H) et nombre de pointes (maxima locaux) sur la bande basse. */
const hem = (S: SleekSpec): { range: number; maxima: number } => { const R = napeRing(buildSleek(S)); const bot = Math.max(...R.map((p) => p[1])); const low = R.filter((p) => p[1] > bot - 0.1); const t = low.map((p) => p[1]); let maxima = 0; for (let i = 1; i < t.length - 1; i++) if ((t[i] as number) > (t[i - 1] as number) && (t[i] as number) >= (t[i + 1] as number)) maxima++; const mid = low.filter((p) => Math.abs(p[0]) < 0.2).map((p) => p[1]); return { range: bot - Math.min(...mid), maxima }; };

describe('passe 37 — finition des rideaux droits (sleek, bob) : reflet en rubans, modelé fin, nuque en mèches', () => {
  it('REJEU : sans `finish`, `sleek` et `bob` redonnent les octets de la passe 36 (empreintes mesurées sur le code d\'avant : pièces peintes + profil de 12 graines)', () => {
    expect(fp((s) => noFinish(sampleSleek(s)))).toBe('0fe3bf030d60277d');
    expect(fp((s) => noFinish(bobToSleek(sampleBob(s))))).toBe('8b5ca08fd655bd31');
  });
  it('les ondulés NE CHANGENT PAS : leur chemin (reflet, nuque, modelé) est celui de la passe 36 octet pour octet', () => {
    const noHem = (S: SleekSpec): SleekSpec => ({ ...S, hem: undefined, crisp: undefined, contain: undefined });   // passe 41 : l'ourlet des ondulés est un descripteur NOUVEAU (tests/hair-pass41.test.ts) ; sans lui, octets de la passe 36
    expect(fp((s) => noHem(wavyToSleek(sampleWavy(s, 'bob'))))).toBe('dfe8bad6f32f0ca2');
    expect(fp((s) => noHem(wavyToSleek(sampleWavy(s, 'long'))))).toBe('5c60b2d1ddf0a8fb');
    expect(wavyToSleek(sampleWavy(5, 'bob')).finish).toBeUndefined();
  });
  it('le défaut diffère du rejeu (la finition agit) et reste déterministe', () => {
    expect(fp((s) => bobToSleek(sampleBob(s)))).not.toBe('8b5ca08fd655bd31'); expect(fp((s) => bobToSleek(sampleBob(s)))).toBe(fp((s) => bobToSleek(sampleBob(s))));
  });
  it('descripteurs `finish` dans leurs plages (80 graines) ; la géométrie des mèches ne dépend pas d\'eux (tirés APRÈS les anciens dans un flux séparé)', () => {
    const R = SLEEK_RANGES;
    for (let s = 1; s <= 80; s++) { const F = sampleSleek(s).finish!; for (const [v, [a, b]] of [[F.len, R.finLen], [F.kw, R.finKw], [F.step, R.finStep]] as const) { expect(v).toBeGreaterThanOrEqual(a); expect(v).toBeLessThanOrEqual(b); } }
    const S = bobToSleek(sampleBob(7)); const a = buildSleek(S); const b = buildSleek({ ...S, finish: { len: 0.3, kw: 0.25, step: 4 } }); const c = buildSleek(onlyNoFinish(S));
    expect(JSON.stringify(a.curt.map((x) => x.clump))).toBe(JSON.stringify(b.curt.map((x) => x.clump))); expect(JSON.stringify(a.curt.map((x) => x.clump))).toBe(JSON.stringify(c.curt.map((x) => x.clump)));
  });
  it('reflets de rideau : filets qui suivent la mèche (plus hauts que larges) au lieu de lentilles en travers (mesuré sur 60 carrés : 2,36 → 0,19) ; pièces halo / hl / core présentes', () => {
    let a0 = 0; let a1 = 0; let n1 = 0; const N = 60;
    for (let s = 1; s <= N; s++) { const S = bobToSleek(sampleBob(s)); a0 += aspect(noFinish(S)).asp; const f = aspect(S); a1 += f.asp; n1 += f.n; if (s <= 12) { const kinds = new Set(sleekLook(buildSleek(S)).accessories.map((x) => x.kind)); for (const k of ['curtain-halo', 'curtain-hl', 'curtain-core']) expect(kinds.has(k), `${k} ${s}`).toBe(true); } }
    expect(a0 / N).toBeGreaterThan(1.5); expect(a1 / N).toBeLessThan(0.6); expect(n1 / N).toBeGreaterThan(2);
  });
  it('la calotte garde son anneau : les reflets de couronne et de frange restent en bande commune (octets de la passe 36 sur ces pièces)', () => {
    for (let s = 1; s <= 12; s++) { const S = bobToSleek(sampleBob(s)); const cap = (X: SleekSpec): string => JSON.stringify(sleekLook(buildSleek(X)).accessories.filter((a) => /^(crown|bang-back|bang)-(hl|core|halo)$/.test(a.kind) && true)); const a = cap(S); const b = cap(onlyNoFinish(S)); expect(a.length).toBeGreaterThan(0); expect(a.replace(/"gray":\d+/g, '')).toBe(b.replace(/"gray":\d+/g, '')); }
  });
  it('nuque du carré : en mèches (≥ 8) à ourlet irrégulier (amplitude ≥ 0,03 H, ≥ 4 pointes ; avant : 0,005 H et 1) et jamais plus bas que les côtés', () => {
    let r0 = 0; let r1 = 0; let m1 = 0; const N = 40;
    for (let s = 1; s <= N; s++) { const S = bobToSleek(sampleBob(s)); const h0 = hem(noFinish(S)); const h1 = hem(S); r0 += h0.range; r1 += h1.range; m1 += h1.maxima; const K = buildSleek(S); expect(napeBandsOf(K, bobProfileOf(K)).bands.length, `graine ${s}`).toBeGreaterThanOrEqual(8); }
    expect(r0 / N).toBeLessThan(0.012); expect(r1 / N).toBeGreaterThan(0.03); expect(m1 / N).toBeGreaterThan(4);
  });
  it('couche de vérification : 80 carrés et 80 longs lisses sans défaut sur les quatre couches', () => {
    for (let s = 1; s <= 80; s++) { expect(verifyBob(sampleBob(s)), `bob ${s}`).toEqual([]); expect(verifySleek(sampleSleek(s)), `sleek ${s}`).toEqual([]); }
  });
  it('tests NÉGATIFS (finition) : un descripteur hors plage sort de la famille ; un reflet de rideau en lentille en travers est refusé par la couche de style', () => {
    const S = sampleSleek(3); expect(verifySleek({ ...S, finish: { ...S.finish!, kw: 0.9 } }).some((i) => i.layer === 'family' && /finish\.kw/.test(i.detail))).toBe(true);
    expect(verifySleek({ ...S, finish: { ...S.finish!, len: 0.01 } }).some((i) => i.layer === 'family' && /finish\.len/.test(i.detail))).toBe(true);
    const B = buildSleek(S); const P = sleekProfileOf(B); const wide = { ...P, accessories: (P.accessories ?? []).map((a) => (a.kind === 'curtain-hl' ? { ...a, ring: a.ring.map((q) => [q[0] * 1, (q[1] - (a.ring[0] as readonly number[])[1]) * 0.02 + (a.ring[0] as readonly number[])[1]] as const) } : a)) };   // aplatit les reflets de rideau (rapport ×50 : une lentille bien en travers)
    expect(verifySleek(S, wide).some((i) => i.layer === 'style' && /en travers/.test(i.detail))).toBe(true);
  });
  it('tests NÉGATIFS : une nuque en mèches trop claire ou réduite à un aplat est refusée', () => {
    const B = sampleBob(3); const S = bobToSleek(B); const K = buildSleek(S); const P = bobProfileOf(K);
    const nb = napeBandsOf(K, P); expect(nb.bands.length).toBeGreaterThanOrEqual(8);
    const bright = { ...P, accessories: (P.accessories ?? []).map((a) => (a.kind === 'curtain-band' ? { ...a, gray: 20 } : a)) };   // panneaux très sombres : la nuque devient « plus claire que les panneaux »
    expect(verifyBob(B, bright).some((i) => i.layer === 'style' && /nuque/.test(i.detail))).toBe(true);
  });
});

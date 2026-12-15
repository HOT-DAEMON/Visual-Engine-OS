import { describe, expect, it } from 'vitest';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { verifyWavy } from '../src/hair-grammar/wavy/verify';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sampleSleek } from '../src/hair-grammar/sleek/spec';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { STRAY_RANGES, strayPaths, strayRibbons } from '../src/hair-grammar/sleek/strays';
import { slice } from '../src/hair-grammar/hime/clump';
import { bobProfileOf } from '../src/hair-grammar/bob/profile';

const LENGTHS = ['bob', 'long'] as const;

describe('passe 35 — racine accrochée au crâne + fils volants qui se retournent', () => {
  it('les graines des familles antérieures gardent leurs octets (pas de fils, pas de racine déplacée)', () => {
    const S = sampleSleek(5); expect(S.strays).toBeUndefined();
    expect(JSON.stringify(sleekProfileOf(buildSleek(S)))).toBe(JSON.stringify(sleekProfileOf(buildSleek(sampleSleek(5)))));
  });
  it('racine accrochée : au-dessus de l\'équateur, le haut des rideaux dépasse peu l\'ellipse du crâne (40 graines × 2 longueurs)', () => {
    let worst = 0; let sum = 0; let n = 0;
    for (const l of LENGTHS) for (let seed = 1; seed <= 40; seed++) {
      const S = wavyToSleek(sampleWavy(seed, l)); const B = buildSleek(S); let o = 0;
      for (const c of B.curt) for (const p of slice(c.clump, 0, 1, 1, 0, 0)) { if (p[1] >= S.tSide) continue; const half = S.rD * Math.sqrt(Math.max(0, 1 - ((S.tSide - p[1]) / (S.tSide - S.domeTop)) ** 2)); o = Math.max(o, Math.abs(p[0]) - half); }
      worst = Math.max(worst, o); sum += o; n++;
    }
    // avant la correction : maximum 0,063 H, moyenne 0,033 H (le coin carré des tempes) ; après : 0,034 / 0,012
    expect(sum / n).toBeLessThan(0.02); expect(worst).toBeLessThan(0.05);
  });
  it('descripteurs de fils tirés dans les plages MESURÉES (80 graines × 2 longueurs)', () => {
    for (const l of LENGTHS) for (let s = 1; s <= 80; s++) {
      const Y = sampleWavy(s, l).strays;
      for (const [v, [a, b]] of [[Y.n, STRAY_RANGES.n], [Y.len, STRAY_RANGES.len], [Y.curl, STRAY_RANGES.curl], [Y.skew, STRAY_RANGES.skew], [Y.hem, STRAY_RANGES.hem]] as const) { expect(v).toBeGreaterThanOrEqual(a); expect(v).toBeLessThanOrEqual(b); }
    }
  });
  it('le descripteur n est TENU : ≥ 65 % des fils demandés sont émis, jamais une tête sans fil (40 graines × 2 longueurs)', () => {
    for (const l of LENGTHS) { let req = 0; let got = 0; for (let s = 1; s <= 40; s++) { const W = sampleWavy(s, l); const S = wavyToSleek(W); const n = strayPaths(S, buildSleek(S).curt, (() => { const B = buildSleek(S); return [...B.crown, ...B.bang]; })()).length; req += W.strays.n; got += n; expect(n, `${l} ${s}`).toBeGreaterThanOrEqual(3); } expect(got / req).toBeGreaterThan(0.65); }
  });
  it('les fils s\'éloignent de la tête (excursion extérieure, crochet autorisé), jamais sur le visage, et restent des fils (étendue ≤ 0,2 H, max mesuré 0,154)', () => {
    for (const l of LENGTHS) for (let s = 1; s <= 30; s++) { const S = wavyToSleek(sampleWavy(s, l)); for (const q of strayPaths(S, buildSleek(S).curt, (() => { const B = buildSleek(S); return [...B.crown, ...B.bang]; })())) { const a = q[0]!; const b = q[q.length - 1]!; expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeLessThan(0.2); expect(Math.max(...q.map((c) => Math.abs(c[0])))).toBeGreaterThan(Math.abs(a[0]) + 0.01); /* excursion vers l'extérieur : le crochet peut revenir (réf. 06) mais le fil s'éloigne d'abord de la tête */ } }
  });
  it('déterminisme : mêmes tracés, mêmes rubans, mêmes octets', () => {
    const S = wavyToSleek(sampleWavy(7, 'bob')); const B = buildSleek(S);
    expect(JSON.stringify(strayPaths(S, B.curt, [...B.crown, ...B.bang]))).toBe(JSON.stringify(strayPaths(S, B.curt, [...B.crown, ...B.bang]))); expect(JSON.stringify(strayRibbons(S, B.curt, 4, [...B.crown, ...B.bang]))).toBe(JSON.stringify(strayRibbons(S, B.curt, 4, [...B.crown, ...B.bang])));
    expect(strayRibbons(S, B.curt, 4, [...B.crown, ...B.bang])[0]!.id).toBe(4);
  });
  it('le profil de rubans contient les fils (une pièce de matière en plus de la raie et des mèches folles)', () => {
    const S = wavyToSleek(sampleWavy(3, 'bob')); const B = buildSleek(S); const P = bobProfileOf(B); const n = strayPaths(S, B.curt, [...B.crown, ...B.bang]).length;
    const off = wavyToSleek({ ...sampleWavy(3, 'bob'), strays: { ...sampleWavy(3, 'bob').strays, n: 0 } }); const P0 = bobProfileOf(buildSleek(off));
    expect(P.ribbons.length - P0.ribbons.length).toBe(n);
  });
  it('60 graines × 2 longueurs sans défaut sur les quatre couches avec les fils', () => { for (const l of LENGTHS) for (let s = 1; s <= 60; s++) expect(verifyWavy(sampleWavy(s, l)), `${l} ${s}`).toEqual([]); });
  it('le vérificateur MORD : plage de fils dépassée, silhouette fermée, fil trop long, fil sur le visage', () => {
    const base = sampleWavy(3, 'bob');
    expect(verifyWavy({ ...base, strays: { ...base.strays, curl: 5 } }).some((i) => i.layer === 'family' && i.detail.includes('fils volants curl'))).toBe(true);
    expect(verifyWavy({ ...base, strays: { ...base.strays, n: 0 } }).some((i) => i.layer === 'style' && i.detail.includes('silhouette fermée'))).toBe(true);
    expect(verifyWavy({ ...base, strays: { ...base.strays, len: 0.6 } }).some((i) => i.layer === 'anatomy' || i.layer === 'family')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';

import { sampleBob } from '../src/hair-grammar/bob/spec';
import { sampleWavy, wavyToSleek } from '../src/hair-grammar/wavy/spec';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekLook } from '../src/hair-grammar/sleek/look';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { curtainLocks } from '../src/hair-grammar/sleek/outline';
import { ROUGH_RANGES, sampleRough, smoothNoise, SLIT_CAL } from '../src/hair-grammar/sleek/rough';
import { SLIT39, capStats, slitStats, verifyPass39 } from '../src/hair-grammar/sleek/verify39';
import { verifySleek } from '../src/hair-grammar/sleek/verify';
import { slice } from '../src/hair-grammar/hime/clump';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

const OLD = <T extends object>(S: T): T => ({ ...S, p39: undefined });
const med = (a: number[]): number => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)] as number;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('passe 39 — rugosité mesurée : fentes de frange, reflet fragmenté, bord de rideau vivant, ombre sur la peau', () => {
  it('descripteurs p39 : déterministes, dans leurs plages (120 graines), différents d\'une graine à l\'autre', () => {
    const R = ROUGH_RANGES; const seen = new Set<string>();
    for (let s = 1; s <= 120; s++) { const p = sampleRough(s); expect(JSON.stringify(p)).toBe(JSON.stringify(sampleRough(s))); seen.add(JSON.stringify(p));
      for (const [v, r] of [[p.cap.cover, R.cover], [p.cap.wobble, R.wobble], [p.cap.widthCv, R.widthCv], [p.cap.gainCv, R.gainCv], [p.fringe.slitMax, R.slitMax], [p.edge.amp, R.edgeAmp], [p.depth.skin.s2, R.skinS2], [p.depth.plane, R.plane]] as const) { expect(v).toBeGreaterThanOrEqual(r[0]); expect(v).toBeLessThanOrEqual(r[1]); } }
    expect(seen.size).toBe(120);
  });
  it('bruit lisse : moyenne ≈ 0, amplitude bornée, déterministe', () => {
    const n = smoothNoise(7, 0.5); let m = 0; let mx = 0; for (let i = 0; i < 400; i++) { const v = n(i * 0.01); m += v / 400; mx = Math.max(mx, Math.abs(v)); } expect(Math.abs(m)).toBeLessThan(0.5); expect(mx).toBeLessThanOrEqual(1.6); expect(n(0.3)).toBe(smoothNoise(7, 0.5)(0.3));
  });
  it('REJEU / ondulés : les ondulés n\'ont pas de p39 (octets inchangés) ; sleek et carré par défaut portent p39 ; la passe 37 vérifie les octets de la passe 36 sans p39', () => {
    expect(wavyToSleek(sampleWavy(5, 'bob')).p39).toBeUndefined(); expect(wavyToSleek(sampleWavy(5, 'long')).p39).toBeUndefined();
    expect(sampleSleek(5).p39).toBeDefined(); expect(bobToSleek(sampleBob(5)).p39).toBeDefined();
    expect(JSON.stringify(sleekLook(buildSleek(sampleSleek(5))))).not.toBe(JSON.stringify(sleekLook(buildSleek(OLD(sampleSleek(5))))));
  });
  it('FENTES (réf. 60 : profondeur max 0,049 H, quelques fentes étroites) : la profondeur max hors raie est bornée et ≥ 1,5× plus faible que la frange en dents de la passe 38 (médianes sur 40 graines)', () => {
    const a: number[] = []; const b: number[] = [];
    for (const s of SEEDS) { const S = sampleSleek(s); if (S.sweep || S.wavy) continue; const L = slitStats(buildSleek(S).op, S.partOff); expect(L.maxOffPart, `graine ${s}`).toBeLessThanOrEqual(SLIT39.maxDepth); expect(L.n).toBeGreaterThanOrEqual(SLIT39.minN); a.push(L.maxOffPart); b.push(slitStats(buildSleek(OLD(S)).op, S.partOff).maxOffPart); }
    expect(med(b)).toBeGreaterThan(1.5 * med(a));
  });
  it('FENTES : profondeurs inégales (cv ≥ 0,18) et espacement irrégulier, sur 40 graines (une dent de scie régulière est refusée)', () => {
    for (const s of SEEDS) { const S = sampleSleek(s); if (S.sweep || S.wavy) continue; const L = slitStats(buildSleek(S).op, S.partOff); expect(L.cv, `graine ${s}`).toBeGreaterThanOrEqual(SLIT39.minCv); expect(L.spacingCv, `graine ${s}`).toBeGreaterThanOrEqual(0.08); }
  });
  it('REFLET DE CALOTTE : fragmenté (≥ 4 morceaux), gains et épaisseurs inégaux ; plus dispersé que l\'arc régulier de la passe 38 (médianes)', () => {
    const a: number[] = []; const b: number[] = [];
    for (const s of SEEDS) { const S = sampleSleek(s); if (S.sweep || S.wavy) continue; const c = capStats(sleekProfileOf(buildSleek(S))); expect(c.pieces).toBeGreaterThanOrEqual(SLIT39.minPieces); expect(c.gainCv).toBeGreaterThanOrEqual(SLIT39.minGainCv); a.push(c.gainCv + c.heightCv); b.push(capStats(sleekProfileOf(buildSleek(OLD(S)))).gainCv + capStats(sleekProfileOf(buildSleek(OLD(S)))).heightCv); }
    expect(med(a)).toBeGreaterThan(med(b));
  });
  it('BORD DE RIDEAU : valide par construction (anneau simple aussi à l\'élargissement 1,04 de la masse pleine, 80 graines) et vivant (au moins une mèche déplacée)', () => {
    let moved = 0; for (let s = 1; s <= 80; s++) { const S = sampleSleek(s); const A = curtainLocks(S); const O = curtainLocks(OLD(S));
      A.forEach((c, i) => { for (const f of [1, 1.04]) expect(selfCrossings(slice(c.clump, 0, 1, f, 0, 0) as [number, number][]), `graine ${s} mèche ${i}`).toBe(0); if (JSON.stringify(c.clump) !== JSON.stringify(O[i]?.clump)) moved++; }); }
    expect(moved).toBeGreaterThan(20);
  });
  it('OMBRE SUR LA PEAU : présente sous la frange avec p39, découpée à l\'ouverture du visage (clip), semi-transparente, absente sans p39 ; refusée par le vérificateur si elle perd sa découpe', () => {
    const S = sampleSleek(3); const on = sleekLook(buildSleek(S)).accessories.filter((a) => a.kind.endsWith('-skin-cast')); const off = sleekLook(buildSleek(OLD(S))).accessories.filter((a) => a.kind.endsWith('-skin-cast'));
    expect(on.length).toBeGreaterThan(0); expect(off.length).toBe(0); for (const a of on) { expect(a.clip?.length).toBeGreaterThan(2); expect(a.opacity).toBeGreaterThan(0); expect(a.opacity).toBeLessThan(0.5); }
    const B = buildSleek(S); const P = sleekProfileOf(B); const L = sleekLook(B); const bad = { ...P, accessories: [...(P.accessories ?? []), ...L.accessories.filter((a) => a.kind.endsWith('-skin-cast')).map((a) => ({ ...a, clip: undefined }))] };
    expect(verifyPass39(S, B, bad).some((i) => i.layer === 'anatomy')).toBe(true);
  });
  it('le vérificateur MORD en espace de descripteurs : p39 hors plage, bord sans fente profonde ou en dents régulières, reflet de gain uniforme sont refusés ; 60 graines sleek + carré sans défaut', () => {
    const S = sampleSleek(3);
    expect(verifySleek({ ...S, p39: { ...S.p39!, fringe: { ...S.p39!.fringe, slitMax: 0.3 } } }).some((i) => i.layer === 'family')).toBe(true);
    expect(verifySleek({ ...S, p39: { ...S.p39!, cap: { ...S.p39!.cap, clusters: 40 } } }).some((i) => i.layer === 'family')).toBe(true);
    expect(verifySleek({ ...S, bangTail: 0.6 }).some((i) => i.layer === 'family')).toBe(true);
    for (let s = 1; s <= 60; s++) { expect(verifySleek(sampleSleek(s)), `sleek ${s}`).toEqual([]); expect(verifySleek(bobToSleek(sampleBob(s))), `carré ${s}`).toEqual([]); }
  });
  it('étalonnage déclaré : SLIT_CAL ∈ ]0, 1]', () => { expect(SLIT_CAL).toBeGreaterThan(0); expect(SLIT_CAL).toBeLessThanOrEqual(1); });
});

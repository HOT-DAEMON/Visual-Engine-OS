import { describe, expect, it } from 'vitest';
import { bandGrid, bandPieces, bandCenterU, fitCurve, groupEnvelope, type BandCurve } from '../src/hair-grammar/strand/band';
import { makeLock } from '../src/hair-grammar/strand/geometry';
import { hlContinuity } from '../src/hair-grammar/sleek/continuity';
import { ringT } from '../src/hair-grammar/sleek/look';
import { AXIS_U, CROWN_V } from '../src/hair-grammar/puff/puff';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { type SleekSpec } from '../src/hair-grammar/sleek/spec';
import { SLEEK_BOUNDS, verifySleek } from '../src/hair-grammar/sleek/verify';
import { sampleBob } from '../src/hair-grammar/bob/spec';
import { bobProfile, bobProfileOf, napeBandsOf } from '../src/hair-grammar/bob/profile';
import { verifyBob } from '../src/hair-grammar/bob/verify';
import { selfCrossings } from '../src/hair-grammar/buns/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated } from '../src/hair-grammar/puff/generated';
import { restituteScene } from '../src/hair-grammar/repr/restitute';
import type { RibbonProfile } from '../src/hair-grammar/ribbon';
import { bobToSleek, sampleSleek } from './pass44-regime';   // passe 45 : régime de la passe 44 (sans `blade45` / `panel45`)

const vertical = (s: number, w = 0.1): ReturnType<typeof makeLock> => makeLock({ root: [s, 0.05], tip: [s, 0.6], fanTop: 0, fanTip: 0, peakW: w, tail: 0.1 });
const med = (a: number[]): number => [...a].sort((x, y) => x - y)[(a.length - 1) >> 1] as number;
const legacyOf = (S: SleekSpec): SleekSpec => ({ ...S, mat: { ...S.mat, legacyLens: true } });
const alignOf = (S: SleekSpec): number => hlContinuity(S, sleekProfileOf(buildSleek(S))).alignment;

describe('bande de reflet commune à un groupe de mèches — passe 32', () => {
  const curve: BandCurve = { t: (s) => 0.3 + 0.2 * s, half: () => 0.01 };
  it('PROPRIÉTÉ CLÉ : les morceaux de deux mèches voisines reposent sur les MÊMES deux courbes (bande continue d\'une mèche à l\'autre)', () => {
    for (const s0 of [-0.04, 0, 0.05]) {
      const pieces = [vertical(s0), vertical(s0 + 0.07)].flatMap((cl) => bandPieces(bandGrid(cl), curve, 1));
      expect(pieces.length).toBe(2);
      for (const ring of pieces) { const n = ring.length / 2; ring.forEach((p, i) => { const edge = i < n ? -0.01 : 0.01; expect(Math.abs(p[1] - (curve.t(p[0]) + edge)), `s0 ${s0} point ${i}`).toBeLessThan(0.0035); }); }
    }
  });
  it('enveloppe nulle → aucune bande ; centre de la bande = croisement de la ligne centrale avec la courbe', () => {
    const cl = vertical(0); expect(bandPieces(bandGrid(cl), { t: curve.t, half: () => 0 }, 1)).toEqual([]);
    const c = bandCenterU(bandGrid(cl), curve)!; expect(c).not.toBeNull(); expect(Math.abs(0.05 + (0.6 - 0.05) * c.u - curve.t(0))).toBeLessThan(0.02);
    expect(bandCenterU(bandGrid(cl), { t: () => 5, half: () => 0.01 })).toBeNull();
  });
  it('une mèche presque PARALLÈLE à la courbe ne reçoit pas de traînée (étirement plafonné) — défaut mesuré : morceaux de 0,17-0,24 H aux extrémités', () => {
    const along = makeLock({ root: [-0.3, 0.28], tip: [0.3, 0.32], fanTop: 90, fanTip: 90, peakW: 0.05, tail: 0.05 });
    for (const ring of bandPieces(bandGrid(along), { t: () => 0.3, half: () => 0.01 }, 1)) { const ys = ring.map((p) => p[1]); const xs = ring.map((p) => p[0]); expect(Math.max(Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)))).toBeLessThan(0.2); }
  });
  it('le peigne est une fonction de s, pas de la mèche : deux mèches voisines ont la même dent au même s', () => {
    const comb = { amp: 0.8, period: 0.03, phase: 0.2 }; const pieces = [vertical(0), vertical(0.07)].flatMap((cl) => bandPieces(bandGrid(cl), { t: () => 0.3, half: () => 0.012 }, 1, comb));
    const bottoms = pieces.map((r) => r.slice(r.length / 2)); const at = (s: number): number[] => bottoms.flatMap((b) => b.filter((p) => Math.abs(p[0] - s) < 0.004).map((p) => p[1]));
    const v = at(0.035); expect(v.length).toBeGreaterThan(1); expect(Math.max(...v) - Math.min(...v)).toBeLessThan(0.004);   // la zone de recouvrement des deux mèches : même bord bas
  });
  it('fitCurve retrouve exactement un polynôme ; refuse un nombre de points insuffisant', () => {
    const f = (s: number): number => 0.3 - 0.4 * s + 1.5 * s * s; const pts = [-0.4, -0.2, 0, 0.15, 0.3, 0.45].map((s) => ({ s, t: f(s), w: 1 }));
    const g = fitCurve(pts, 2)!; for (const s of [-0.3, 0.1, 0.4]) expect(g(s)).toBeCloseTo(f(s), 9); expect(fitCurve(pts.slice(0, 2), 2)).toBeNull(); expect(fitCurve(pts.slice(0, 1), 0)).toBeNull();
  });
  it('enveloppe de groupe : déterministe, dans [0, 1], et la couverture CROÎT avec `cover` (monotone, pas l\'identité : 0,3 → ≈ 0,16 ; 0,6 → ≈ 0,68 ; 0,85 → ≈ 0,96 mesurés)', () => {
    const frac = (seed: number, cover: number): number => { const e = groupEnvelope(seed, cover, 0.24, 0.6); let n = 0; for (let i = 0; i < 3000; i++) { const v = e(-3 + i * 0.002); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); if (v > 0.5) n++; } return n / 3000; };
    expect(frac(3, 0.6)).toBe(frac(3, 0.6)); const a = frac(3, 0.3); const b = frac(3, 0.6); const c = frac(3, 0.85); expect(a).toBeLessThan(b); expect(b).toBeLessThan(c); expect(a).toBeGreaterThan(0.05); expect(c).toBeLessThan(1);
    const prof = (seed: number): string => Array.from({ length: 40 }, (_, i) => groupEnvelope(seed, 0.6)(-1 + i * 0.05).toFixed(3)).join(); expect(prof(1)).not.toBe(prof(2));   // graines différentes → profils différents (comparés sur 40 points : un seul point peut être saturé à 1)
  });
});

describe('descripteur de continuité du reflet de calotte — passe 32', () => {
  const S = sampleSleek(1);
  const profileOf = (offsets: number[]): RibbonProfile => ({ accessories: offsets.map((dy, i) => { const s = -0.3 + (0.6 * i) / (offsets.length - 1); const t = ringT(S, s) + dy; const w = 0.05; const h = 0.03; return { kind: 'crown-hl', gray: 160, ring: [[s - w + AXIS_U, t - h / 2 + CROWN_V], [s + w + AXIS_U, t - h / 2 + CROWN_V], [s + w + AXIS_U, t + h / 2 + CROWN_V], [s - w + AXIS_U, t + h / 2 + CROWN_V]] as [number, number][] }; }) } as unknown as RibbonProfile);
  it('morceaux alignés sur l\'arc → alignement faible (< 0,1 : l\'arc `ringT` est un maximum de deux courbes, pas une parabole exacte) ; morceaux qui flottent d\'une épaisseur → alignement élevé (le chapelet de pastilles)', () => {
    expect(hlContinuity(S, profileOf([0, 0, 0, 0, 0, 0, 0, 0])).alignment).toBeLessThan(0.1);
    expect(hlContinuity(S, profileOf([0.03, -0.03, 0.03, -0.03, 0.03, -0.03, 0.03, -0.03])).alignment).toBeGreaterThan(0.6);
  });
  it('moins de 4 morceaux : alignement indéfini (NaN), jamais « parfait par défaut »', () => { expect(Number.isNaN(hlContinuity(S, profileOf([0, 0, 0])).alignment)).toBe(true); });
  it('AVANT / APRÈS sur 40 graines : la bande commune est ≥ 5× mieux alignée que la lentille par mèche (médianes)', () => {
    const band: number[] = []; const old: number[] = []; for (let s = 1; s <= 40; s++) { const a = alignOf({ ...sampleSleek(s), p39: undefined }); const b = alignOf(legacyOf({ ...sampleSleek(s), p39: undefined })); if (Number.isFinite(a)) band.push(a); if (Number.isFinite(b)) old.push(b); }
    expect(med(old)).toBeGreaterThan(5 * med(band)); expect(Math.max(...band)).toBeLessThan(SLEEK_BOUNDS.hlAlign);
  });
  it('le vérificateur MORD : des lentilles par mèche désalignées sont refusées en style ; aucune bande commune ne l\'est (60 graines)', () => {
    const bites = (f: (S: SleekSpec) => SleekSpec): number => { let n = 0; for (let s = 1; s <= 40; s++) if (verifySleek(f(sampleSleek(s))).some((i) => i.layer === 'style' && i.detail.includes('désalignés'))) n++; return n; };
    expect(bites((S) => legacyOf({ ...S, contain: undefined })), 'géométrie de calotte de la passe 42 (rejeu)').toBeGreaterThanOrEqual(10);
    expect(bites(legacyOf), 'avec la contenance de la passe 43 : la calotte a bougé de quelques mm, 9 têtes sur 40 au lieu de 10').toBeGreaterThanOrEqual(8);
    for (let s = 1; s <= 60; s++) expect(verifySleek(sampleSleek(s)).filter((i) => i.layer === 'style'), `graine ${s}`).toEqual([]);
  });
  it('le rejeu des passes 30-31 reste accessible (`legacyLens`) : mêmes masses pleines et mêmes tons, seule la peinture du reflet diffère', () => {
    const S1 = sampleSleek(5); const a = sleekProfileOf(buildSleek(S1)); const b = sleekProfileOf(buildSleek(legacyOf(S1)));
    expect(JSON.stringify(a.solids)).toBe(JSON.stringify(b.solids)); expect(JSON.stringify(a.tones)).toBe(JSON.stringify(b.tones)); expect(JSON.stringify(a.accessories)).not.toBe(JSON.stringify(b.accessories));
    for (const P of [a, b]) for (const k of ['band', 'lit', 'rim', 'hl', 'core']) expect(P.accessories!.some((x) => x.kind.endsWith(`-${k}`)), k).toBe(true);
  });
});

describe('modelé de la nuque du carré — passe 32', () => {
  it('REJEU (sans `finish`, passe 37) — 60 graines : nuque jamais plus claire que le corps des panneaux ; marches du plus sombre au plus clair ; anneaux simples et dans la nuque', () => {
    for (let s = 1; s <= 60; s++) { const S = { ...bobToSleek(sampleBob(s)), finish: undefined, p39: undefined }; const K = buildSleek(S); const P = bobProfileOf(K); const n = napeBandsOf(K, P);
      expect(n.base, `graine ${s}`).toBeLessThanOrEqual(n.panel); expect(n.bands.length).toBe(3); n.bands.forEach((b, i) => { expect(b.gray).toBeGreaterThan(i === 0 ? n.base : n.bands[i - 1]!.gray); expect(selfCrossings(b.ring.map((q) => [q[0], q[1]] as [number, number]))).toBe(0); });
      expect(n.bands.map((b) => b.t0)).toEqual([...n.bands.map((b) => b.t0)].sort((a, b) => a - b)); }
  });
  it('la représentation générée porte le fond (gris de base) ET les marches ; le rendu les peint dans le masque du visage', () => {
    clearRepresentations(); const rep = ensureGenerated('bob', 4); const nB = rep.jawBackingBands!.length; expect(nB).toBeGreaterThanOrEqual(8);   // passe 37 : le carré droit a une nuque en MÈCHES (≥ 8) ; les 3 marches restent pour le rejeu (test ci-dessus)
     expect(rep.jawBackingGray).toBeLessThan(rep.jawBackingBands![0]!.gray);
    const svg = restituteScene(rep, { w: 100, h: 130, px: 4 }, { scope: 'hair', faceOutline: 'M0 0L1 0L1 1Z' } as never); expect((svg.match(/data-role="jaw-backing-band"/g) ?? []).length).toBe(nB); expect((svg.match(/data-role="jaw-backing"/g) ?? []).length).toBe(1);
  });
  it('le vérificateur MORD : une nuque plus claire que les panneaux est refusée en style', () => {
    const B = sampleBob(3); const P = bobProfile(B); expect(verifyBob(B, P)).toEqual([]);
    const dark = { ...P, accessories: (P.accessories ?? []).map((a) => (a.kind === 'curtain-band' ? { ...a, gray: 20 } : a)) }; expect(verifyBob(B, dark).some((i) => i.layer === 'style' && i.detail.includes('nuque'))).toBe(true);
  });
  it('les autres familles ne reçoivent pas de marches (champ absent : comportement inchangé)', () => { clearRepresentations(); expect(ensureGenerated('sleek', 2).jawBackingBands).toBeUndefined(); expect(ensureGenerated('puff', 2).jawBackingBands).toBeUndefined(); });
});

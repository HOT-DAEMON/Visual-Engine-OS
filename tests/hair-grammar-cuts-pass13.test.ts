import { describe, expect, it } from 'vitest';
import { analyzeComposition } from '../src/hair-grammar/compose';
import { bladeOutline } from '../src/hair-grammar/blade';
import { generate, type HairProfile } from '../src/hair-grammar/grammar';
import { DEFAULT_HEAD, landmarks, project } from '../src/hair-grammar/head';
import { paintHair, paintLock } from '../src/hair-grammar/paint';
import { checkHairLockContract, frameFromEyes, grammarToHairLocks } from '../src/hair-grammar/interop';
import { lateralCoverage, LATERAL_MIN } from '../src/hair-grammar/lateral';
import { domeClearOf, DOME_CLEAR } from '../src/hair-grammar/dome';
import { BOB, DOUBLE_BUNS, HIME, LOB_WISPY, PIXIE_CROP, TWIN_BRAIDS } from '../src/hair-grammar';
import { repairCycle } from '../src/hair-grammar/repair';
import { viewAt } from '../scripts/hair-grammar/engine-kit';

/**
 * Passe 13 : carré recalé sur la réf. 06, pixie à front dégagé (réf. 32), lob à frange rideau (réf. 28), contrôle de couverture latérale / arrière, nappes `sideCover`, front dégagé de `anat.dome`.
 * Les chiffres épinglés sont ceux MESURÉS à la livraison (`docs/HAIR-PASS13.md`), pas des cibles idéales : le carré reste ≈ 15 % sous la réf. 06 (voir `HAIR-PASS13-REMAINING.md`).
 */
const H = DEFAULT_HEAD;
const extents = (P: HairProfile, seed: number): { top: number; bottom: number; hw: (lv: number) => number } => {
  const v = viewAt(0); const lm = landmarks(H); const a = project(v, lm.eyeR); const b = project(v, lm.eyeL); const c = project(v, lm.chin);
  const cx = (a.x + b.x) / 2; const eyeY = (a.y + b.y) / 2; const Hpx = 2 * (c.y - eyeY);
  const pts = paintHair(H, generate(P, seed), v).locks.flatMap((p) => bladeOutline(p.blade));
  return { top: (eyeY - Math.min(...pts.map((q) => q.y))) / Hpx, bottom: (Math.max(...pts.map((q) => q.y)) - eyeY) / Hpx, hw: (lv) => { const s = pts.filter((q) => Math.abs((q.y - eyeY) / Hpx - lv) < 0.04); return s.length ? Math.max(...s.map((q) => Math.abs(q.x - cx))) / Hpx : 0; } };
};

describe('carré recalé sur la référence 06', () => {
  it.each([1, 2, 3])('graine %i : sommet et demi-largeur nettement au-dessus de la passe 11 (0,64 / 0,65), retombée au niveau du menton', (seed) => {
    const e = extents(BOB, seed);
    expect(e.top).toBeGreaterThan(0.75); expect(e.hw(0.25)).toBeGreaterThan(0.72); expect(e.bottom).toBeGreaterThan(0.68); expect(e.bottom).toBeLessThan(0.9);
  });
  it('hiérarchie : la calotte domine, une cloche par côté', () => {
    const c = analyzeComposition(H, generate(BOB, 1), viewAt(0)); expect(c.masses[0]!.family).toBe('mass'); expect(c.hierarchy.ratio).toBeGreaterThanOrEqual(1.15);
  });
});

describe('front dégagé (anat.dome)', () => {
  it('sans `hairlineH` : seuil historique inchangé ; avec : l\'implantation du front', () => {
    expect(domeClearOf(HIME)).toBe(DOME_CLEAR); expect(domeClearOf(BOB)).toBe(DOME_CLEAR); expect(domeClearOf(PIXIE_CROP)).toBeCloseTo(0.35, 6);
  });
  it('pixie fidèle (réf. 32) : sommet haut, côtés qui s\'arrêtent près de l\'oreille, verdict G/A/S correct après réparation', () => {
    const e = extents(PIXIE_CROP, 1); expect(e.top).toBeGreaterThan(0.75); expect(e.bottom).toBeLessThan(0.4);
    const r = repairCycle(PIXIE_CROP, generate(PIXIE_CROP, 2), viewAt(0), 2, 24); expect(r.verdict.defects.filter((d) => d.code === 'anat.eye')).toEqual([]); expect(r.verdict.ok).toBe(true);
  }, 90_000);
});

describe('lob à frange rideau (réf. 28)', () => {
  it('déterministe, fini, frange en une seule masse, couverture hors hiérarchie', () => {
    const a = generate(LOB_WISPY, 2); expect(a).toEqual(generate(LOB_WISPY, 2)); for (const L of a) for (const x of [L.length, L.width, L.lift1]) expect(Number.isFinite(x)).toBe(true);
    const c = analyzeComposition(H, a, viewAt(0)); expect(c.masses.some((m) => m.family === 'nape' || m.family === 'side')).toBe(false); expect(c.hierarchy.ratio).toBeGreaterThanOrEqual(1.15);
    expect(c.masses.some((m) => m.family === 'fringe')).toBe(true);
  });
  it('verdict G/A/S + couverture latérale après réparation (graine 1, lacets 0° et 90°)', () => {
    for (const yaw of [0, 90]) { const r = repairCycle(LOB_WISPY, generate(LOB_WISPY, 1), viewAt(yaw), 1, 24, { lateral: LATERAL_MIN }); expect(r.verdict.ok).toBe(true); }
  }, 120_000);
});

describe('couverture latérale / arrière du crâne (angle mort de la passe 12)', () => {
  const cover = (P: HairProfile, yaw: number): number => {
    const v = viewAt(yaw); const specs = generate(P, 1); const painted = specs.map((L) => paintLock(H, L, v)); const c = analyzeComposition(H, specs, v, painted);
    return lateralCoverage(H, v, painted, { w: c.grid.nx * 3, h: c.grid.ny * 3 }).ratio;
  };
  const without = (P: HairProfile): HairProfile => ({ ...P, families: P.families.filter((f) => f.group !== 'side') });
  it.each([[DOUBLE_BUNS, 90], [TWIN_BRAIDS, -90]] as const)('%#: avec `sideCover` ≥ 0,9 ; sans, le côté du crâne reste nu', (P, yaw) => {
    expect(cover(P, yaw)).toBeGreaterThanOrEqual(LATERAL_MIN); expect(cover(without(P), yaw)).toBeLessThan(LATERAL_MIN);
  });
  it('le contrôle est inactif par défaut (verdict inchangé) et actif sur demande : un crâne nu est un défaut `anat.lateral`', () => {
    const v = viewAt(90); const bare = repairCycle(without(DOUBLE_BUNS), generate(without(DOUBLE_BUNS), 1), v, 1, 0, { lateral: LATERAL_MIN });
    expect(bare.verdict.defects.some((d) => d.code === 'anat.lateral')).toBe(true);
    const off = repairCycle(without(DOUBLE_BUNS), generate(without(DOUBLE_BUNS), 1), v, 1, 0); expect(off.verdict.defects.some((d) => d.code === 'anat.lateral')).toBe(false);
  }, 120_000);
});

describe('pont vers le moteur principal', () => {
  it.each([['bob', BOB], ['pixie_crop', PIXIE_CROP], ['lob_wispy', LOB_WISPY]] as const)('%s : une HairLock par mèche, contrat respecté', (_n, P) => {
    const v = viewAt(0); const lm = landmarks(H); const a = project(v, lm.eyeR); const b = project(v, lm.eyeL); const painted = paintHair(H, generate(P, 1), v).locks;
    const locks = grammarToHairLocks(painted, { frame: frameFromEyes(a, b, a, b), head: H, headW: 2 * H.rx * v.s });
    expect(locks).toHaveLength(painted.length); expect(checkHairLockContract(locks, 2 * H.rx * v.s)).toEqual([]);
  });
});

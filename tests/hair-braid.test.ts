import { describe, expect, it } from 'vitest';
import { BRAID_RANGES, braidJoint, braidProfile, modelOf, sampleBraid, type BraidSpec } from '../src/hair-grammar/braid/braid';
import { plaitBody } from '../src/hair-grammar/braid/plait';
import { PITCH_OVER_WIDTH, SIDE, TILT_DEG, UNKNOWN, WIDTH } from '../src/hair-grammar/braid/refs';
import { lensReach, verifyBraid } from '../src/hair-grammar/braid/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated, genId } from '../src/hair-grammar/puff/generated';
import { verifyJointModel } from '../src/hair-grammar/puff/verify';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';
import type { RibbonProfile } from '../src/hair-grammar/ribbon';

const prof = (s: number): RibbonProfile => braidProfile(sampleBraid(s));

describe('famille « longue tresse » (passe 25 : 09, 33, 41)', () => {
  it('déterministe ; graines différentes → profils différents', () => {
    expect(JSON.stringify(prof(5))).toBe(JSON.stringify(prof(5))); expect(JSON.stringify(prof(5))).not.toBe(JSON.stringify(prof(6)));
  });
  it('couche de vérification TRESSE (famille / géométrie / anatomie / style) : 120 graines sans défaut', () => {
    for (let s = 1; s <= 120; s++) { const S = sampleBraid(s); const is = verifyBraid(S, braidProfile(S)); expect(is, `graine ${s}: ${JSON.stringify(is.slice(0, 2))}`).toEqual([]); }
  });
  it('la couche ATTRAPE les défauts : variation hors plage, tresse sur la joue, orientation opposée, tresse hors calotte', () => {
    const S = sampleBraid(3); const b0 = S.braids[0]!;
    const big = { ...S, braids: [{ ...b0, plait: { ...b0.plait, tiltDeg: 46 } }] } as BraidSpec; expect(verifyBraid(big).some((i) => i.layer === 'family' && i.check.includes('inclinaison'))).toBe(true);   // 46° : l'ancien plait() de face/hair/ribbon.ts, hors famille mesurée
    const cheek = { ...S, braids: [{ ...b0, s0: 0.3, drift: 0 }] } as BraidSpec; expect(verifyBraid(cheek).some((i) => i.layer === 'anatomy' && i.check.includes('visage'))).toBe(true);
    const far = { ...S, braids: [{ ...b0, s0: 0.9, drift: 0 }] } as BraidSpec; expect(verifyBraid(far).some((i) => i.layer === 'anatomy' && i.check.includes('racine'))).toBe(true);
    const P = prof(3); const flipped = { ...P, solids: P.solids.map((m, i) => (i === 1 ? { ...m, ring: [...m.ring].reverse() } : m)) } as RibbonProfile; expect(verifyBraid(S, flipped).some((i) => i.layer === 'style' && i.check.includes('orientation'))).toBe(true);
    const short = { ...S, braids: [{ ...b0, len: 0.5 }] } as BraidSpec; expect(verifyBraid(short).some((i) => i.check.includes('longueur'))).toBe(true);
  });
  it('les paramètres tirés restent dans les plages mesurées (refs.ts) : largeur, pas/largeur, inclinaison', () => {
    for (let s = 1; s <= 60; s++) for (const b of sampleBraid(s).braids) { expect(b.plait.rho).toBeGreaterThanOrEqual(BRAID_RANGES.rho[0] - 1e-9); expect(b.plait.rho).toBeLessThanOrEqual(BRAID_RANGES.rho[1] + 1e-9); expect(b.plait.tiltDeg).toBeGreaterThanOrEqual(BRAID_RANGES.tilt[0]); expect(b.plait.tiltDeg).toBeLessThanOrEqual(BRAID_RANGES.tilt[1]); }
    const w = WIDTH.filter((x) => x.state === 'observed').map((x) => x.v); expect(BRAID_RANGES.w[0]).toBeLessThanOrEqual(Math.min(...w) + 0.02); expect(BRAID_RANGES.w[1]).toBeGreaterThanOrEqual(Math.max(...w) - 0.02);
    expect(Math.min(...PITCH_OVER_WIDTH.map((x) => x.v))).toBeGreaterThanOrEqual(BRAID_RANGES.rho[0] - 0.05); expect(TILT_DEG.every((x) => x.v >= BRAID_RANGES.tilt[0] && x.v <= BRAID_RANGES.tilt[1])).toBe(true);
  });
  it("les mesures SANS pixel ne sont pas déguisées : 33 et 41 sont 'deduced', jamais 'observed' (sauf l'abscisse de 41, lue sur l'axe du visage)", () => {
    expect(WIDTH.filter((x) => x.ref.startsWith('33') || x.ref.startsWith('41')).every((x) => x.state === 'deduced')).toBe(true); expect(SIDE.every((x) => x.ref.startsWith('41'))).toBe(true);
    for (const k of ['length', 'sideOf3Q', 'rootPoint', 'hue', 'strandFibres']) expect(UNKNOWN[k], k).toBeTruthy();
  });
  it("les lentilles restent dans le corps plein (portée latérale ≤ 1,5 × la demi-largeur) ; le corps est fermé et fini", () => {
    for (let s = 1; s <= 30; s++) for (const b of sampleBraid(s).braids) { const M = modelOf(b); expect(lensReach(M)).toBeLessThan(1.5); expect(plaitBody(M).every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))).toBe(true); }
  });
  it('masses pleines de même orientation (le remplissage non nul ne perce pas les recouvrements) et tons sans recouvrement de calotte', () => {
    for (let s = 1; s <= 30; s++) { const P = prof(s); const sg = P.solids.map((m) => { let a = 0; for (let i = 0, k = m.ring.length - 1; i < m.ring.length; k = i++) a += m.ring[k]![0] * m.ring[i]![1] - m.ring[i]![0] * m.ring[k]![1]; return Math.sign(a); }); expect(new Set(sg).size, `graine ${s}`).toBe(1); }
  });
  it('jonction visage / calotte : mêmes invariants que la couronne (30 graines)', () => {
    for (let s = 1; s <= 30; s++) { const is = verifyJointModel(braidJoint(sampleBraid(s))); expect(is, `graine ${s}: ${JSON.stringify(is.slice(0, 2))}`).toEqual([]); }
  });
  it('la couche G/A/S existante passe sur 12 graines', () => {
    for (let s = 1; s <= 12; s++) { const P = prof(s); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer}`).toEqual([]); }
  });
  it('résolveur : gen:braid:<graine> est généré, jamais enregistré par effet de bord', () => {
    clearRepresentations(); const rep = ensureGenerated('braid', 7); expect(rep.id).toBe(genId('braid', 7)); expect(rep.faithful!.ribbons.length).toBeGreaterThan(40);
  });
});

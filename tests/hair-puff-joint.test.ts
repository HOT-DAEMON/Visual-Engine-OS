import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { faceLandmarks, halfWidthAt } from '../src/face';
import { FaceParams } from '../src/schema';
import { FACE_LOW, faceHalfAt, horseshoe, lobeThickness, openingRing, sampleSpec, type PuffSpec } from '../src/hair-grammar/puff/puff';
import { sampleTwin, twinJoint } from '../src/hair-grammar/puff/twin';
import { verifyJoint, verifyJointModel } from '../src/hair-grammar/puff/verify';

/** Demi-largeur (en H) du visage RENDU par generateRandomFace(seed) à l'ordonnée t (0 = sommet, 1 = menton). */
function hostHalf(seed: number): (t: number) => number {
  const f = generateRandomFace(seed, { id: 'h', transform: { x: 430, y: 520, scale: 0.9 }, hair: { style: 'bald', color: '#222222', seed: 4 } } as never);
  const host = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const lm = faceLandmarks(FaceParams.parse(host.face), host.width, host.height); const o = lm.outline;
  const top = (o.right[0] as { p0: { y: number } }).p0.y; const H = lm.chinY - top;
  return (t) => halfWidthAt(o, top + t * H) / H;
}

describe('jonction visage / masse de la couronne bouclée (passe 24)', () => {
  it('60 graines : lobes, fond et ouverture respectent leurs invariants', () => {
    for (let s = 1; s <= 60; s++) { const issues = verifyJoint(sampleSpec(s)); expect(issues, `graine ${s}: ${JSON.stringify(issues.slice(0, 2))}`).toEqual([]); }
  });
  it("l'ouverture reste derrière les 60 visages rendus (graines 1-60), pour les deux familles ; FACE_LOW a été bâtie sur 12 d'entre eux (graines 12-23) : les 48 autres sont indépendants", () => {
    const specs = Array.from({ length: 20 }, (_, i) => sampleSpec(200 + i));
    for (let fs = 1; fs <= 60; fs++) { const h = hostHalf(fs); for (const sp of specs) { const issues = verifyJoint(sp, h, 0.03).filter((i) => i.check === 'opening'); expect(issues, `visage ${fs}: ${issues[0]?.detail}`).toEqual([]); }
      for (let i = 0; i < 20; i++) { const issues = verifyJointModel(twinJoint(sampleTwin(300 + i)), h, 0.03).filter((x) => x.check === 'opening'); expect(issues, `jumelles, visage ${fs}: ${issues[0]?.detail}`).toEqual([]); } }
  });
  it("la table FACE_LOW : t croissant ; largeur décroissante à partir des pommettes (t ≥ 0,45) — le plateau 0,34→0,35 avant est mesuré, pas un défaut", () => {
    const T = FACE_LOW as readonly (readonly [number, number])[];
    for (let i = 1; i < T.length; i++) { expect(T[i]![0]).toBeGreaterThan(T[i - 1]![0]); if (T[i - 1]![0] >= 0.45) expect(T[i]![1]).toBeLessThan(T[i - 1]![1]); }
    expect(faceHalfAt(0.3)).toBe(faceHalfAt(0.38)); expect(faceHalfAt(0.1)).toBeLessThan(faceHalfAt(0.3)); expect(faceHalfAt(1.2)).toBe(0.06);
  });
  it('CONTRE-EXEMPLE : un visage étroit (0,15 H) est détecté (ouverture dépasse le visage)', () => {
    expect(verifyJoint(sampleSpec(1), () => 0.15).some((i) => i.check === 'opening')).toBe(true);
  });
  it('CONTRE-EXEMPLE : un lobe mince est détecté (masse de mâchoire < 0,13 H)', () => {
    const thin: PuffSpec = { ...sampleSpec(3), rx: 0.5, lean: 0.14, skew: 0.1 }; const th = lobeThickness(horseshoe(thin), thin.jawT - 0.04);
    expect(!th || Math.min(th[0], th[1]) < 0.13).toBe(true); expect(verifyJoint(thin).some((i) => i.check === 'lobes')).toBe(true);
  });
  it('la dissymétrie est réellement tirée : les deux signes apparaissent, jamais lean et skew de signes opposés', () => {
    const sp = Array.from({ length: 60 }, (_, i) => sampleSpec(i + 1)); expect(sp.some((s) => s.lean > 0.01)).toBe(true); expect(sp.some((s) => s.lean < -0.01)).toBe(true);
    for (const s of sp) expect(s.lean * s.skew).toBeGreaterThanOrEqual(0);
  });
  it("l'ouverture est symétrique et fermée par le bas (même nombre de points de chaque côté)", () => {
    const o = openingRing(sampleSpec(5)); const n = o.length; expect(n % 2).toBe(1);
    for (let i = 0; i < n >> 1; i++) expect((o[i] as readonly number[])[0]! + (o[n - 1 - i] as readonly number[])[0]!).toBeCloseTo(0, 6);
  });
});

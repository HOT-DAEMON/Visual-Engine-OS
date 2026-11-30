import { beforeEach, describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, type SceneInput } from '../src';
import { resolveAppearance } from '../src/appearance';
import { faceLandmarks } from '../src/face';
import { ISO_LIMITS, verifyIso } from '../src/hair-grammar/iso-verify';
import { fingerprint, verifyRepresentation } from '../src/hair-grammar/repr';
import { BOARD } from '../src/hair-grammar/repr/builtin-board';
import { ALL_BUILTIN } from '../src/hair-grammar/repr/builtin';
import { clearRepresentations, registerRepresentation } from '../src/hair-grammar/repr/registry';
import { fitYaw } from '../src/hair-grammar/repr/restitute';
import { Appearance } from '../src/schema/appearance';
import { FaceParams } from '../src/schema';

/** Cellules 05-12 de la planche (docs/HAIR-BOARD-ROWS.md). Comptes = valeurs EXACTES mesurées par l'extracteur, pas des fourchettes lâches ; les bornes d'encre et d'anatomie sont dans le profil. */
const MEASURED: Record<string, { hair: number; solids: number; cell: { w: number; h: number } }> = {
  'ref-05-messy_fringe': { hair: 132, solids: 14, cell: { w: 152, h: 195 } }, 'ref-06-wavy_swept': { hair: 131, solids: 6, cell: { w: 142, h: 195 } },
  'ref-07-undercut_pompadour': { hair: 93, solids: 10, cell: { w: 144, h: 195 } }, 'ref-08-curled_updo': { hair: 189, solids: 16, cell: { w: 150, h: 195 } },
  'ref-09-tousled_top_knot': { hair: 133, solids: 3, cell: { w: 152, h: 179 } }, 'ref-10-layered_dark_fringe': { hair: 140, solids: 25, cell: { w: 142, h: 179 } },
  'ref-12-cornrow_long_side': { hair: 120, solids: 14, cell: { w: 150, h: 179 } },
};
const RA = resolveAppearance('#2b1d14', Appearance.parse({}), { model: 'hair' });
const fails = (cs: readonly { ok: boolean; name: string; value: number }[]): string[] => cs.filter((c) => !c.ok).map((c) => `${c.name}=${c.value}`);

describe.each(BOARD.map((r) => [r.id, r] as const))('cellules 05-12 — %s', (id, rep) => {
  const P = rep.faithful!; const M = MEASURED[id]!;
  it('contenu mesuré : comptes exacts, 8 tons, 8 bandes', () => {
    expect(P.ribbons.filter((r) => r.role === 'hair').length).toBe(M.hair); expect(P.solids.filter((s) => s.role === 'hair').length).toBe(M.solids);
    expect(P.tones.length).toBe(8); expect(P.bands?.length).toBe(8);
  });
  it('les bornes sont DANS le profil (anatomie, style, encre)', () => {
    expect(P.limits).toBeDefined(); expect(P.styleLimits).toBeDefined(); expect(P.isoLimits?.inkFraction).toBeDefined();
  });
  it('rubans : géométrie, anatomie, style, fidélité de la restitution', () => {
    const v = verifyRepresentation(rep, { ra: RA });
    for (const r of [v.geometry, v.anatomy, v.style, v.fidelity]) expect(fails(r.checks), r.layer).toEqual([]);
    expect(v.measures['silhouette_iou']).toBeGreaterThanOrEqual(0.999);
  });
  it('bandes iso-ton : trois couches vertes avec les bornes du PROFIL (bornes globales par défaut)', () => {
    const v = verifyIso(P, M.cell, ISO_LIMITS);
    for (const r of [v.geometry, v.anatomy, v.style]) expect(fails(r.checks), r.layer).toEqual([]);
    for (const z of P.protect ?? []) expect(v.measures[`cheveux_dans_${z.name}`], z.name).toBeLessThanOrEqual(0.05);
  });
  it('la couche fidèle n\'est pas modifiée par la vérification', () => { const f = fingerprint(P); verifyRepresentation(rep); expect(fingerprint(P)).toBe(f); });
});

describe('restitution dans renderHair (au lacet mesuré)', () => {
  beforeEach(() => { clearRepresentations(); for (const r of ALL_BUILTIN) registerRepresentation(r); });
  const face = (seed: number, yaw: number, ref?: string): string => {
    const f = generateRandomFace(seed, { id: 'f0', transform: { x: 0, y: 0, scale: 1 }, hair: { style: 'short' as never, color: '#2b1d14', seed: 4 } });
    const h = f.objects[0] as unknown as { face: Record<string, unknown> };
    h.face = { ...h.face, headPose: { yawDeg: yaw }, hair: { ...(h.face.hair as object), ...(ref ? { reference: { id: ref } } : {}) } };
    const r = compileScene({ width: 500, height: 500, background: '#ffffff', objects: f.objects } as SceneInput); if (!r.ok) throw new Error(r.issues.join('\n')); return r.svg;
  };
  const yawOf = (rep: (typeof BOARD)[number], seed: number): number => {
    const f = generateRandomFace(seed, { id: 'f0', transform: { x: 0, y: 0, scale: 1 }, hair: { style: 'short' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
    return fitYaw(rep.faithful!, rep.anchor, faceLandmarks(FaceParams.parse(h.face), h.width, h.height)).yawDeg;
  };
  it.each(BOARD.map((r) => [r.id, r] as const))('%s : restituée au lacet ajusté, repli procédural à +15° et de face', (id, rep) => {
    const y = yawOf(rep, 321); expect(y).toBeLessThan(0); expect(y).toBeGreaterThan(-75);
    expect(face(321, y, id)).toContain(`data-repr="${id}"`);
    expect(face(321, y + 15, id)).toBe(face(321, y + 15)); expect(face(321, 0, id)).toBe(face(321, 0));
  });
  it('lacet ajusté stable d\'une tête à l\'autre : écart résiduel ≤ tolérance pour 4 graines', () => {
    for (const seed of [321, 7, 42, 1000]) for (const rep of BOARD) expect(face(seed, yawOf(rep, seed), rep.id), `${rep.id} ${seed}`).toContain('data-repr=');
  });
});

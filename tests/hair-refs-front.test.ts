import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { resolveAppearance } from '../src/appearance';
import { faceLandmarks, type FaceLandmarks } from '../src/face';
import { posedFace } from '../src/face/pose';
import { fitYaw } from '../src/hair-grammar/repr';
import { ALL_BUILTIN } from '../src/hair-grammar/repr/builtin';
import { HAIR_REFS_FRONT } from '../src/hair-grammar/repr/builtin-refs-front';
import { inventory } from '../src/hair-grammar/repr/build';
import { verifyRestitution } from '../src/hair-grammar/repr/render-verify';
import { getRepresentation } from '../src/hair-grammar/repr/registry';
import { observedPalette } from '../src/hair-grammar/repr/restitute';
import { referenceHair } from '../src/render/face/hair-reference';
import { Appearance } from '../src/schema/appearance';
import { FaceParams } from '../src/schema';

/** Références de FACE de `references/hair/` (08 puff bouclé haut, 14 couronne afro bouclée ; docs/HAIR-PASS18.md ; 43 touffes jumelles bouclées, 06 carré bouclé retroussé ; docs/HAIR-PASS20.md) : pose `frontal`, lacet 0° imposé, 4 graines × 3 axes de vérification. */
const SEEDS = [321, 7, 42, 1000];
const lmOf = (seed: number): { lm: FaceLandmarks; p: ReturnType<typeof FaceParams.parse> } => {
  const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
  const p = FaceParams.parse(h.face); return { lm: faceLandmarks(p, h.width, h.height), p };
};
const failing = (rep: (typeof HAIR_REFS_FRONT)[number], lm: FaceLandmarks): string[] => { const v = verifyRestitution(rep, lm, { layers: 'bands' }); return [...v.geometry.checks, ...v.anatomy.checks, ...v.style.checks].filter((c) => !c.ok).map((c) => c.name); };
/** Graines où le visage s'écarte trop de la référence (écart de contour > tolérance) : repli procédural, JAMAIS de restitution déformée. */
const FALLBACK: Record<string, number[]> = { 'ref-h08-curly_high_puff': [], 'ref-h14-curly_afro_crown': [7], 'ref-h43-curly_twin_puffs': [], 'ref-h06-voluminous_flip_bob': [], 'ref-h16-blond_curl_crown': [7], 'ref-h41-braided_locks_center': [], 'ref-h04-hime_twin_buns': [] };

describe('références de face (08, 14, 43, 06, 16, 41, 04)', () => {
  it('enregistrées dans ALL_BUILTIN, fidèles, pose frontale, avec provenance', () => {
    expect(HAIR_REFS_FRONT.map((r) => r.id)).toEqual(['ref-h08-curly_high_puff', 'ref-h14-curly_afro_crown', 'ref-h43-curly_twin_puffs', 'ref-h06-voluminous_flip_bob', 'ref-h16-blond_curl_crown', 'ref-h41-braided_locks_center', 'ref-h04-hime_twin_buns']);
    for (const r of HAIR_REFS_FRONT) { expect(ALL_BUILTIN).toContain(r); expect(getRepresentation(r.id)).toBe(r); expect(r.anchor.pose).toBe('frontal'); expect(r.provenance).toMatchObject({ kind: 'reference-extraction' }); }
  });
  it('inventaire mesuré : tons, bandes de gris décroissants, mèches et pleins de cheveux', () => {
    for (const r of HAIR_REFS_FRONT) {
      const inv = inventory(r.faithful!); expect(inv.tones).toBeGreaterThanOrEqual(3); expect(inv.bands).toBeGreaterThanOrEqual(3); expect(inv.landmarks).toBe(true);
      expect([...inv.bandGrays]).toEqual([...inv.bandGrays].sort((a, b) => b - a)); expect(inv.ribbons.hair).toBeGreaterThan(0);
    }
  });
  it('plage de rubans propre au profil (countLimits) respectée', () => {
    for (const r of HAIR_REFS_FRONT) { const P = r.faithful!; const n = P.ribbons.filter((q) => q.role === 'hair').length; expect(P.countLimits).toBeDefined(); expect(n).toBeGreaterThanOrEqual(P.countLimits![0]); expect(n).toBeLessThanOrEqual(P.countLimits![1]); }
  });
  it('lacet ajusté = 0° (référence de face)', () => {
    const { lm } = lmOf(321); for (const r of HAIR_REFS_FRONT) expect(fitYaw(r.faithful!, r.anchor, lm).yawDeg).toBe(0);
  });
  describe.each(HAIR_REFS_FRONT.map((r) => [r.id, r] as const))('%s', (id, rep) => {
    it.each(SEEDS)('graine %i : restituée (ou repli procédural nommé), zéro échec géométrie / anatomie / style', (seed) => {
      const { lm } = lmOf(seed); const v = verifyRestitution(rep, lm, { layers: 'bands' });
      if (FALLBACK[id]!.includes(seed)) { expect(v.restituted).toBe(false); return; }
      expect(v.restituted, `écart ${v.measures['contour_gap']}`).toBe(true); expect(failing(rep, lm)).toEqual([]);
    });
    it('rendu principal : restituée à lacet 0°, rien si la tête est tournée de ≥ 1°', () => {
      const { lm, p } = lmOf(321); const ra = resolveAppearance('#2a1a12', Appearance.parse({}), { model: 'hair' });
      const p2 = { ...p, hair: { ...p.hair, reference: { id, layers: 'bands' as const } } } as typeof p;
      const r0 = referenceHair('t', p2, lm, ra, null); expect(r0).not.toBeNull(); expect(r0!.front.join('')).toContain('<path');
      expect(referenceHair('t', p2, lm, ra, posedFace(lm, 20))).toBeNull();
    });
  });
  describe('palette observée (passe 21, références segmentées 16 et 41)', () => {
    it('profil : palette observée présente, bornée, interpolée en lumière linéaire', () => {
      for (const id of ['ref-h16-blond_curl_crown', 'ref-h41-braided_locks_center']) {
        const P = getRepresentation(id)!.faithful!; expect(P.observedPalette!.lut.length).toBeGreaterThanOrEqual(3); expect(P.observedPalette!.ink).toMatch(/^#[0-9a-f]{6}$/i);
        expect(observedPalette(P)).not.toBeNull();
      }
      expect(observedPalette({ ...getRepresentation('ref-h08-curly_high_puff')!.faithful!, observedPalette: undefined })).toBeNull();
    });
    it('rendu principal : `colors: observed` change les couleurs, sans lui le rendu reste celui du moteur', () => {
      const { lm, p } = lmOf(321); const ra = resolveAppearance('#2a1a12', Appearance.parse({}), { model: 'hair' }); const id = 'ref-h16-blond_curl_crown';
      const mk = (colors?: 'observed') => ({ ...p, hair: { ...p.hair, reference: { id, layers: 'bands' as const, ...(colors ? { colors } : {}) } } }) as typeof p;
      const a = referenceHair('t', mk(), lm, ra, null)!.front.join(''), b = referenceHair('t', mk('observed'), lm, ra, null)!.front.join('');
      expect(a).not.toBe(b); expect(referenceHair('t', mk(), lm, ra, null)!.front.join('')).toBe(a);
    });
  });
});

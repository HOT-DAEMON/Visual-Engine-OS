import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { faceLandmarks } from '../src/face';
import { fitYaw } from '../src/hair-grammar/repr';
import { ALL_BUILTIN } from '../src/hair-grammar/repr/builtin';
import { HAIR_REFS } from '../src/hair-grammar/repr/builtin-refs';
import { inventory } from '../src/hair-grammar/repr/build';
import { FaceParams } from '../src/schema';

/** Coiffure tirée de `references/hair/09.jpg` (docs/HAIR-REFS-IMAGES.md) : crayon, 8 niveaux de ton, rendue par ses BANDES. */
const rep = HAIR_REFS[0]!;
describe('références tirées de images (h09 : chignon tressé)', () => {
  it('est enregistrée dans ALL_BUILTIN, fidèle, avec sa provenance', () => {
    expect(ALL_BUILTIN).toContain(rep);
    expect(rep.id).toBe('ref-h09-braided_updo'); expect(rep.tiers).toEqual(['faithful']);
    expect(rep.provenance).toMatchObject({ kind: 'reference-extraction' });
  });
  it('inventaire mesuré : 8 tons, 8 bandes de gris décroissants, mèches et pleins de cheveux', () => {
    const inv = inventory(rep.faithful!);
    expect(inv.tones).toBe(8); expect(inv.bands).toBe(8); expect(inv.landmarks).toBe(true);
    expect([...inv.bandGrays]).toEqual([...inv.bandGrays].sort((a, b) => b - a));
    expect(inv.ribbons.hair).toBeGreaterThan(100); expect(inv.solids.hair).toBeGreaterThan(0);
  });
  it('couche bandes : 8 niveaux tracés, chaque bande porte un chemin non vide', () => {
    const P = rep.faithful!;
    expect((P as unknown as { trace?: { levels: number[] } }).trace?.levels.length).toBe(8);
    expect((P.bands ?? []).every((b) => b.d.length > 50)).toBe(true);
  });
  it('lacet mesuré trois-quarts (≈ −38°), contour ajusté à moins de 0,05 u', () => {
    const f = generateRandomFace(321, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
    const fit = fitYaw(rep.faithful!, rep.anchor, faceLandmarks(FaceParams.parse(h.face), h.width, h.height));
    expect(fit.yawDeg).toBeLessThan(-30); expect(fit.yawDeg).toBeGreaterThan(-45); expect(Math.abs(fit.gap)).toBeLessThan(0.05);
  });
});

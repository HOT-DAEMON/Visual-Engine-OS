import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { faceLandmarks, type FaceLandmarks } from '../src/face';
import { HAIR_REFS_FRONT } from '../src/hair-grammar/repr/builtin-refs-front';
import { EXTRA_LIMITS, verifyRestitutionExtra } from '../src/hair-grammar/repr/render-verify-extra';
import type { HairRepresentation } from '../src/hair-grammar/repr/types';
import { FaceParams } from '../src/schema';

/** Couche de vérification complémentaire (passe 22, docs/HAIR-PASS22.md) : masse flottante, fente crâne–cheveux, symétrie bilatérale (opt-in). Mêmes 4 graines que `hair-refs-front.test.ts`. */
const SEEDS = [321, 7, 42, 1000];
const lmOf = (seed: number): FaceLandmarks => { const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; return faceLandmarks(FaceParams.parse(h.face), h.width, h.height); };
/** Défauts CONNUS, mesurés et documentés (docs/HAIR-PASS22-REMAINING.md) : fente de 0,044 H au bord du dôme sur la graine 321 de la référence 41. Rien d'autre n'est toléré. */
const KNOWN_GAPS = new Set(['ref-h41-braided_locks_center:321']);
/** Références dont le HAUT est symétrique dans la source (afro de face, touffes jumelles) : symétrie exigée ; les autres (raie latérale, frange balayée, 04) ne l'exigent pas — mesurée et listée seulement. */
const SYMMETRIC = new Set(['ref-h14-curly_afro_crown', 'ref-h43-curly_twin_puffs']);

describe('vérification de rendu — complément (masse flottante, fente crâne–cheveux, symétrie)', () => {
  describe.each(HAIR_REFS_FRONT.map((r) => [r.id, r] as const))('%s', (id, rep) => {
    it.each(SEEDS)('graine %i : aucune masse flottante ni fente inconnue ; symétrie si exigée', (seed) => {
      const v = verifyRestitutionExtra(rep, lmOf(seed), { symmetric: SYMMETRIC.has(id) });
      if (!v.restituted) return;   // repli procédural nommé (cf. hair-refs-front.test.ts)
      expect(v.measures['masse_flottante']).toBeLessThanOrEqual(EXTRA_LIMITS.floating);
      const gaps = v.measures['fentes_crane_nb'] as number; expect(gaps > 0).toBe(KNOWN_GAPS.has(`${id}:${seed}`));
      expect(v.style.checks.filter((c) => !c.ok).map((c) => c.name)).toEqual([]);
    });
  });
  describe('les contrôles discriminent (contre-exemples fabriqués)', () => {
    const base = HAIR_REFS_FRONT.find((r) => r.id === 'ref-h14-curly_afro_crown')!; const P = base.faithful!;
    const variant = (ribbons: typeof P.ribbons): HairRepresentation => ({ ...base, faithful: { ...P, ribbons } });
    const hair = P.ribbons.filter((r) => r.role === 'hair');
    it('coiffure décalée de 0,4 unité hors de l\'axe : la symétrie bilatérale chute et échoue (même rendu en rubans)', () => {
      const lm = lmOf(321); const whole = verifyRestitutionExtra(base, lm, { symmetric: true, layers: 'ribbons' });
      const shifted = verifyRestitutionExtra(variant(P.ribbons.map((r) => ({ ...r, p: r.p.map((q) => [q[0] + 0.4, q[1], q[2]] as typeof q) }))), lm, { symmetric: true, layers: 'ribbons' });
      expect(shifted.style.ok).toBe(false); expect(shifted.measures['symetrie_haut']).toBeLessThan((whole.measures['symetrie_haut'] as number) - 0.05);
    });
    it('un amas de rubans loin au-dessus de la tête : masse flottante détectée', () => {
      const biggest = [...hair].sort((a, b) => b.p.length - a.p.length)[0]!;
      const far = { ...biggest, p: biggest.p.map((q) => [q[0], q[1] - 1.6, q[2]] as typeof q) };
      const lm = lmOf(321); const v = verifyRestitutionExtra(variant([...P.ribbons, far]), lm, { layers: 'ribbons' });
      expect(v.measures['masse_flottante']).toBeGreaterThan(EXTRA_LIMITS.floating); expect(v.geometry.ok).toBe(false);
    });
  });
});

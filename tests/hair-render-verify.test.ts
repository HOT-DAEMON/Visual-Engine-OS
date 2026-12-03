import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { resolveAppearance } from '../src/appearance';
import { faceLandmarks, type FaceLandmarks } from '../src/face';
import { ALL_BUILTIN } from '../src/hair-grammar/repr/builtin';
import { verifyRestitution } from '../src/hair-grammar/repr/render-verify';
import { hairPalette } from '../src/hair-grammar/repr/restitute';
import type { HairRepresentation } from '../src/hair-grammar/repr/types';
import { Appearance } from '../src/schema/appearance';
import { FaceParams } from '../src/schema';

/** Couche de vérification du RENDU restitué (docs/HAIR-RENDER-VERIFY.md) : 12 références × 4 graines. */
const SEEDS = [321, 7, 42, 1000];
const lmOf = (seed: number): FaceLandmarks => { const f = generateRandomFace(seed, { id: 'h', hair: { style: 'bald' as never, color: '#2b1d14', seed: 4 } }); const h = f.objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number }; return faceLandmarks(FaceParams.parse(h.face), h.width, h.height); };
const failing = (rep: HairRepresentation, lm: FaceLandmarks, o = {}): string[] => { const v = verifyRestitution(rep, lm, o); return [...v.geometry.checks, ...v.anatomy.checks, ...v.style.checks].filter((c) => !c.ok).map((c) => c.name); };

/** Échecs MESURÉS et connus, par référence et par graine (rien n'est assoupli : ce sont de vrais défauts, documentés dans docs/HAIR-RENDER-VERIFY.md). Tout autre échec, ou un échec qui disparaît, casse le test. */
const NOSE = 'cheveux sur nez (part)'; const EDGE = 'plus long bord rectiligne / H (taches rectangulaires)'; const FAR = 'cheveux sur oeil_loin (part)';
const KNOWN: Record<string, Record<number, string[]>> = {
  'ref-01-tousled': { 321: [NOSE], 7: [NOSE], 42: [NOSE], 1000: [NOSE] },
  'ref-04-undercut_bun': { 321: [FAR, EDGE], 7: [EDGE], 42: [EDGE], 1000: [EDGE] },
  'ref-05-messy_fringe': { 321: [NOSE], 7: [NOSE], 42: [NOSE], 1000: [NOSE] },
  'ref-10-layered_dark_fringe': { 321: [NOSE] },
  'ref-12-cornrow_long_side': { 7: [EDGE], 42: [EDGE] },
};
/** Les références de FACE (pose `frontal`, lacet 0° imposé) ont leur propre test : tests/hair-refs-front.test.ts. */
const FAITHFUL = ALL_BUILTIN.filter((r) => r.faithful && r.anchor.pose !== 'frontal');
/** Couche de rendu vérifiée : la référence au crayon (h09) est restituée par ses BANDES de ton (`layers: 'bands'`), pas par les rubans. */
const OPTS = (id: string): { layers?: 'bands' } => (id === 'ref-h09-braided_updo' ? { layers: 'bands' } : {});

describe('vérification du rendu restitué', () => {
  it('couvre les 12 références fidèles', () => expect(FAITHFUL.length).toBe(12));
  describe.each(FAITHFUL.map((r) => [r.id, r] as const))('%s', (id, rep) => {
    it.each(SEEDS)('graine %i : restitué au lacet ajusté, échecs = échecs connus', (seed) => {
      const lm = lmOf(seed); const v = verifyRestitution(rep, lm, OPTS(id));
      expect(v.restituted, `lacet ${v.yawDeg}°, écart ${v.measures['contour_gap']}`).toBe(true);
      expect(failing(rep, lm, OPTS(id)).sort()).toEqual([...(KNOWN[id]?.[seed] ?? [])].sort());
    });
  });
  it('hors du lacet de la référence : repli procédural, rien à contrôler (et pas de faux vert silencieux : restituted = 0)', () => {
    const v = verifyRestitution(FAITHFUL[2]!, lmOf(321), { yawDeg: 0 });
    expect(v.restituted).toBe(false); expect(v.measures['restituted']).toBe(0);
  });
  it('la palette du moteur (couleur des cheveux) garde l\'ordre encre ≤ ombre ≤ reflet', () => {
    const ra = resolveAppearance('#d9a441', Appearance.parse({}), { model: 'hair' });
    const v = verifyRestitution(FAITHFUL.find((r) => r.id === 'ref-06-wavy_swept')!, lmOf(321), { pal: hairPalette(ra) });
    expect(v.style.checks.find((c) => c.name.startsWith('palette'))?.ok).toBe(true);
  });
  // — contrôles négatifs : des défauts INJECTÉS doivent être vus —
  const base = FAITHFUL.find((r) => r.id === 'ref-06-wavy_swept')!; const P = base.faithful!;
  it('négatif : une masse rectangulaire pleine (tache) est vue par le contrôle de style', () => {
    // le tracé des masses est LISSÉ (`smoothPath`) : on pose les points tous les 0,04 U sur chaque côté pour que les côtés restent droits
    const side = (a: [number, number], b: [number, number]): [number, number][] => Array.from({ length: 20 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 20, a[1] + ((b[1] - a[1]) * i) / 20] as [number, number]);
    const rect = { role: 'hair' as const, ring: [...side([-0.3, -0.6], [0.5, -0.6]), ...side([0.5, -0.6], [0.5, -0.2]), ...side([0.5, -0.2], [-0.3, -0.2]), ...side([-0.3, -0.2], [-0.3, -0.6])] };
    const bad: HairRepresentation = { ...base, faithful: { ...P, solids: [...P.solids, rect as unknown as (typeof P.solids)[number]] } };
    expect(failing(bad, lmOf(321))).toContain(EDGE);
  });
  it('négatif : un ruban épais posé sur l\'œil proche est vu par le contrôle de géométrie', () => {
    const blob = { role: 'hair' as const, p: [[-0.1, 0, 0.3], [0.1, 0, 0.3]] as [number, number, number][] };
    const bad: HairRepresentation = { ...base, faithful: { ...P, ribbons: [...P.ribbons, blob as unknown as (typeof P.ribbons)[number]] } };
    expect(failing(bad, lmOf(321))).toContain('cheveux sur oeil_proche (part)');
  });
  it('négatif : des cheveux qui montent bien au-dessus du crâne sont vus par l\'anatomie', () => {
    const tall = { role: 'hair' as const, p: [[0, -0.5, 0.05], [0, -1.4, 0.05]] as [number, number, number][] };
    const bad: HairRepresentation = { ...base, faithful: { ...P, ribbons: [...P.ribbons, tall as unknown as (typeof P.ribbons)[number]] } };
    expect(failing(bad, lmOf(321)).some((n) => n.includes('volume au-dessus du crâne'))).toBe(true);
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ISO_LIMITS, verifyIso } from '../src/hair-grammar/iso-verify';
import type { RibbonProfile } from '../src/hair-grammar/ribbon';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';

/** Cellule 04 (chignon bas, côtés rasés, longue mèche latérale) : profil extrait par `analyze-cell.py` + `trace-bands.py`, vérifié par les mêmes trois couches que 01-03 (docs/HAIR-REPR-CELL04.md). */
const P = JSON.parse(readFileSync('src/hair-grammar/profiles/undercut_bun.ribbons.json', 'utf8')) as RibbonProfile;
const CELL = { w: 150, h: 170 };
/** Borne d'encre PROPRE à la cellule : la référence mesure 0,254 (gris < 140, même zone), le rendu 0,257 ; la borne générique 0,1-0,2 vient de cellules plus claires. */
const INK04 = { ...ISO_LIMITS, inkFraction: [0.2, 0.32] as const };
describe('cellule 04 — undercut_bun', () => {
  it('rubans : géométrie, anatomie, style verts', () => {
    for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok).map((c) => `${c.name}=${c.value}`), r.layer).toEqual([]);
  });
  it('bandes iso-ton : trois couches vertes avec la borne d\'encre mesurée', () => {
    const v = verifyIso(P, CELL, INK04);
    for (const r of [v.geometry, v.anatomy, v.style]) expect(r.checks.filter((c) => !c.ok).map((c) => `${c.name}=${c.value}`), r.layer).toEqual([]);
  });
  it('les cheveux ne recouvrent ni le nez, ni la bouche, ni les yeux (l\'œil lointain n\'est plus fondu dans la masse de la mèche)', () => {
    const m = verifyIso(P, CELL, INK04).measures;
    for (const z of ['oeil_loin', 'oeil_proche', 'nez', 'bouche']) expect(m[`cheveux_dans_${z}`], z).toBeLessThanOrEqual(0.05);
  });
  it('contenu mesuré : 8 niveaux de ton, 8 bandes précompilées, 13 masses et 103 rubans de cheveux (l\'ombre du cou et le col sont « visage »)', () => {
    expect(P.tones.length).toBe(8); expect(P.bands?.length).toBe(8);
    expect(P.solids.filter((s) => s.role === 'hair').length).toBe(13); expect(P.ribbons.filter((r) => r.role === 'hair').length).toBe(103);
  });
});

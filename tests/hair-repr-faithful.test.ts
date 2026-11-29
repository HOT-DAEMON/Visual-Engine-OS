import { describe, expect, it } from 'vitest';
import { resolveAppearance } from '../src/appearance';
import { Appearance } from '../src/schema/appearance';
import { BUILTIN } from '../src/hair-grammar/repr/builtin';
import { fingerprint, verifyRepresentation } from '../src/hair-grammar/repr';
import { inventory, ringHoles } from '../src/hair-grammar/repr/build';
import { hairPalette } from '../src/hair-grammar/repr/restitute';

/** Niveau FIDÈLE : la restitution par le chemin du moteur principal garde rubans, masses, tons, trous et silhouette de chaque référence extraite. */
const RA = resolveAppearance('#2b1d14', Appearance.parse({}), { model: 'hair' });
describe.each(BUILTIN.map((r) => [r.id, r] as const))('restitution fidèle — %s', (_id, rep) => {
  const v = verifyRepresentation(rep, { ra: RA });
  it('géométrie, anatomie, style : verts', () => {
    for (const r of [v.geometry, v.anatomy, v.style]) expect(r.checks.filter((c) => !c.ok).map((c) => `${c.name}=${c.value}`), r.layer).toEqual([]);
  });
  it('fidélité : silhouette, tons, comptes de chemins, couche intacte', () => {
    expect(v.fidelity.checks.filter((c) => !c.ok).map((c) => `${c.name}=${c.value}`)).toEqual([]);
    expect(v.measures['silhouette_iou']).toBeGreaterThanOrEqual(0.999);
  });
  it('la couche fidèle est la MÊME donnée (référence, pas copie)', () => {
    const before = fingerprint(rep.faithful!); verifyRepresentation(rep); expect(fingerprint(rep.faithful!)).toBe(before);
  });
  it('inventaire non vide et trous de tons comptés', () => {
    const inv = inventory(rep.faithful!); expect(inv.ribbons.hair).toBeGreaterThan(0); expect(inv.tones).toBeGreaterThan(0); expect(inv.toneHoles).toBeGreaterThanOrEqual(0);
  });
});
describe('outils', () => {
  it('ringHoles : un anneau dans un autre = 1 trou', () => {
    const outer = [[0, 0], [10, 0], [10, 10], [0, 10]] as const; const inner = [[3, 3], [6, 3], [6, 6], [3, 6]] as const;
    expect(ringHoles([outer, inner])).toBe(1); expect(ringHoles([outer])).toBe(0);
  });
  it('palette des cheveux : monotone en luminance', () => {
    const p = hairPalette(RA); const l = [30, 90, 150, 240].map((g) => { const n = parseInt(p.gray(g).slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); });
    expect(l).toEqual([...l].sort((a, b) => a - b));
  });
});

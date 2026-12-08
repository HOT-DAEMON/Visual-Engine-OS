import { describe, expect, it } from 'vitest';
import { describeProfile } from '../src/hair-grammar/descriptors/describe';
import { checkInFamily, makeFamily, rangeOf, type Member } from '../src/hair-grammar/descriptors/family';
import { sampleTwin, twinJoint, twinProfile, twinRing, TWIN_RANGES, HOST_W } from '../src/hair-grammar/puff/twin';
import { sampleSpec } from '../src/hair-grammar/puff/puff';
import { verifyJointModel } from '../src/hair-grammar/puff/verify';
import { faithfulRepresentation } from '../src/hair-grammar/repr/build';
import { FRONTAL } from '../src/hair-grammar/repr/builtin-refs-front';
import { ensureBuiltinRepresentations } from '../src/hair-grammar/repr/init';
import { getRepresentation } from '../src/hair-grammar/repr/registry';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';
import { structureOf } from '../src/hair-grammar/structure/build';

ensureBuiltinRepresentations();
const val = (p: { state: string; value?: number }): number => { if (p.state === 'unknown') throw new Error('inconnu'); return p.value as number; };
const ref = (id: string) => { const r = getRepresentation(id)!; return describeProfile(id, r.faithful!, structureOf(r)!); };
const twin = (seed: number) => { const P = twinProfile(sampleTwin(seed)); return { P, d: describeProfile('t' + seed, P, structureOf(faithfulRepresentation('t' + seed, P, { kind: 'derived', source: 'twin' }, FRONTAL))!, {}, 'gen-stroke') }; };

describe('famille « touffes jumelles » (passe 24, PROVISOIRE : un seul exemple, h43)', () => {
  it('déterministe ; graines différentes → profils différents', () => {
    expect(JSON.stringify(twinProfile(sampleTwin(5)))).toBe(JSON.stringify(twinProfile(sampleTwin(5)))); expect(JSON.stringify(twinProfile(sampleTwin(5)))).not.toBe(JSON.stringify(twinProfile(sampleTwin(6))));
  });
  it('les paramètres tirés restent dans les plages déclarées ; lean et skew de même signe', () => {
    for (let s = 1; s <= 60; s++) { const S = sampleTwin(s); for (const k of ['c', 'r', 'above', 'tp', 'hairlineT', 'jawT', 'dropLen'] as const) { expect(S[k], `${k} graine ${s}`).toBeGreaterThanOrEqual(TWIN_RANGES[k][0] - 1e-9); expect(S[k]).toBeLessThanOrEqual(TWIN_RANGES[k][1] + 1e-9); } expect(S.lean * S.skew).toBeGreaterThanOrEqual(0); expect(S.ty).toBeCloseTo(S.r - S.above, 9); }
  });
  it('deux touffes distinctes : le contour supérieur a deux sommets (rangée sous le sommet : deux traversées par côté pair)', () => {
    for (let s = 1; s <= 20; s++) { const S = sampleTwin(s); const ring = twinRing(S); const row = Math.max(S.ty - S.r * (1 + S.skew), S.ty - S.r * (1 - S.skew)) + 0.03; let n = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i]!; const b = ring[(i + 1) % ring.length]!; if ((a[1] - row) * (b[1] - row) < 0) n++; } expect(n, `graine ${s}`).toBeGreaterThanOrEqual(4); }
  });
  it('jonction visage / masse : 60 graines sans défaut (lobes, fond, ouverture)', () => {
    for (let s = 1; s <= 60; s++) { const issues = verifyJointModel(twinJoint(sampleTwin(s))); expect(issues, `graine ${s}: ${JSON.stringify(issues.slice(0, 2))}`).toEqual([]); }
  });
  it('la couche G/A/S existante passe sur 12 graines', () => {
    for (let s = 1; s <= 12; s++) { const P = twin(s).P; for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer}`).toEqual([]); }
  });
  it('mesure : deux sommets (mass.peaks) et deux lobes sur la plupart des graines ; hauteur compatible avec h43', () => {
    let two = 0; for (let s = 1; s <= 20; s++) { const d = twin(s).d; if (val(d.axes['mass.peaks'] as never) === 2) two++; }
    expect(two).toBeGreaterThanOrEqual(15); const h = val(ref('ref-h43-curly_twin_puffs').axes['mass.above'] as never); expect(h).toBeGreaterThan(0.8);
  });
  it("la largeur est celle de h43 ramenée au visage du moteur : mass.spanW ≈ HOST_W × h43 (écart documenté, pas un défaut)", () => {
    const w43 = val(ref('ref-h43-curly_twin_puffs').axes['mass.spanW'] as never); const ws = Array.from({ length: 12 }, (_, i) => val(twin(i + 1).d.axes['mass.spanW'] as never)); const m = ws.reduce((a, b) => a + b, 0) / ws.length;
    expect(m / w43).toBeGreaterThan(HOST_W - 0.12); expect(m / w43).toBeLessThan(HOST_W + 0.12);
  });
  it('NE se confond PAS avec la couronne bouclée : mass.peaks et mass.lobes séparent les deux familles', () => {
    const crown = Array.from({ length: 12 }, (_, i) => { const P = puffProfileOf(i + 1); return val(P.axes['mass.peaks'] as never); }); const tw = Array.from({ length: 12 }, (_, i) => val(twin(i + 1).d.axes['mass.peaks'] as never));
    expect(Math.min(...tw)).toBeGreaterThanOrEqual(2); expect(crown.filter((x) => x === 1).length).toBeGreaterThanOrEqual(10);
  });
  it("appartenance à la famille d'UN exemple : seuls les axes que le générateur contrôle ET que h43 mesure sont tenus (deux sommets, un lobe, hauteur, équilibre) ; les autres écarts sont documentés", () => {
    const F = makeFamily('twin', [{ id: 'ref-h43', kind: 'stroke', origin: 'reference', d: ref('ref-h43-curly_twin_puffs') } as Member]);
    const held = ['mass.peaks', 'mass.lobes', 'mass.lobeT', 'mass.above', 'mass.balance', 'mass.holes']; let ok = 0;
    for (let s = 101; s <= 140; s++) if (checkInFamily(F, twin(s).d, { origins: 'reference', bounds: 'unbiased', axes: held as never }).pass) ok++;
    expect(ok).toBeGreaterThanOrEqual(36);
    // n = 1 : la plage est h43 ± plancher de mesure, JAMAIS une plage de famille — c'est pourquoi les axes suivants (écarts mesurés dans docs/HAIR-TWIN-PUFFS.md) ne sont pas revendiqués
    const r = rangeOf(F, 'mass.cover', 'stroke', { origins: 'reference', bounds: 'unbiased' })!; expect(r.hi - r.lo).toBeLessThan(0.5);
  });
});
const puffProfileOf = (seed: number) => { const P = puffProfileFromSpec(seed); return describeProfile('c' + seed, P, structureOf(faithfulRepresentation('c' + seed, P, { kind: 'derived', source: 'puff' }, FRONTAL))!, {}, 'gen-stroke'); };
const puffProfileFromSpec = (seed: number) => puffProfile(sampleSpec(seed));

import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated, generatedRepresentation, genId } from '../src/hair-grammar/puff/generated';
describe('résolveur gen:<famille>:<graine>', () => {
  it('enregistre explicitement, est idempotent et déterministe, ne remplace pas une déclaration de l\'hôte', () => {
    clearRepresentations(); expect(getRepresentation(genId('twin', 3))).toBeUndefined();
    const a = ensureGenerated('twin', 3); expect(ensureGenerated('twin', 3)).toBe(a); expect(JSON.stringify(generatedRepresentation('twin', 3))).toBe(JSON.stringify(generatedRepresentation('twin', 3)));
    expect(a.id).toBe('gen:twin:3'); expect(a.provenance.kind).toBe('derived'); expect(a.provenance.note).toContain('PROVISOIRE'); expect(a.jawBacking?.length).toBeGreaterThan(10);
    expect(ensureGenerated('puff', 7).id).toBe('gen:puff:7'); expect(() => generatedRepresentation('puff', -1)).toThrow(RangeError);
    ensureBuiltinRepresentations();
  });
});

import { createHash } from 'node:crypto';
describe('non-régression : empreintes des profils générés (géométrie, pas le rendu)', () => {
  const h = (x: unknown): string => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 16);
  // Si un de ces tests casse APRÈS un changement volontaire du générateur : regarder les planches (scripts/hair-grammar/artefacts-pass24.ts), puis mettre à jour l'empreinte. Jamais l'inverse.
  it('couronne bouclée, graines 1, 7, 12', () => { expect([1, 7, 12].map((s) => h(puffProfile(sampleSpec(s))))).toEqual(['13a085a5db11df2b', 'e47043cbfb03a2c5', '327051626dcfed7d']); });
  it('touffes jumelles, graines 1, 3, 8', () => { expect([1, 3, 8].map((s) => h(twinProfile(sampleTwin(s))))).toEqual(['575b6c3f493934a5', '49ec7bd72c2dfc73', '6af501db2f10fb9c']); });
});
import { puffProfile } from '../src/hair-grammar/puff/puff';

import { describe, expect, it } from 'vitest';
import { AXES, AXIS_IDS } from '../src/hair-grammar/descriptors/axes';
import { describeLocks, describeProfile } from '../src/hair-grammar/descriptors/describe';
import { addMember, checkInFamily, makeFamily, rangeOf, type Member } from '../src/hair-grammar/descriptors/family';
import { anchorOfHead } from '../src/hair-grammar/descriptors/frame';
import { addRings, newMask, type ST } from '../src/hair-grammar/descriptors/mask';
import { massAxes } from '../src/hair-grammar/descriptors/measure-mass';
import { BOB, PIXIE } from '../src/hair-grammar/index';
import { generate } from '../src/hair-grammar/grammar';
import { puffProfile, sampleSpec } from '../src/hair-grammar/puff/puff';
import { faithfulRepresentation } from '../src/hair-grammar/repr/build';
import { FRONTAL } from '../src/hair-grammar/repr/builtin-refs-front';
import { ensureBuiltinRepresentations } from '../src/hair-grammar/repr/init';
import { getRepresentation } from '../src/hair-grammar/repr/registry';
import { verifyRibbonAnatomy, verifyRibbonGeometry, verifyRibbonStyle } from '../src/hair-grammar/ribbon-verify';
import { structureOf } from '../src/hair-grammar/structure/build';

ensureBuiltinRepresentations();
const disc = (cs: number, ct: number, r: number): ST[] => Array.from({ length: 64 }, (_, i) => [cs + r * Math.cos((i / 64) * 2 * Math.PI), ct + r * Math.sin((i / 64) * 2 * Math.PI)] as const);
const val = (p: { state: string; value?: number }): number => { if (p.state === 'unknown') throw new Error('inconnu'); return p.value as number; };
const A = anchorOfHead(0.46, 0.54);
const ref = (id: string) => { const r = getRepresentation(id)!; return describeProfile(id, r.faithful!, structureOf(r)!); };
const puff = (seed: number) => { const P = puffProfile(sampleSpec(seed)); return { P, d: describeProfile('g' + seed, P, structureOf(faithfulRepresentation('g' + seed, P, { kind: 'derived', source: 'puff' }, FRONTAL))!, {}, 'gen-stroke') }; };

describe('axes', () => {
  it('identifiants uniques, tolérances positives, dépendances déclarées', () => {
    expect(new Set(AXIS_IDS).size).toBe(AXES.length);
    for (const a of AXES) { expect(a.tol).toBeGreaterThan(0); expect(['none', 'scale', 'face']).toContain(a.needs); }
  });
});

describe('mesures de masse sur masques synthétiques (valeurs exactes connues)', () => {
  const opts = { exact: true, hasFace: true } as const;
  it('un disque centré sur le sommet : un lobe, un sommet, symétrique, aire = πr²', () => {
    const m = newMask(); addRings(m, [disc(0, -0.15, 0.25)]);
    const a = massAxes(m, A, opts);
    expect(val(a['mass.cover'] as never)).toBeCloseTo(Math.PI * 0.25 ** 2, 1);
    expect(val(a['mass.peaks'] as never)).toBe(1); expect(val(a['mass.lobes'] as never)).toBe(1);
    expect(val(a['mass.symmetry'] as never)).toBeGreaterThan(0.97); expect(Math.abs(val(a['mass.balance'] as never))).toBeLessThan(0.03);
    expect(val(a['mass.above'] as never)).toBeCloseTo(0.4, 1);
  });
  it('deux disques écartés : deux sommets, écart horizontal mesuré, deux lobes', () => {
    const m = newMask(); addRings(m, [disc(-0.4, -0.1, 0.2)]); addRings(m, [disc(0.4, -0.1, 0.2)]);
    const a = massAxes(m, A, opts);
    expect(val(a['mass.peaks'] as never)).toBe(2); expect(val(a['mass.peakGap'] as never)).toBeCloseTo(0.8, 1); expect(val(a['mass.lobes'] as never)).toBe(2);
  });
  it('masse décalée à droite : équilibre positif et symétrie basse', () => {
    const m = newMask(); addRings(m, [disc(0.5, 0.2, 0.3)]);
    const a = massAxes(m, A, opts);
    expect(val(a['mass.balance'] as never)).toBeGreaterThan(0.9); expect(val(a['mass.symmetry'] as never)).toBeLessThan(0.2);
  });
  it('anneau percé : l\'espace négatif enclos est mesuré, un trou minuscule est ignoré', () => {
    const m = newMask(); addRings(m, [disc(0, 0.3, 0.4), disc(0, 0.3, 0.15)]);
    expect(val(massAxes(m, A, opts)['mass.holes'] as never)).toBeGreaterThan(0.1);
    const t = newMask(); addRings(t, [disc(0, 0.3, 0.4), disc(0, 0.3, 0.03)]);
    expect(val(massAxes(t, A, opts)['mass.holes'] as never)).toBe(0);
  });
  it('image coupée en haut : hauteur et sommets inconnus avec la raison, rien d\'extrapolé', () => {
    const m = newMask(); addRings(m, [disc(0, 0, 0.3)]);
    const a = massAxes(m, A, { ...opts, cropTop: true });
    for (const k of ['mass.above', 'mass.peaks', 'mass.peakGap']) { expect((a[k] as never as { state: string }).state).toBe('unknown'); expect(((a[k] as never as { why?: string }).why ?? '').length).toBeGreaterThan(5); }
    expect((a['mass.cover'] as never as { state: string }).state).toBe('observed');
  });
  it('tête tournée de 30° : étendue latérale, équilibre et symétrie inconnus (raccourcis par la pose), hauteur conservée', () => {
    const m = newMask(); addRings(m, [disc(0, -0.1, 0.3)]);
    const a = massAxes(m, A, { ...opts, yawDeg: 30 });
    for (const k of ['mass.spanW', 'mass.balance', 'mass.symmetry']) expect((a[k] as never as { state: string }).state).toBe('unknown');
    expect((a['mass.above'] as never as { state: string }).state).not.toBe('unknown');
  });
  it('sans visage ancré : les axes qui exigent le repère de tête sont inconnus', () => {
    const m = newMask(); addRings(m, [disc(0, 0, 0.3)]);
    const a = massAxes(m, A, { exact: false, hasFace: false });
    for (const k of ['mass.above', 'mass.below', 'mass.balance', 'mass.symmetry', 'mass.peaks', 'mass.lobes', 'mass.fringe', 'lay.hairline']) expect((a[k] as never as { state: string }).state).toBe('unknown');
  });
});

describe('descripteurs des références extraites', () => {
  const ids = ['ref-h14-curly_afro_crown', 'ref-h08-curly_high_puff', 'ref-h04-hime_twin_buns', 'ref-02-side_sweep', 'ref-01-tousled'];
  it('chaque axe est observé / déduit / inconnu, fini quand il est connu, inconnu avec une raison', () => {
    for (const id of ids) {
      const d = ref(id); expect(Object.keys(d.axes).sort()).toEqual([...AXIS_IDS].sort());
      for (const k of AXIS_IDS) { const p = d.axes[k] as { state: string; value?: number; why?: string }; if (p.state === 'unknown') expect((p.why ?? '').length).toBeGreaterThan(5); else expect(Number.isFinite(p.value)).toBe(true); }
    }
  });
  it('mesures connues : twin buns = 2 sommets ; afro de face symétrique ; 3/4 : latéral inconnu', () => {
    expect(val(ref('ref-h04-hime_twin_buns').axes['mass.peaks'] as never)).toBe(2);
    expect(val(ref('ref-h14-curly_afro_crown').axes['mass.symmetry'] as never)).toBeGreaterThan(0.7);
    expect((ref('ref-02-side_sweep').axes['mass.symmetry'] as { state: string }).state).toBe('unknown');
  });
  it('ref-01 (sans visage ancré) : hauteur, sommets et équilibre inconnus, aire connue', () => {
    const d = ref('ref-01-tousled'); expect((d.axes['mass.above'] as { state: string }).state).toBe('unknown'); expect((d.axes['mass.cover'] as { state: string }).state).toBe('observed');
  });
  it('une coiffure générée est décrite avec le sens racine → pointe exact (têtes / queues connues)', () => {
    const d = describeLocks('BOB', generate(BOB, 3)); expect((d.axes['str.head'] as { state: string }).state).toBe('observed'); expect(d.kind).toBe('lock');
  });
});

describe('modèle de famille', () => {
  const mk = (id: string, kind: Member['kind'], d: ReturnType<typeof ref>): Member => ({ id, kind, origin: 'reference', d });
  it('chaque membre élargit la plage ; tol est la demi-largeur minimale', () => {
    const a = ref('ref-h14-curly_afro_crown'); const b = ref('ref-h08-curly_high_puff');
    const F1 = makeFamily('f', [mk('a', 'stroke', a)]); const F2 = addMember(F1, mk('b', 'stroke', b));
    const r1 = rangeOf(F1, 'mass.cover', 'stroke')!; const r2 = rangeOf(F2, 'mass.cover', 'stroke')!;
    expect(r1.hi - r1.lo).toBeCloseTo(2 * 0.12, 6); expect(r2.hi - r2.lo).toBeGreaterThan(r1.hi - r1.lo); expect(r2.n).toBe(2);
  });
  it('axes de trait : jamais comparés entre natures différentes ; axes de masse : mis en commun', () => {
    const F = makeFamily('f', [mk('a', 'stroke', ref('ref-h14-curly_afro_crown'))]);
    expect(rangeOf(F, 'str.curv', 'lock')).toBeNull(); expect(rangeOf(F, 'str.curv', 'gen-stroke')).toBeNull();
    expect(rangeOf(F, 'mass.cover', 'lock')).not.toBeNull();
  });
  it('trop peu d\'axes connus : non concluant, pas validé', () => {
    const F = makeFamily('f', [mk('a', 'stroke', ref('ref-h14-curly_afro_crown'))]);
    const c = checkInFamily(F, describeLocks('BOB', generate(BOB, 1)));
    expect(c.inconclusive).toBe(true); expect(c.pass).toBe(false);
  });
});

describe('famille « couronne bouclée » (puff/puff.ts)', () => {
  it('déterministe : même graine → même profil ; graines différentes → profils différents', () => {
    expect(JSON.stringify(puffProfile(sampleSpec(7)))).toBe(JSON.stringify(puffProfile(sampleSpec(7))));
    expect(JSON.stringify(puffProfile(sampleSpec(7)))).not.toBe(JSON.stringify(puffProfile(sampleSpec(8))));
  });
  it('la couche G/A/S existante passe sur 12 graines (géométrie, anatomie, style : épaisseur, rapport, 3-8 tons)', () => {
    for (let s = 1; s <= 12; s++) { const P = puffProfile(sampleSpec(s)); for (const r of [verifyRibbonGeometry(P), verifyRibbonAnatomy(P), verifyRibbonStyle(P)]) expect(r.checks.filter((c) => !c.ok), `graine ${s} ${r.layer}`).toEqual([]); }
  });
  it('le visage reste dégagé : aucune encre au centre du visage (s = 0, t = 0,55) ni à la lisière dégagée', () => {
    for (let s = 1; s <= 12; s++) { const sp = sampleSpec(s); const P = puffProfile(sp); const d = describeProfile('x', P, structureOf(faithfulRepresentation('x', P, { kind: 'derived', source: 'puff' }, FRONTAL))!, {}, 'gen-stroke'); expect(val(d.axes['mass.above'] as never)).toBeGreaterThan(0.2); expect(val(d.axes['lay.hairline'] as never)).toBeLessThan(0.45); }
  });
  describe('appartenance dans l\'espace des descripteurs', () => {
    const refs = ['ref-h14-curly_afro_crown', 'ref-h08-curly_high_puff', 'ref-h16-blond_curl_crown'];
    const members: Member[] = [...refs.map((id) => ({ id, kind: 'stroke' as const, origin: 'reference' as const, d: ref(id) })), ...Array.from({ length: 40 }, (_, i) => ({ id: 's' + (i + 1), kind: 'gen-stroke' as const, origin: 'seed' as const, d: puff(i + 1).d }))];
    const F = makeFamily('curly-crown', members);
    it('variations (graines de réserve 101-140) : au moins 85 % restent dans la famille', () => {
      let ok = 0; for (let s = 101; s <= 140; s++) if (checkInFamily(F, puff(s).d).pass) ok++;
      expect(ok / 40).toBeGreaterThanOrEqual(0.85);
    });
    it('contre-exemples refusés : touffes jumelles, chignons, tresse, cornrows, balayée, plaquée en arrière', () => {
      for (const id of ['ref-h43-curly_twin_puffs', 'ref-h04-hime_twin_buns', 'ref-h09-braided_updo', 'ref-12-cornrow_long_side', 'ref-02-side_sweep', 'ref-03-swept_back']) { const c = checkInFamily(F, ref(id)); expect(c.pass, id).toBe(false); expect(c.inconclusive, id).toBe(false); expect(c.out.length, id).toBeGreaterThan(0); }
    });
    it('coiffures du moteur à lames (carré, pixie) : non concluantes, jamais validées', () => {
      for (const P of [BOB, PIXIE]) { const c = checkInFamily(F, describeLocks(P.name, generate(P, 5))); expect(c.pass).toBe(false); expect(c.inconclusive).toBe(true); }
    });
  });
});

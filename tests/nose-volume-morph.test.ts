import { describe, expect, it } from 'vitest';
import { composeNose, regionOfAxis } from '../src/face/nose/grammar';
import { dorsumRead } from '../src/head-turntable/nose-volume/dorsum-read';
import { birthMargin, blobs, noseMorphGeometry, noseMorphStyle, selfCrossings, sideChecks } from '../src/head-turntable/nose-volume/verify-morph';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';

/** Richesse morphologique (`docs/NOSE-P3-VERIFY.md`) : les règles passent sur des nez réels et VOIENT un défaut injecté. */
const data = (extra: Record<string, unknown> = {}) => specOf(volumeCase('droit', extra)).nose.regions!.volume!;

describe('défauts injectés', () => {
  it('contour croisé : un nœud papillon compte 1 croisement, un carré 0', () => {
    expect(selfCrossings([[0, 0], [1, 1], [1, 0], [0, 1]])).toBe(1);
    expect(selfCrossings([[0, 0], [1, 0], [1, 1], [0, 1]])).toBe(0);
  });
  it('ombre née du mauvais côté du relief : marge négative', () => {
    expect(birthMargin(0.6, { y: 0.56, height: 0.03 })).toBeLessThan(0);   // bosse au-dessus de la naissance
    expect(birthMargin(0.55, { y: 0.6, height: -0.03 })).toBeLessThan(0);  // ombre née au-dessus d'un creux
    expect(birthMargin(0.52, { y: 0.56, height: 0.03 })).toBeGreaterThan(0);
  });
  it('reflet en deux morceaux : deux taches', () => {
    expect(blobs([1, 1, 0, 0, 0, 0, 0, 1, 1], 3)).toBe(2);
    expect(blobs([1, 1, 0, 0, 1, 0, 0, 0, 0], 3)).toBe(1);
  });
  it('asymétrie non plausible : aile et narine réduites de moitié sont refusées', () => {
    const D = data();
    const broken = { alae: [D.alae[0], { ...D.alae[1], crest: D.alae[1].crest * 0.5 }] as const, nostrils: [D.nostrils[0], { ...D.nostrils[1], long: D.nostrils[1].long * 0.3 }] as const };
    expect(sideChecks(broken).map((c) => c.ok)).toEqual([false, false]);
    expect(sideChecks(D).every((c) => c.ok)).toBe(true);
  });
});

describe('contrats', () => {
  it('un réglage à droite ne touche que le côté droit', () => {
    const base = data(), moved = data({ sides: { right: { flare: 1, height: 1, nostrilSize: 1 } } });
    expect(moved.alae[1].crest).toBeGreaterThan(base.alae[1].crest);
    expect(moved.alae[1].ey).toBeGreaterThan(base.alae[1].ey);
    expect(moved.alae[0].crest).toBeCloseTo(base.alae[0].crest, 10);
    expect(moved.alae[0].ey).toBeCloseTo(base.alae[0].ey, 10);
  });
  it('des côtés tous à zéro donnent les mêmes données qu\'un nez sans côtés', () => {
    expect(data({ sides: { left: {}, right: {} } })).toEqual(data());
  });
  it('une greffe de pointe change la pointe et laisse le dos intact', () => {
    const a = composeNose(11, { family: 'droit', asymmetry: 'none' }).nose, b = composeNose(11, { family: 'droit', asymmetry: 'none', graft: { tip: 'charnu' } }).nose;
    expect(b.morph.tip.size).toBeGreaterThan(a.morph.tip.size);
    expect(b.morph.bridge).toEqual(a.morph.bridge);
    expect(regionOfAxis('morph.bridge.cartilage')).toBe('dorsum');
    expect(regionOfAxis('domes.pinch')).toBe('tip');
  });
  it('busqué : bosse lue, haute ; droit : arête droite', () => {
    const busque = dorsumRead(specOf(volumeCase('busque'))), droit = dorsumRead(specOf(volumeCase('droit')));
    expect(busque.height).toBeGreaterThan(0.02);
    expect(droit.weight).toBeLessThan(0.1);
  });
});

describe('règles sur des nez réels', () => {
  for (const [family, seed] of [['aquilin', 102], ['epate', 31], ['devie', 31], ['retrousse', 31]] as const) {
    it(`${family}/${seed} : aucune règle de morphologie en échec`, () => {
      const spec = specOf(volumeCase(family, {}, seed));
      expect([...noseMorphGeometry(spec), ...noseMorphStyle(spec)].filter((c) => !c.ok)).toEqual([]);
    }, 120000);
  }
});

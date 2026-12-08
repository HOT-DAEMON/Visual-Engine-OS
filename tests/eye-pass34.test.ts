import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EyeSpec } from '../src/schema';
import { canthusAngleDeg, canthusAngleRange, openingGeometry, roundnessForCanthusAngle, roundnessForInnerAngle } from '../src/geometry/eye';
import { applyCanthusMeasure } from '../src/generation/eye-canthus-fit';
import { PHOTO2_IRIS_MEASURES } from '../src/generation/eye-iris-families-photo2';

const cj = JSON.parse(readFileSync('references/eyes/measures-canthi.json', 'utf8'));
const MAX_UNC = 12;
const parse = (e: any): any => EyeSpec.parse({ kind: 'eye', id: 'x', shape: e.shape ?? {}, canthi: e.canthi ?? {} });
const angle = (e: any, side: 'inner' | 'outer'): number => { const p = parse(e); return canthusAngleDeg(openingGeometry(p.shape, p.canthi), side); };

describe('passe 34 — canthi mesurés sur 04, 08a, 10a', () => {
  it('règle d’adoption : une constante n’est dans le moteur que si son incertitude mesurée est ≤ seuil', () => {
    expect(cj.adoption.chordW).toBe(0.1);
    const ad = (r: string, s: 'inner' | 'outer'): any => cj.refs[r][s];
    expect(ad('04', 'outer').adopted).toBe(true); expect(ad('04', 'outer').uncertaintyDeg).toBeLessThanOrEqual(MAX_UNC);
    for (const [r, s] of [['04', 'inner'], ['08a', 'inner'], ['08a', 'outer'], ['10a', 'inner']] as const) { expect(ad(r, s).adopted).toBe(false); expect(ad(r, s).uncertaintyDeg).toBeGreaterThan(MAX_UNC); }
    expect(ad('10a', 'outer').angleDeg).toBeNull();   // sous les cheveux : non mesuré, non inventé
  });
  it('les constantes du moteur sont celles du JSON (et rien de non adopté)', () => {
    expect(PHOTO2_IRIS_MEASURES['prism-star'].canthus).toEqual({ outerAngleDeg: cj.refs['04'].outer.angleDeg });
    expect(PHOTO2_IRIS_MEASURES['fire-halo'].canthus).toEqual({ caruncle: { color: cj.refs['10a'].caruncle.color, widthR: cj.refs['10a'].caruncle.widthR } });
    expect(PHOTO2_IRIS_MEASURES['lime-cyan'].canthus).toBeUndefined();
  });
  it('roundnessForCanthusAngle inverse la géométrie réelle, aux deux côtés ; l’alias interne est identique', () => {
    const p = parse({});
    for (const side of ['inner', 'outer'] as const) {
      const [a0, a1] = canthusAngleRange(p.shape, p.canthi, side); expect(a1).toBeGreaterThan(a0 + 10);
      const target = (a0 + a1) / 2; const r = roundnessForCanthusAngle(p.shape, p.canthi, side, target);
      const q = parse({ canthi: { [side]: { roundness: r } } }); expect(Math.abs(canthusAngleDeg(openingGeometry(q.shape, q.canthi), side) - target)).toBeLessThan(0.3);
    }
    expect(roundnessForInnerAngle(p.shape, p.canthi, 100)).toBe(roundnessForCanthusAngle(p.shape, p.canthi, 'inner', 100));
    expect(roundnessForCanthusAngle(p.shape, p.canthi, 'outer', 20)).toBe(0); expect(roundnessForCanthusAngle(p.shape, p.canthi, 'outer', 179)).toBe(1);
  });
  it('prism-star : l’angle externe RENDU est à ± 3° de la mesure sur almond, sharp et drooping ; l’interne reste inchangé', () => {
    for (const style of ['almond', 'sharp', 'drooping']) {
      const base: any = { kind: 'eye', id: 'x', shape: { style } };
      const e: any = applyCanthusMeasure(base, PHOTO2_IRIS_MEASURES['prism-star'].canthus);
      const [a0, a1] = canthusAngleRange(parse(base).shape, parse(base).canthi, 'outer');
      const target = cj.refs['04'].outer.angleDeg;
      if (target >= a0 && target <= a1) expect(Math.abs(angle(e, 'outer') - target)).toBeLessThan(3);
      else expect(Math.abs(angle(e, 'outer') - target)).toBeLessThanOrEqual(Math.abs(a0 - target) + Math.abs(a1 - target)); // hors plage : angle atteignable le plus proche
      // `roundness` externe ne touche pas l'interne ; seul le recalage des apex de sharp / drooping (enforceApexHeights) le déplace un peu (< 1,5°, mesuré 0,7°)
      expect(Math.abs(angle(e, 'inner') - angle(base, 'inner'))).toBeLessThan(1.5);
      expect(e.canthi.inner?.roundness).toBeUndefined();
    }
  });
  it('silhouettes dont l’angle est fixé (chibi, angular, round externe…) : rien n’est posé, œil rendu inchangé (même objet)', () => {
    for (const style of ['chibi', 'angular', 'circle', 'triangle', 'diamond']) {
      const base: any = { kind: 'eye', id: 'x', shape: { style } };
      expect(applyCanthusMeasure(base, { outerAngleDeg: 132.4 })).toBe(base);
    }
  });
  it('fire-halo : la caroncule mesurée est posée (teinte et taille) ; sans mesure, œil inchangé', () => {
    const e: any = applyCanthusMeasure({ kind: 'eye', id: 'x' } as never, PHOTO2_IRIS_MEASURES['fire-halo'].canthus);
    expect(e.canthi.inner.color).toBe('#8c2227'); expect(e.canthi.inner.caruncle).toBeGreaterThan(0);
    const same: any = { kind: 'eye', id: 'x' }; expect(applyCanthusMeasure(same, undefined)).toBe(same);
  });
});

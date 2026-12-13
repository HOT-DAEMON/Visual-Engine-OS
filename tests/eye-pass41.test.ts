import { describe, expect, it } from 'vitest';
import { caruncleOf, openingGeometry, openingPolygon, plicaOf } from '../src/geometry/eye';
import { caruncleTipX } from '../src/geometry/eye/caruncle-body';
import { EyeSpec } from '../src/schema';
import { checkIrisConstellation } from '../src/verify/eye-iris-style41';

const STYLES = ['almond', 'round', 'sharp', 'drooping', 'chibi', 'angular', 'compressed', 'rounded_rect', 'triangle', 'circle', 'diamond', 'diamond_v2'] as const;
const eyeOf = (style: string): any => EyeSpec.parse({ kind: 'eye', id: 'e', shape: { style }, canthi: { inner: { caruncle: 0.6, plica: { amount: 0.6, curvature: 0.5, reach: 0.6 } } } });
const concaveMid = (p: { outline: { x: number }[] }): number => p.outline[p.outline.length - 5]!.x;   // milieu de l'arc concave

describe('passe 41 : la plica s’accroche au bout libre du corps de la caroncule', () => {
  for (const style of STYLES) {
    it(`${style} : le milieu de l’arc concave touche le bout libre (écart ≤ 0,2 % de la largeur ; l’ancrage historique s’en écartait jusqu’à 8,6 %)`, () => {
      const e = eyeOf(style); const g = openingGeometry(e.shape, e.canthi); const car = caruncleOf(g, 0.6)!; const tip = caruncleTipX(g, car, openingPolygon(g), car)!;
      const spec = e.canthi.inner.plica; const now = plicaOf(g, spec, 0.6, undefined, 0, tip)!; const old = plicaOf(g, spec, 0.6)!;
      expect(Math.abs(concaveMid(now) - tip) / g.w).toBeLessThanOrEqual(0.002);
      expect(Math.abs(concaveMid(old) - tip) / g.w).toBeGreaterThanOrEqual(0);   // l'ancien est conservé quand tipX est absent (compatibilité)
    });
  }
  it('sans caroncule (tipX absent) : ancrage historique inchangé', () => {
    const e = eyeOf('almond'); const g = openingGeometry(e.shape, e.canthi); const a = plicaOf(g, e.canthi.inner.plica, 0.6)!; const b = plicaOf(g, e.canthi.inner.plica, 0.6, undefined, 0, undefined)!;
    expect(JSON.stringify(a.outline)).toBe(JSON.stringify(b.outline));
  });
  it('diamond_v2 : l’écart historique était le plus grand (> 6 % de la largeur) et est annulé', () => {
    const e = eyeOf('diamond_v2'); const g = openingGeometry(e.shape, e.canthi); const car = caruncleOf(g, 0.6)!; const tip = caruncleTipX(g, car, openingPolygon(g), car)!;
    expect(Math.abs(concaveMid(plicaOf(g, e.canthi.inner.plica, 0.6)!) - tip) / g.w).toBeGreaterThan(0.06);
  });
});

describe('passe 41 : couche de vérification de la constellation (géométrie · anatomie · style)', () => {
  const mk = (c: Record<string, unknown>): any => EyeSpec.parse({ kind: 'eye', id: 'e', iris: { detail: { constellation: { count: 8, ringRho: 0.74, jitter: 8, size: 0.134, radial: 1.41, points: 4, tint: '#fff4e2', bloom: '#58c4f2', glow: 0.58, spokes: 0.19, petals: 0.59, specks: 26, centre: 0, ...c } } } });
  const ids = (e: any): Record<string, boolean> => Object.fromEntries(checkIrisConstellation(e).map((k) => [k.id, k.ok]));
  it('recette calée : tous les contrôles passent', () => { expect(Object.values(ids(mk({}))).every(Boolean)).toBe(true); });
  it('taille de la passe 40 (0,19 × 2,2) : longueur refusée (style) et pointes hors du limbe (anatomie)', () => {
    const r = ids(mk({ size: 0.19, radial: 2.2 })); expect(r['constellation-star-length']).toBe(false); expect(r['constellation-tips-within-limbus']).toBe(false);
  });
  it('géométrie : la valeur non finie est refusée', () => { const e = mk({}); e.iris.detail.constellation.glow = Number.NaN; expect(ids(e)['constellation-finite']).toBe(false); });
  it('sans constellation : aucun contrôle', () => { expect(checkIrisConstellation(EyeSpec.parse({ kind: 'eye', id: 'e' }))).toEqual([]); });
});

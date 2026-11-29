import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, type BodyInput } from '../src/body';
import { head3dPlacement, nuchalClipY } from '../src/body/head-back';
import { bodyVolumes } from '../src/body/volume';
import { CRESCENT_MAX, crescentMeasure, deltoidChecks11 } from '../src/verify/body-11';
import { headBackChecks } from '../src/verify/body-11-head';
import { backReliefChecks } from '../src/verify/back-relief';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';
import { liftWraps } from '../scripts/body-11/neg-lift';

const H = bodyHost(), raw = (n: string): BodyInput => ARCHETYPES[n as keyof typeof ARCHETYPES] as BodyInput, hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const probe = (n: string, neg = {}) => { const f = backFigure(n, 11, 180, '40 -10 300 330', 900, 0.12, neg), r = new Resvg(f.svg).render(); return { img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 190 }; };

describe('itération 11 — croissants du deltoïde', () => {
  for (const n of ['teenFemale', 'adultMale', 'muscular']) {
    it(`${n} : les enveloppes n'ajoutent pas de pixels sombres (écart ≤ ${100 * CRESCENT_MAX} %)`, () => {
      const s = bodyVolumes(raw(n), H.a, {}), c = deltoidChecks11(s, raw(n), H.a).find((x) => x.id === 'junction.sty.deltoid-no-crescent')!;
      expect(c.ok, c.detail).toBe(true);
    }, 120_000);
  }
  it('négatif : des enveloppes remontées sur la surface de la masse (retour à la géométrie de l’itération 09) échouent', () => {
    const s = bodyVolumes(raw('teenFemale'), H.a, {}), r = crescentMeasure(liftWraps(s, 0.6), H.a);
    expect(r.delta).toBeGreaterThan(CRESCENT_MAX);
  }, 120_000);
});

describe('itération 11 — relief du dos (gain 1,8, pente 0,7)', () => {
  for (const n of Object.keys(ARCHETYPES)) it(`${n} : tous les contrôles du relief du dos passent`, () => {
    const bad = backReliefChecks(bodyVolumes(raw(n), H.a, {}), raw(n), H.a).filter((c) => !c.ok);
    expect(bad.map((c) => `${c.id}: ${c.detail}`)).toEqual([]);
  }, 60_000);
});

describe('itération 11 — tête de dos', () => {
  it('recalage : l’échelle vaut scale·H/240 et la ligne des yeux 3D tombe sur celle de l’hôte', () => {
    const t = { x: 190, y: 62, scale: 0.27 }, p = head3dPlacement(t, 429.2, 5.9, 0.5638);
    expect(p.scale).toBeCloseTo((0.27 * 429.2) / 240, 6);
    expect(p.y + 240 * p.scale * 0.5638).toBeCloseTo(t.y + t.scale * 5.9, 6);
    expect(nuchalClipY(t, 227.6, 429.2)).toBeCloseTo(62 + 0.27 * (227.6 - 0.12 * 429.2), 6);
  });
  for (const n of ['baby', 'child', 'adultFemale', 'adultMale', 'veryMuscular', 'elderFemale']) {
    it(`${n} : géométrie, anatomie et style de la tête de dos`, () => {
      const bad = headBackChecks(probe(n)).filter((c) => !c.ok);
      expect(bad.map((c) => `${c.id}: ${c.detail}`)).toEqual([]);
    }, 60_000);
  }
  it('négatif géométrie : une tête décalée de 12 unités hors de l’axe du cou échoue', () => {
    const c = headBackChecks(probe('adultMale', { headDx: 12 })).find((x) => x.id === 'head.geo.axis-aligned')!;
    expect(c.ok, c.detail).toBe(false);
  }, 60_000);
  it('négatif anatomie : une tête 1,8 fois trop grande échoue (cou/tête ou tête/épaules)', () => {
    const cs = headBackChecks(probe('adultMale', { headScale: 1.8 })).filter((x) => x.id === 'head.ana.neck-to-head-width' || x.id === 'head.geo.head-vs-shoulders');
    expect(cs.some((c) => !c.ok), cs.map((c) => c.detail).join(' | ')).toBe(true);
  }, 60_000);
});

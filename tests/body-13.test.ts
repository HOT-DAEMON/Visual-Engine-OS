import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { COLLAR_PINCH_MAX, COLLAR_STEP_MAX, collarChecks, collarMeasure } from '../src/verify/body-12';
import type { BackFigureProbe } from '../src/verify/body-11-head';
import { BG } from '../scripts/lib/body-host';
import { backFigure } from '../scripts/lib/figure-back';

const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/** Figure de dos sur l'hôte `seed` (l'ancre de cou suit la graine depuis l'itération 13) ; `neg` : défaut volontaire sur la VRAIE géométrie. */
const probe = (n: string, seed: number, neg: { baseHalfScale?: number } = {}): BackFigureProbe => { const f = backFigure(n, seed, 180, '40 -10 300 330', 900, 0.12, neg), r = new Resvg(f.svg).render(); return { img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, pxPerUnit: 3, originY: -10, clipY: f.clipY, cx: 0 }; };
const bad = (p: BackFigureProbe): string[] => collarChecks(p).filter((c) => !c.ok).map((c) => c.id);

describe('itération 13 — raccord du col : plusieurs hôtes et négatif sur la vraie géométrie', () => {
  it('négatif RÉEL : un cou-crayon (demi-largeur de base × 0,6, vraie géométrie du tronc) échoue neck.sty.no-collar-step, le même corps sur l\'hôte normal passe', () => {
    expect(bad(probe('adultMale', 11))).toEqual([]);
    const m = collarMeasure(probe('adultMale', 11, { baseHalfScale: 0.6 }));
    expect(m.step).toBeGreaterThan(COLLAR_STEP_MAX);
    expect(bad(probe('adultMale', 11, { baseHalfScale: 0.6 }))).toContain('neck.sty.no-collar-step');
  }, 120000);
  it.each([3, 42])('hôte %i (cou ≈ 0,39–0,43 h) : baby et adultMale passent pincement et marche', (sd) => {
    for (const n of ['baby', 'adultMale']) expect({ n, bad: bad(probe(n, sd)) }).toEqual({ n, bad: [] });
  }, 120000);
  // Itération 14 : cause localisée (clés `yt0`/`yt` de `trunk.ts` sur un cou fin) et corrigée par `torso.neckFlare` ; le test n'est plus `it.fails`. Marge faible : 8,3 % contre un seuil de 8,5 % (1 px = 1,2 % de la largeur du cou ici), voir docs/BODY-JUNCTIONS-14.md.
  it('hôte 7 (cou fin) : adultMale passe la marche et le pincement (corrigé à l\'itération 14)', () => {
    expect(collarMeasure(probe('adultMale', 7)).step).toBeLessThanOrEqual(COLLAR_STEP_MAX);
    expect(collarMeasure(probe('adultMale', 7)).pinch).toBeLessThanOrEqual(COLLAR_PINCH_MAX);
  }, 120000);
});

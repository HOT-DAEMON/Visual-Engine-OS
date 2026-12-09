import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { BAND_FRAGMENTS_OK_MAX, bandFragments } from '../scripts/lib/hair-band-fragments';

/**
 * PASSE 36 — « frange de la graine 7 » : fragments de reflet cel (docs/EYES-PASS-36.md § 4). Le défaut est dans le rendu des cheveux (`src/render/face/hair-lock.ts:114`, bande de reflet suivant l'axe d'une mèche bouclée) :
 * hors du périmètre des yeux, signalé à l'auteur de `hair-grammar`. Ce fichier (1) prouve que le DÉTECTEUR distingue une bande continue d'un fragment, (2) marque le défaut connu par un `it.fails` : le jour où la mèche
 * est corrigée, ce test devient rouge et doit être converti en `it` ordinaire.
 */
const band = (pts: [number, number][]): string => `<path d="M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}Z" fill="#f4efea" stroke="#decfbf" stroke-width="0.331" stroke-linejoin="miter" opacity="0.95"/>`;
const loop = (cx: number, cy: number, r: number): [number, number][] => Array.from({ length: 16 }, (_, i) => [cx + r * Math.cos((i / 16) * 6.283), cy + r * Math.sin((i / 16) * 6.283)]);
describe('détecteur de fragments de reflet cel', () => {
  it('une bande longue et continue n’est pas un fragment ; seize petites boucles en sont', () => {
    const long = band([[-120, 0], [-60, -8], [0, -10], [60, -8], [120, 0], [60, 4], [0, 6], [-60, 4], [-90, 2], [-100, 1]]);
    expect(bandFragments(long, 336)).toEqual({ bands: 1, fragments: 0 });
    const frags = Array.from({ length: 16 }, (_, i) => band(loop(-100 + i * 12, 0, 6))).join('');
    expect(bandFragments(frags, 336)).toEqual({ bands: 16, fragments: 16 });
  });
  it('tête sans bande cel : 0 fragment', () => { expect(bandFragments('<svg><path d="M0 0L1 1"/></svg>', 336).fragments).toBe(0); });
});
describe('graine 7 (cheveux bouclés, rendu cel)', () => {
  it.fails('DÉFAUT CONNU : ≤ 10 fragments de reflet dans la frange (57 aujourd’hui)', () => {
    const g: any = generateRandomFace(7, { id: 'f0', transform: { x: 400, y: 420, scale: 1 }, eyeLidDetail: 'auto' } as never);
    const r: any = compileScene({ width: 800, height: 800, background: '#f4ede6', objects: g.objects } as never);
    expect(bandFragments(r.svg as string, g.objects[0].width ?? 336).fragments).toBeLessThanOrEqual(BAND_FRAGMENTS_OK_MAX);
  }, 60_000);
});

import { describe, expect, it } from 'vitest';
import { PART } from '../src/head-turntable/mesh';
import { occlusionInk } from '../src/head-turntable/paint';
import type { GBuf } from '../src/head-turntable/raster';
import { noseCelIslands, scatterOf, ISLAND_MAX } from '../src/head-turntable/nose-volume/verify-cel';
import { transitionChecks, transitionFacts } from '../src/head-turntable/nose-volume/verify-transition';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';

/** Raccords et contacts du nez volumétrique (`docs/NOSE-TRANSITIONS-2.md`). */
const by = (list: readonly { id: string; ok: boolean }[], id: string) => list.find((c) => c.id === id)!;

describe('raccords pointe-columelle-septum et aile-joue', () => {
  it.each(['droit', 'charnu', 'epate', 'fin'])('%s : la columelle pend sous les couloirs, l’aile touche la joue', (family) => {
    const list = transitionChecks(transitionFacts(specOf(volumeCase(family))));
    expect(by(list, 'vol.nose.columella-show').ok).toBe(true);
    expect(by(list, 'vol.nose.ala-cheek').ok).toBe(true);
  }, 60_000);

  it('défauts injectés : columelle noyée et aile flottante sont refusées', () => {
    const f = transitionFacts(specOf(volumeCase('droit'))), list = transitionChecks({ ...f, show: 0, cheekGap: 0.006 });
    expect(by(list, 'vol.nose.columella-show').ok).toBe(false);
    expect(by(list, 'vol.nose.ala-cheek').ok).toBe(false);
  }, 60_000);
});

describe('ombre dessinée d’un seul tenant', () => {
  it.each(['droit', 'charnu'])('%s : aucune tache détachée sur les quatre vues', (family) => {
    expect(noseCelIslands(specOf(volumeCase(family))).ok).toBe(true);
  }, 120_000);

  it('défaut injecté : deux formes et des miettes dépassent la borne', () => {
    const w = 40, on = new Uint8Array(w * w), box = (x0: number, y0: number, s: number): void => { for (let y = y0; y < y0 + s; y++) for (let x = x0; x < x0 + s; x++) on[y * w + x] = 1; };
    box(2, 2, 10); box(20, 2, 10); box(2, 20, 4); box(20, 20, 3);
    expect(scatterOf(on, w)).toBeGreaterThan(ISLAND_MAX);
  });
});

describe('contour d’occultation à hystérésis', () => {
  const W = 40;
  /** Image factice : le nez à gauche de la colonne 20, la tête à droite ; `step(y)` = saut de profondeur à la ligne y. */
  const ink = (step: (y: number) => number): number => {
    const id = new Uint8Array(W * W), depth = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const k = y * W + x; id[k] = x < 20 ? PART.nose : PART.head; depth[k] = x < 20 ? step(y) : 0; }
    return occlusionInk({ w: W, h: W, id, depth } as unknown as GBuf, 0.016, 4).reduce((a, b) => a + b, 0);
  };
  it('un saut franc et long est tracé, prolongé par le saut encore net', () => {
    expect(ink((y) => (y < 25 ? 0.03 : 0.011))).toBe(W - 2);
  });
  it('ni miette trop courte, ni trait sans saut franc', () => {
    expect(ink((y) => (y > 10 && y < 16 ? 0.03 : 0))).toBe(0);
    expect(ink(() => 0.011)).toBe(0);
  });
});

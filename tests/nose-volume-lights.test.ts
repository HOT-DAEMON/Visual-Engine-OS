import { describe, expect, it } from 'vitest';
import { specOf, volumeCase } from '../scripts/nose-volume/kit';
import { v3 } from '../src/head-turntable/math';
import { CREASE_HI, CREASE_LO, noseCreaseShade } from '../src/head-turntable/nose-volume/core';
import { CREASE_MIN_EXTENT, CREASE_MIN_PEAK, creaseZones, pruneCreases, type TipFront } from '../src/head-turntable/nose-volume/creases';
import { noseVolume } from '../src/head-turntable/nose-volume/mesh';
import { noseVolumeLights } from '../src/head-turntable/nose-volume/verify-lights';
import type { V3 } from '../src/head-turntable/types';

/** docs/NOSE-VOLUME-LIGHTS.md : plis lus sous toute lumière, retrait des miettes de pli, comparaison de deux éclairages. */
const by = (c: ReturnType<typeof noseVolumeLights>, id: string): ReturnType<typeof noseVolumeLights>[number] => c.find((q) => q.id === id)!;

const TIP: TipFront = { x: 0.5, y: 5, z: 1, half: 0.02, ry: 0.025 };   // pointe loin de toutes les bandes de test (sauf mention)

/** Bande de triangles le long de x : `n` sommets alignés, longueur `len` (U), occlusion `occ` partout (le reste du maillage : 0). */
function strip(parts: readonly { n: number; len: number; occ: number }[]): { P: V3[]; T: number[][]; UV: [number, number][] } {
  const P: V3[] = [], T: number[][] = [], UV: [number, number][] = []; let y = 0;
  for (const part of parts) {
    const first = P.length;
    for (let i = 0; i < part.n; i++) { P.push(v3((i * part.len) / (part.n - 1), y, 0), v3((i * part.len) / (part.n - 1), y + 0.001, 0)); UV.push([0, 1 - part.occ], [0, 1 - part.occ]); }
    for (let i = 0; i + 1 < part.n; i++) { const a = first + 2 * i; T.push([a, a + 1, a + 2], [a + 1, a + 3, a + 2]); }
    y += 0.1;
  }
  return { P, T, UV };
}

describe('pli lu sous toute lumière : fonction pure', () => {
  it('rien sans levier, rien sans occlusion', () => {
    expect(noseCreaseShade(0, 1, false)).toBe(0);
    expect(noseCreaseShade(0.6, 0, false)).toBe(0);
    expect(noseCreaseShade(0.6, CREASE_LO - 0.01, false)).toBe(0);
  });
  it('pli profond : part de lumière retirée = levier ; bord net en cel, progressif en soft (même seuil que le cœur)', () => {
    expect(noseCreaseShade(0.6, CREASE_HI + 0.05, false)).toBeCloseTo(0.6, 6);
    expect(noseCreaseShade(0.6, (CREASE_LO + CREASE_HI) / 2 - 0.05, false)).toBe(0);
    expect(noseCreaseShade(0.6, (CREASE_LO + CREASE_HI) / 2 - 0.05, true)).toBeGreaterThan(0);
    expect(noseCreaseShade(1, CREASE_HI + 0.3, true)).toBeLessThan(1);   // gain adouci en soft
  });
});

describe('retrait des miettes de pli (creases.ts)', () => {
  it('une miette courte, un filet peu profond sont retirés ; un sillon long et profond reste ; l\'occlusion retombe juste sous le seuil', () => {
    const m = strip([{ n: 6, len: 0.008, occ: 0.24 }, { n: 12, len: 0.12, occ: 0.21 }, { n: 12, len: 0.05, occ: 0.8 }]);
    expect(creaseZones(m.P, m.T, m.UV).length).toBe(3);
    const pruned = pruneCreases(m.P, m.T, m.UV, TIP), left = creaseZones(m.P, m.T, m.UV);
    expect(pruned).toBe(12 + 24);
    expect(left.length).toBe(1);
    expect(left[0]!.peak).toBeCloseTo(0.8, 6);
    expect(1 - m.UV[0]![1]).toBeLessThan(CREASE_LO);   // miette : sous le seuil, sans saut vers 0
    expect(1 - m.UV[0]![1]).toBeGreaterThan(CREASE_LO - 0.01);
  });
  it('une zone peu profonde centrée sur la pointe (couture des dômes) est retirée, la même zone hors de la pointe reste, une zone profonde sur la pointe reste', () => {
    const shallow = (): ReturnType<typeof strip> => strip([{ n: 12, len: 0.04, occ: 0.3 }]), onTip: TipFront = { x: 0.02, y: 0.0005, z: 0, half: 0.02, ry: 0.025 };
    const a = shallow(); expect(pruneCreases(a.P, a.T, a.UV, onTip)).toBe(24);
    const b = shallow(); expect(pruneCreases(b.P, b.T, b.UV, { ...onTip, x: 0.12 })).toBe(0);   // même zone, pointe à 5 demi-largeurs
    const c = strip([{ n: 12, len: 0.04, occ: 0.8 }]); expect(pruneCreases(c.P, c.T, c.UV, onTip)).toBe(0);
  });
  it('sur le nez droit : toute zone restante est assez longue et assez profonde, et les sillons profonds sont conservés', () => {
    const { P, T, UV } = noseVolume(specOf(volumeCase('droit'))).mesh, z = creaseZones(P, T, UV!);
    for (const q of z) { expect(q.extent).toBeGreaterThanOrEqual(CREASE_MIN_EXTENT); expect(q.peak).toBeGreaterThanOrEqual(CREASE_MIN_PEAK); }
    expect(z.filter((q) => q.peak >= 0.6).length).toBeGreaterThanOrEqual(3);
  }, 60_000);
  it('sur le nez charnu : plus aucune zone peu profonde au centre de la pointe (les deux taches de part et d\'autre du reflet)', () => {
    const nv = noseVolume(specOf(volumeCase('charnu'))), A = nv.field.anchors, { P, T, UV } = nv.mesh;
    for (const q of creaseZones(P, T, UV!).filter((r) => r.peak < 0.6)) {
      const xs = q.vertices.map((i) => P[i]!.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2, top = Math.max(...q.vertices.map((i) => P[i]!.z));
      expect(Math.abs(cx - A.tip.x) > 0.5 * A.tipHalf || top < A.tip.z - 0.004).toBe(true);
    }
  }, 60_000);
});

describe('comparaison de deux éclairages sur le nez droit (graine 102)', () => {
  it('le réglage par défaut passe les quatre règles', () => {
    const c = noseVolumeLights(specOf(volumeCase('droit', { volume: { material: { shading: 'computed' } } })));
    for (const id of ['vol.nose.sulci-deep', 'vol.nose.creases-lit', 'vol.nose.creases-any-light', 'vol.nose.light-moves']) expect(by(c, id).ok, `${id} = ${by(c, id).value}`).toBe(true);
  }, 120_000);
  it('défaut injecté : sans `crease`, un pli éclairé disparaît (anatomie dépendante de la lumière) mais l\'ombre bouge toujours', () => {
    const c = noseVolumeLights(specOf(volumeCase('droit', { volume: { material: { shading: 'computed', crease: 0 } } })));
    expect(by(c, 'vol.nose.creases-lit').ok).toBe(false);
    expect(by(c, 'vol.nose.creases-any-light').ok).toBe(false);
    expect(by(c, 'vol.nose.light-moves').ok).toBe(true);
    expect(by(c, 'vol.nose.sulci-deep').ok).toBe(true);
  }, 120_000);
});

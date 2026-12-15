import { Resvg } from '@resvg/resvg-js';
import { sampleWavy, wavyToSleek, type WavyLength } from '../../src/hair-grammar/wavy/spec';
import { buildSleek } from '../../src/hair-grammar/sleek/build';
import { bobProfileOf } from '../../src/hair-grammar/bob/profile';
import { ribbonScene } from '../../src/hair-grammar/ribbon-scene';

/**
 * Mesure l'OMBRE PORTÉE entre mèches (passe 34, docs/HAIR-PASS34-DEPTH.md) sur la sortie RASTÉRISÉE : même graine avec et sans `mat.cast`, scène de structure sur papier uni.
 * Trois grandeurs : part des pixels d'encre recolorés, assombrissement moyen de ceux-là (0-255), et pixels dont l'appartenance à la silhouette change (DOIT être 0 : l'ombre est découpée par les mèches de derrière).
 * Usage : npx tsx scripts/hair-grammar/measure-cast.ts [famille=bob|long] [graine...]
 */
export interface CastMeasure { readonly seed: number; readonly family: WavyLength; readonly shadows: number; readonly inkPx: number; readonly changedShare: number; readonly meanDarkening: number; readonly maskDiffPx: number }
const raster = (svg: string): Uint8Array => new Resvg(svg, { fitTo: { mode: 'width', value: 900 } }).render().pixels as unknown as Uint8Array;
export function measureCast(family: WavyLength, seed: number, scale?: { d?: number; a?: number }): CastMeasure {
  const W = sampleWavy(seed, family); const S = wavyToSleek(W); const S0 = { ...S, mat: { ...S.mat, cast: undefined } };
  const S1 = scale && S.mat.cast ? { ...S, mat: { ...S.mat, cast: { ...S.mat.cast, d: S.mat.cast.d * (scale.d ?? 1), a: Math.min(1, S.mat.cast.a * (scale.a ?? 1)) } } } : S;
  const P1 = bobProfileOf(buildSleek(S1)); const P0 = bobProfileOf(buildSleek(S0));
  const view = { w: 150, h: 170, px: 6 }; const A = new Set(['hair']);
  const a = raster(ribbonScene(P0, view, undefined, A, 'ribbons')); const b = raster(ribbonScene(P1, view, undefined, A, 'ribbons'));
  const paper = [a[0] as number, a[1] as number, a[2] as number]; const isInk = (p: Uint8Array, i: number): boolean => Math.abs((p[i] as number) - paper[0]!) + Math.abs((p[i + 1] as number) - paper[1]!) + Math.abs((p[i + 2] as number) - paper[2]!) > 6;
  let n = 0; let ch = 0; let dL = 0; let outside = 0;
  for (let i = 0; i < a.length; i += 4) {
    const i0 = isInk(a, i); const i1 = isInk(b, i); if (i0) n++; if (i0 !== i1) outside++;
    const d = ((a[i] as number) + (a[i + 1] as number) + (a[i + 2] as number) - (b[i] as number) - (b[i + 1] as number) - (b[i + 2] as number)) / 3; if (i0 && Math.abs(d) > 2) { ch++; dL += d; }
  }
  return { seed, family, shadows: (P1.accessories ?? []).filter((x) => x.kind.endsWith('-cast')).length, inkPx: n, changedShare: ch / Math.max(1, n), meanDarkening: dL / Math.max(1, ch), maskDiffPx: outside };
}
if (process.argv[1]?.endsWith('measure-cast.ts')) {
  const [fam = 'bob', ...seeds] = process.argv.slice(2);
  for (const s of (seeds.length ? seeds : ['3', '7', '11']).map(Number)) { const m = measureCast(fam as WavyLength, s); console.log(fam, s, `ombres ${m.shadows}`, `encre ${m.inkPx}px`, `recolorés ${(m.changedShare * 100).toFixed(1)} %`, `assombrissement ${m.meanDarkening.toFixed(1)}`, `silhouette Δ ${m.maskDiffPx}px`); }
}

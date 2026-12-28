import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { irisFamilyForSeed, irisVariantForSeed } from '../src/generation/eye-iris-pipeline';
import { IRIS_REGISTRY, type IrisFamilyEntry } from '../src/generation/eye-iris-registry';
import { IRIS_AXES, irisAxesOf, varyIris, type IrisAxis } from '../src/generation/eye-iris-variation';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const BASE = { kind: 'eye', id: 'v', seed: 7, finish: 'shaded', eyebrow: null, shape: { width: 300, height: 280, style: 'round' }, iris: { radius: 0.4 }, lashes: { upper: { count: 0 }, lower: { count: 0 } } };
const eyeOf = (e: IrisFamilyEntry, variant: number, axes?: readonly IrisAxis[]): Obj => {
  const out = applyIrisPreset(BASE as never, varyIris(e.build(mulberry32(5)), variant, axes), 'almond', false) as unknown as Obj;
  return { ...out, iris: { ...out.iris, radius: 0.4 } };
};
const pixels = (eye: Obj): Buffer => {
  const r = compileScene({ width: 340, height: 320, background: '#ffffff', objects: [{ ...eye, transform: { x: 170, y: 160 } }] } as never) as { ok: boolean; svg: string; issues: string[] };
  if (!r.ok) throw new Error(r.issues.join('\n'));
  return new Resvg(r.svg, {}).render().pixels;
};
const changed = (a: Buffer, b: Buffer): number => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 6) n++; return n; };

describe('passe 53 — variantes des familles d’iris', () => {
  const originals = IRIS_REGISTRY.map((e) => pixels(eyeOf(e, 0)));

  it('la variante 0 est la famille elle-même ; une variante est déterministe et combine 3 à 6 axes distincts', () => {
    const iris = IRIS_REGISTRY[0]!.build(mulberry32(5));
    expect(varyIris(iris, 0)).toBe(iris);
    expect(varyIris(iris, 41)).toEqual(varyIris(iris, 41));
    for (let v = 1; v <= 200; v++) { const a = irisAxesOf(v); expect(a.length).toBeGreaterThanOrEqual(3); expect(a.length).toBeLessThanOrEqual(6); expect(new Set(a).size).toBe(a.length); }
  });

  it.each(IRIS_AXES)('axe « %s » pris SEUL : l’image change sur la majorité des familles qui portent ce motif', (axis) => {
    // Plusieurs tirages : un axe qui tourne une forme symétrique peut être sans effet sur un tirage, jamais sur tous.
    const touched = IRIS_REGISTRY.filter((e, i) => [101, 202, 303].some((v) => changed(originals[i]!, pixels(eyeOf(e, v, [axis]))) > 25)).length;
    expect(touched).toBeGreaterThanOrEqual(16);
  }, 280_000);

  it('grande richesse, pupille intacte, aucune erreur de géométrie ni d’anatomie', () => {
    for (const e of IRIS_REGISTRY) {
      const iris = e.build(mulberry32(5));
      const variants = Array.from({ length: 12 }, (_, k) => varyIris(iris, (k + 1) * 101));
      expect(new Set(variants.map((v) => JSON.stringify(v))).size, e.id).toBeGreaterThanOrEqual(11);
      for (const v of variants) { expect(v.pupil).toEqual(iris.pupil); expect(v.pupilStyle).toEqual(iris.pupilStyle); }
      for (const v of [101, 505, 909]) {
        const eye = eyeOf(e, v);
        expect(EyeSpec.safeParse(eye).success, `${e.id} ${v}`).toBe(true);
        expect(verifyEye(eye as never).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => `${e.id} ${v} ${c.id}`)).toEqual([]);
      }
    }
  }, 280_000);

  it('visage : mêmes variantes aux deux yeux, `eyeIrisVariation: null` rend la référence, un quart reste fidèle', () => {
    const seeds = Array.from({ length: 600 }, (_, i) => i + 1);
    const share = seeds.filter((s) => irisVariantForSeed(s) === 0).length / 600;
    expect(share).toBeGreaterThan(0.18);
    expect(share).toBeLessThan(0.33);
    const eyes = (s: number, o: Obj = {}): Obj[] => (generateRandomFace(s, o as never).objects as Obj[]).filter((x) => x.kind === 'eye');
    const seed = seeds.find((s) => irisFamilyForSeed(s) && irisVariantForSeed(s) && JSON.stringify(eyes(s)[0]!.iris) !== JSON.stringify(eyes(s, { eyeIrisVariation: null })[0]!.iris))!;
    const [l, r] = eyes(seed);
    expect(l!.iris.detail).toEqual(r!.iris.detail);
    expect(eyes(seed, { eyeIrisVariation: 0 })[0]!.iris).toEqual(eyes(seed, { eyeIrisVariation: null })[0]!.iris);
  }, 120_000);
});

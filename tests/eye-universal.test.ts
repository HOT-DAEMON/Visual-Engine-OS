import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../src';
import { ADVERSARIAL } from '../scripts/lib/eye-universal-cases';
import { ABLATIONS, allOn, changed, contexts, pixels } from '../scripts/eye-universal-matrix';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

/** EYES-UNIVERSAL-COVERAGE-SPEC § 10 (continuité) et § 11 (invariants, cas adverses). La matrice § 7 / § 8 est dans docs/EYES-COVERAGE-MATRIX.md. */
type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const scene = (objects: unknown[]): Obj => ({ width: 400, height: 400, background: '#ffffff', objects });
const one = (o: Obj = {}): Obj => ({ kind: 'eye', id: 'e', seed: 7, transform: { x: 200, y: 200 }, ...o });
const errors = (e: Obj): string[] => verifyEye(EyeSpec.parse(e)).checks.filter((c) => !c.ok && c.severity === 'error').map((c) => c.id);

describe('§ 11 — cas adverses', () => {
  /** Erreur ATTENDUE : le vérificateur doit signaler des cils poussés à 0,6 × 40. */
  const expected: Record<string, string[]> = { 'rond-paupiere-lourde-cils-longs': ['lashes-in-zone'] };
  for (const [name, eyes] of ADVERSARIAL) it(`${name} : compile, reproductible, sans NaN, erreurs attendues seulement`, () => {
    const a = compileScene(scene([...eyes]) as never) as Obj, b = compileScene(scene([...eyes]) as never) as Obj;
    expect(a.ok).toBe(true); expect(a.svg).toBe(b.svg); expect(a.svg).not.toMatch(/NaN|Infinity|undefined/);
    expect(() => new Resvg(a.svg).render()).not.toThrow();
    expect(eyes.flatMap((e) => errors(e as Obj))).toEqual(expected[name] ?? []);
  });
  it('œil fermé : aucune fuite d’iris ni de pupille (changer la famille ne change aucun pixel)', () => {
    const shut = (family: Obj): Buffer => pixels(scene([one({ lids: { closed: {} }, ...family })]), 400);
    expect(changed(shut({}), shut({ pupil: { size: 0.7, shape: 'slit_vertical' }, iris: { limbalRing: 1, fibers: 120 } }), 400)).toBe(0);
  });
});

describe('§ 10 — continuité (aucun saut entre deux images voisines)', () => {
  const sweeps = [['openness', (v: number) => ({ shape: { openness: v } }), 0.05, 1.2], ['gaze.yawDeg', (v: number) => ({ gaze: { yawDeg: v } }), -45, 45], ['gaze.pitchDeg', (v: number) => ({ gaze: { pitchDeg: v } }), -35, 35], ['pupil.size', (v: number) => ({ pupil: { size: v } }), 0.08, 0.7]] as const;
  for (const [label, make, from, to] of sweeps) it(`${label} : le pire pas reste sous 2,5 × le pas médian`, () => {
    const frames = Array.from({ length: 47 }, (_, i) => pixels(scene([one(make(Math.round((from + ((to - from) * i) / 46) * 1000) / 1000))]), 400));
    const steps = frames.slice(1).map((f, i) => changed(frames[i]!, f, 400)).sort((a, b) => a - b);
    expect(steps[steps.length - 1]!).toBeLessThanOrEqual(2.5 * Math.max(1, steps[steps.length >> 1]!));
  }, 120_000);
});

describe('§ 8 — tête en rotation : cils, liner et caroncule de l’œil arrivent à l’écran', () => {
  it('graine 3 (forme procédurale) : retirer chacun change des pixels', () => {
    const build = contexts('tete0', 3)['tete-lacet-0']!;
    const base = build(allOn), a = pixels(base.scene, base.width);
    for (const c of ['cils-hauts', 'cils-bas', 'liner', 'caroncule']) expect(changed(a, pixels(build((e) => ABLATIONS[c]!(allOn(e))).scene, base.width), base.width, base.fromX), c).toBeGreaterThanOrEqual(4);
  }, 120_000);
});

import { describe, expect, it } from 'vitest';
import { mouthExtAnatomyChecks, mouthExtGeometryChecks, mouthExtStyleChecks } from '../src/verify/mouth-ext';
import { SKIN, mx, withMouth } from './helpers-mouth-ext';

const run = (patch: Record<string, unknown>) => {
  const r = mx(patch as never);
  const ctx = { p: r.p, lm: r.lm, nose: r.nose, base: r.mouth, ext: r.ext };
  return [...mouthExtGeometryChecks(ctx), ...mouthExtAnatomyChecks(ctx), ...mouthExtStyleChecks(r.p, SKIN, r.layers.mouth, r.lm.W / 300)];
};
const GRID: Record<string, unknown>[] = [
  { lips: { mode: 'detailed' } },
  { lips: { mode: 'detailed', roll: 1, sag: 0.8, cleft: { amount: 0.9, offset: -0.6 }, sublabial: { bumpLeft: 1, bumpRight: 0.2 } }, commissure: { depth: 1, dimple: 1, crease: 1, pinch: -1 } },
  { lips: { mode: 'detailed', roll: -1, vermilion: { height: 1 } }, finish: { preset: 'veryGloss' } },
  { dentition: { mode: 'individual', family: 'shark' }, oral: { mode: 'anatomical' } },
  { dentition: { mode: 'individual', family: 'irregular', missing: [2, -3], broken: [{ slot: 1, amount: 0.8 }], irregularity: 1, tilt: 1 }, oral: { mode: 'anatomical', tongue: { twist: 1, curl: 1, lift: 1 } } },
  { dentition: { mode: 'individual', family: 'exaggerated', count: 16 }, aperture: { span: 0.7, shape: -1 } },
  { repr: { mode: 'minimalAsym' } }, { repr: { mode: 'partial' } }, { repr: { mode: 'illustrative' }, lips: { mode: 'detailed' } }, { repr: { mode: 'hybrid' }, lips: { mode: 'detailed' } },
];

describe('vérification de la bouche étendue (3 couches)', () => {
  for (const [i, m] of GRID.entries()) {
    it(`configuration ${i + 1} : aucune erreur géométrique, anatomique ou de style`, () => {
      const checks = run(withMouth(m));
      expect(checks.length).toBeGreaterThan(3);
      const fails = checks.filter((c) => !c.ok && c.severity === 'error');
      expect(fails.map((c) => `${c.id}: ${c.value.toFixed(3)} vs ${c.limit.toFixed(3)}`)).toEqual([]);
    });
  }
  it('couvre bien les trois couches', () => {
    const layers = new Set(run(withMouth({ lips: { mode: 'detailed' }, dentition: { mode: 'individual' }, oral: { mode: 'anatomical' } })).map((c) => c.layer));
    expect(layers).toEqual(new Set(['geometry', 'anatomy', 'style']));
  });
  it('mutation : une dent déplacée hors de la cavité est détectée', () => {
    const r = mx(withMouth({ dentition: { mode: 'individual' } }));
    const bad = { ...r.ext, dentition: { ...r.ext.dentition!, upper: r.ext.dentition!.upper.map((t, i) => (i === 0 ? { ...t, poly: t.poly.map((q) => ({ x: q.x, y: q.y - 40 })) } : t)) } };
    const f = mouthExtGeometryChecks({ p: r.p, lm: r.lm, nose: r.nose, base: r.mouth, ext: bad }).find((c) => c.id === 'mouth-ext-teeth-in-cavity')!;
    expect(f.ok).toBe(false);
  });
  it('mutation : un mode à trait qui peindrait du volume est détecté', () => {
    const r = mx(withMouth({ repr: { mode: 'minimal' } }));
    const poisoned = [...r.layers.mouth, '<path fill="url(#t-x-lip-lo)" d="M0 0"/>'];
    const f = mouthExtStyleChecks(r.p, SKIN, poisoned, r.lm.W / 300).find((c) => c.id === 'mouth-ext-stroke-mode-has-no-lip-volume')!;
    expect(f.ok).toBe(false);
  });
  it('mutation : une langue qui flotte au-dessus du plancher est détectée', () => {
    const r = mx(withMouth({ oral: { mode: 'anatomical' } }));
    const t = r.ext.oral!.tongue!;
    const bad = { ...r.ext, oral: { ...r.ext.oral!, tongue: { ...t, body: t.body.map((q) => ({ x: q.x, y: q.y - 60 })) } } };
    const f = mouthExtAnatomyChecks({ p: r.p, lm: r.lm, nose: r.nose, base: r.mouth, ext: bad }).find((c) => c.id === 'mouth-ext-tongue-rests-on-floor')!;
    expect(f.ok).toBe(false);
  });
});

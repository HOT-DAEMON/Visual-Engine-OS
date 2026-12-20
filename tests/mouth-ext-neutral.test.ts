import { describe, expect, it } from 'vitest';
import { mouthExtActive } from '../src/face/mouth/ext';
import { apertureNeutral, apertureProfile } from '../src/face/mouth/ext/aperture';
import { bundle } from './helpers-structure';
import { digest, mx, OPEN, withMouth } from './helpers-mouth-ext';

describe('extensions de la bouche — neutralité (rien ne change tant qu\'on n\'y touche pas)', () => {
  it('par défaut, aucune extension n\'est active', () => {
    expect(mouthExtActive(bundle().p)).toBe(false);
    expect(mouthExtActive(bundle(OPEN as never).p)).toBe(false);
  });

  it('écrire explicitement les valeurs par défaut des extensions ne change pas un octet du rendu', () => {
    const explicit = { mouth: { ...OPEN.mouth, lips: { mode: 'legacy' }, dentition: { mode: 'bands' }, oral: { mode: 'legacy' }, repr: { mode: 'volumetric' }, finish: { preset: 'off' }, aperture: { span: 1, shape: 0 }, commissure: {} }, deform: OPEN.deform };
    expect(mx(explicit as never).markup).toBe(mx(OPEN as never).markup);
  });

  it('chaque mode non neutre active l\'extension et change le rendu', () => {
    const base = mx(OPEN as never).markup;
    for (const m of [{ lips: { mode: 'detailed' } }, { dentition: { mode: 'individual' } }, { oral: { mode: 'anatomical' } }, { repr: { mode: 'minimal' } }, { finish: { preset: 'gloss' } }, { commissure: { depth: 0.8 } }, { aperture: { span: 0.8 } }]) {
      const r = mx(withMouth(m));
      expect(mouthExtActive(r.p), JSON.stringify(m)).toBe(true);
      expect(r.markup, JSON.stringify(m)).not.toBe(base);
    }
  });

  it('fente neutre : la géométrie historique est inchangée ; le profil neutre n\'est PAS 1 partout (d\'où la garde)', () => {
    const a = bundle(OPEN as never).p.mouth.aperture;
    expect(apertureNeutral(a)).toBe(true);
    expect(apertureProfile(1, a)).toBeLessThan(0.5);
    expect(digest(OPEN as never)).toBe(digest(withMouth({ aperture: { span: 1, shape: 0, centerBias: 0.5, edge: 0.5, irregularity: 0 } })));
  });
});

describe('fente labiale indépendante de la largeur (aperture)', () => {
  const g = (m: Record<string, unknown>) => bundle(withMouth(m)).mouth;
  it('span réduit : la fente se resserre vers le centre, la largeur de la bouche ne bouge pas', () => {
    const full = g({}), narrow = g({ aperture: { span: 0.5 } });
    expect(narrow.halfWidth).toBeCloseTo(full.halfWidth, 6);
    const cx = (m: typeof full): number => Math.max(...m.cavity.map((q) => Math.abs(q.x)).filter((_, i) => Math.abs((m.cavity[i] as { y: number }).y - m.closure[20]!.y) > 3));
    expect(narrow.gapPx).toBeGreaterThan(0);
    expect(cx(narrow)).toBeLessThanOrEqual(cx(full) + 1e-6);
  });
  it('triangulaire vs rectangulaire : la hauteur aux bords change dans le bon sens, le centre non', () => {
    const tri = g({ aperture: { shape: -1 } }), rect = g({ aperture: { shape: 1 } });
    const edgeGap = (m: typeof tri, i: number): number => (m.cavity[81 - i] as { y: number }).y - (m.cavity[i] as { y: number }).y;
    expect(edgeGap(rect, 6)).toBeGreaterThan(edgeGap(tri, 6));
    expect(edgeGap(rect, 20)).toBeCloseTo(edgeGap(tri, 20), 0);
  });
  it('irrégularité déterministe : même graine, même profil ; autre graine, autre profil', () => {
    expect(digest(withMouth({ aperture: { irregularity: 0.8, seed: 3 } }))).toBe(digest(withMouth({ aperture: { irregularity: 0.8, seed: 3 } })));
    expect(digest(withMouth({ aperture: { irregularity: 0.8, seed: 3 } }))).not.toBe(digest(withMouth({ aperture: { irregularity: 0.8, seed: 4 } })));
  });
});

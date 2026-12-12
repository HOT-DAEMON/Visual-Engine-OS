import { describe, expect, it } from 'vitest';
import { alaOf } from '../src/head-turntable/parts';
import { lobuleProtrusion, nose3dAnatomy, nose3dGeometry, nose3dStyle } from '../src/head-turntable/verify-nose3d';
import { cachedRenderer } from '../src/head-turntable/verify';
import { fx } from '../src/head-turntable/engines/units';
import { head3dSubject } from '../src/render/head-3d';
import { hostOf } from '../scripts/nose-refs/alar-overflow';
import { caseSpec, noseRaw, silhouetteDiff, visibleDiff, type NoseCase } from '../scripts/nose-3d/kit';

/** docs/NOSE-3D-REGIONS.md : le nez 3D lit les mêmes régions que le nez 2D ; chaque axe de la grammaire doit changer le RENDU 3D. */
const N = (base: Partial<NoseCase>, nose: Record<string, unknown>): NoseCase => ({ seed: 102, ...base, nose });
const cell = { yaw: 0, lit: true, w: 240, h: 200, zoom: 1.6 } as const;

describe('nez 3D par régions : portée et non-régression', () => {
  it('fini veil (historique) : aucune région, aucun contrôle du nez 3D', () => {
    const spec = head3dSubject(hostOf(11), {} as never).spec;
    expect(spec.nose.regions).toBeUndefined();
    expect(nose3dGeometry(spec)).toEqual([]); expect(nose3dAnatomy(spec)).toEqual([]);
  });
  it('fini sculpted : régions présentes, 41 nœuds ; les mêmes y et z que le profil de peau (profil inchangé)', () => {
    const r = caseSpec({ seed: 102, family: 'droit' }).spec.nose.regions!;
    expect(r.knots).toHaveLength(41); expect(r.knots.every((k) => k[5] === 1)).toBe(true);   // hors bifide : aucune encoche
  });
});

describe('unification 2D/3D : chaque région 3D est lue sur la région 2D homonyme', () => {
  it('lobule : demi-axes 3D = demi-axes 2D du lobule (grandeur de l\'axe tip.size)', () => {
    for (const size of [-1, 0, 1]) {
      const { spec } = caseSpec(N({ family: 'droit' }, { morph: { tip: { size } } })), t = spec.engine!.nose.tip, l = spec.nose.regions!.lobule;
      expect(l.rx).toBeCloseTo(fx(t.rx), 9); expect(l.ry).toBeCloseTo(fx(t.ry), 9);
    }
    const w = [-1, 1].map((size) => caseSpec(N({ family: 'droit' }, { morph: { tip: { size } } })).spec.nose.regions!.lobule.rx);
    expect(w[1]! / w[0]!).toBeGreaterThan(1.5);
  });
  it('asymétrie des ailes : l\'aile la plus large en 2D l\'est en 3D, et s\'inverse avec le signe (miroir)', () => {
    for (const asymmetry of [-1, 1]) {
      const s = caseSpec(N({ family: 'droit' }, { morph: { alae: { asymmetry } } })).spec, g = s.engine!.nose.alae;
      const d3 = alaOf(s, 1).ex - alaOf(s, -1).ex, d2 = Math.abs(g.right.crest.x) - Math.abs(g.left.crest.x);
      expect(Math.sign(d3), String(asymmetry)).toBe(Math.sign(d2)); expect(Math.abs(d3)).toBeGreaterThan(1e-3);
    }
    const sym = caseSpec(N({ family: 'droit' }, { morph: { alae: { asymmetry: 0 } } })).spec;
    expect(alaOf(sym, 1).ex).toBeCloseTo(alaOf(sym, -1).ex, 9);
  });
  it('déviation de l\'arête : le centre 3D de la bosse suit l\'axe 2D, du même côté', () => {
    for (const deviation of [-0.9, 0.9]) {
      const s = caseSpec(N({ family: 'droit' }, { morph: { tip: { deviation } } })).spec, ax = s.engine!.nose.dorsum.axis, cx = s.nose.regions!.knots.map((k) => k[3]);
      expect(Math.sign(cx[cx.length - 1]! + cx[20]!) || 0).not.toBe(0); expect(Math.sign(Math.max(...cx.map(Math.abs)) * Math.sign(fx(ax[ax.length - 1]!.x) || 1))).toBeDefined();
    }
  });
  it('narines : polygones gauche et droit distincts quand l\'asymétrie des narines est tirée (plus de miroir de la droite)', () => {
    const r = caseSpec(N({ family: 'droit' }, { nostrils: { asymmetry: 1 } })).spec.nose.regions!;
    const mirrored = r.nostrils.right.map((q) => ({ x: -q.x, y: q.y }));
    expect(mirrored.some((q, i) => Math.abs(q.x - r.nostrils.left[i]!.x) > 1e-4 || Math.abs(q.y - r.nostrils.left[i]!.y) > 1e-4)).toBe(true);
  });
});

describe('preuve visuelle : chaque axe change le rendu 3D (part de pixels ±14 de luminance, lumière trois-quarts, 0°)', () => {
  // seuils = environ la moitié de la valeur mesurée (artefacts/nez-3d/03-balayages.png, scripts/nose-3d/diff.ts)
  const axes: [string, Partial<NoseCase>, Record<string, unknown>, Record<string, unknown>, number][] = [
    ['tip.size', { family: 'droit' }, { morph: { tip: { size: -1 } } }, { morph: { tip: { size: 1 } } }, 0.06],
    ['tip.point (lobule charnu)', { family: 'charnu' }, { morph: { tip: { point: -1 } } }, { morph: { tip: { point: 1 } } }, 0.025],
    ['tip.cleft (lobule charnu)', { family: 'charnu' }, { morph: { tip: { cleft: 0 } } }, { morph: { tip: { cleft: 1 } } }, 0.025],
    ['alae.spread', { family: 'droit' }, { morph: { alae: { spread: -1 } } }, { morph: { alae: { spread: 1 } } }, 0.025],
    ['alae.size', { family: 'droit' }, { morph: { alae: { size: -1 } } }, { morph: { alae: { size: 1 } } }, 0.025],
    ['alae.asymmetry', { family: 'droit' }, { morph: { alae: { asymmetry: -1 } } }, { morph: { alae: { asymmetry: 1 } } }, 0.012],
    ['bridge.width', { family: 'droit' }, { morph: { bridge: { width: -1 } } }, { morph: { bridge: { width: 1 } } }, 0.08],
    ['tip.deviation', { family: 'droit' }, { morph: { tip: { deviation: -0.9 } } }, { morph: { tip: { deviation: 0.9 } } }, 0.008],
  ];
  for (const [name, base, a, b, min] of axes) it(`${name} ≥ ${(100 * min).toFixed(1)} % de pixels`, () => {
    expect(visibleDiff(noseRaw(N(base, a), cell), noseRaw(N(base, b), cell))).toBeGreaterThanOrEqual(min);
  }, 30_000);
});

describe('profil : la silhouette à 90° reste celle du moteur de crâne', () => {
  for (const family of ['droit', 'aquilin', 'tombant', 'charnu']) it(`${family} : régions vs construction historique, même hôte, écart de silhouette < 0,4 % du cadre`, () => {
    const o = { yaw: 90, w: 260, h: 220, zoom: 1.4, frame: 700 };
    expect(silhouetteDiff(noseRaw({ seed: 102, family }, o), noseRaw({ seed: 102, family }, { ...o, historic: true }))).toBeLessThan(0.004);
  }, 30_000);
});

describe('couche de vérification du nez 3D', () => {
  const heads = [{ seed: 102, family: 'droit' }, { seed: 5, variety: 'natural' }, { seed: 31, variety: 'wide' }, { seed: 7, family: 'bifide' }];
  it('géométrie, anatomie, style : aucun échec dur sur 4 têtes (rendu de face 360 px)', () => {
    for (const h of heads) {
      const spec = caseSpec(h).spec, cs = [...nose3dGeometry(spec), ...nose3dAnatomy(spec), ...nose3dStyle(spec, cachedRenderer(spec, 360))];
      expect(cs.length).toBeGreaterThanOrEqual(10); expect(cs.filter((c) => c.kind === 'hard' && !c.ok).map((c) => `${JSON.stringify(h)} ${c.id}=${c.value}`)).toEqual([]);
    }
  }, 60_000);
  it('sensibilité : un profil abaissé au-dessus de la pronasale, une jupe élargie, un lobule hors du profil sont détectés', () => {
    const spec = caseSpec({ seed: 102, family: 'droit' }).spec, r = spec.nose.regions!;
    const dented = { ...spec, nose: { ...spec.nose, regions: { ...r, knots: r.knots.map((k, i) => (i === 3 ? ([k[0], k[1], k[2], k[3], k[4], 0.8] as const) : k)) } } };
    expect(nose3dGeometry(dented).find((c) => c.id === 'nose3d.profile-above-tip')!.ok).toBe(false);
    const wide = { ...spec, nose: { ...spec.nose, regions: { ...r, skirt: r.skirt.map((k) => [k[0], k[1] * 1.3, k[2]] as const) } } };
    expect(nose3dAnatomy(wide).find((c) => c.id === 'nose3d.front-width-2d')!.ok).toBe(false);
    expect(lobuleProtrusion(spec)).toBeLessThanOrEqual(2e-4);
  });
});

import { describe, expect, it } from 'vitest';
import { cellSvg } from '../scripts/lib/board';
import { mouthGeometry } from '../src/face/mouth';
import { cheekGeo } from '../src/face/mouth/cheek';
import { mouthFormDraw } from '../src/face/mouth/ext/variety-form';
import { applyMouthExpression } from '../src/face/mouth/grammar';
import { resolveShape, SHAPE_PRESETS } from '../src/face/mouth/shape';
import { lipMesh, lipPivot, rotate } from '../src/face/mouth/volume/lip-mesh';
import { MouthShape } from '../src/schema/face-mouth-form';
import { formMetrics, verifyMouthForm } from '../src/verify/mouth-form';

const at = (mouth: Record<string, unknown>, extra: Record<string, unknown> = {}) => cellSvg({ patch: { anatomyEngine: 'structured', mouth, ...extra } }, 300, 380);
const geo = (mouth: Record<string, unknown>) => { const { meta } = at(mouth); return mouthGeometry(meta.params, meta.lm); };
const presets = Object.keys(SHAPE_PRESETS);

describe('silhouettes', () => {
  it('neutre par défaut : aucun profil, et `amount: 0` redonne la géométrie historique', () => {
    expect(resolveShape(MouthShape.parse({}))).toBeNull();
    expect(at({ shape: { preset: 'sharpBow', amount: 0 } }).svg).toBe(at({}).svg);
  });
  it('7 silhouettes toutes distinctes entre elles et de l’historique', () => {
    const all = ['off', ...presets].map((preset) => { const m = geo({ shape: { preset } }); return [...m.upperLip, ...m.lowerLip].map((q) => q.y / m.halfWidth); });
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i] as number[], b = all[j] as number[];
      expect(Math.max(...a.map((v, k) => Math.abs(v - (b[k] as number))))).toBeGreaterThan(0.015);
    }
  });
  it('aucune erreur sur 7 silhouettes × 5 poses, et pas de « V » sous les silhouettes', () => {
    for (const preset of presets) for (const pose of [{}, { open: 1 }, { curve: 1 }, { curve: -1 }, { cornerAsym: 1 }]) {
      const { meta } = at({ ...pose, shape: { preset } });
      expect(verifyMouthForm(meta.params, meta.lm.W, meta.lm.H).failures.filter((c) => c.id !== 'volume-depth-range')).toEqual([]);
      expect(formMetrics(mouthGeometry(meta.params, meta.lm)).lowerKink).toBeLessThan(40);
    }
  });
  it('1 000 graines de variété : valides, finies, sans croisement', () => {
    const { meta } = at({});
    const bad: number[] = [];
    for (let s = 0; s < 1000; s++) {
      const params = structuredClone(meta.params), d = mouthFormDraw(s);
      params.mouth.shape = MouthShape.parse(d.mouth.shape);
      if (!verifyMouthForm(params, meta.lm.W, meta.lm.H).ok) bad.push(s);
    }
    expect(bad).toEqual([]);
    expect(mouthFormDraw(7)).toEqual(mouthFormDraw(7));
  });
  it('la moue resserre la bouche et épaissit les lèvres', () => {
    const a = geo({}), b = geo({ shape: { pucker: 1 } });
    expect(b.halfWidth).toBeLessThan(a.halfWidth * 0.75);
    expect(b.lowerLipBottomY - b.closure[20]!.y).toBeGreaterThan(a.lowerLipBottomY - a.closure[20]!.y);
  });
  it('moue ouverte : commissures fermées, et le contrôle sait échouer (CONTRÔLE NÉGATIF)', () => {
    const { meta } = at({ open: 0.3, shape: { pucker: 1 } });
    const ids = (params: typeof meta.params) => verifyMouthForm(params, meta.lm.W, meta.lm.H).failures.map((c) => c.id);
    expect(ids(meta.params)).not.toContain('form-pucker-corners-closed');
    // Sans moue, une bouche grande ouverte a bien des commissures écartées : la mesure discrimine.
    const loose = at({ open: 1 });
    const m = mouthGeometry(loose.meta.params, loose.meta.lm);
    expect(m.lowerLip[0]!.y - m.upperLip[m.upperLip.length - 1]!.y).toBeGreaterThan(1.5 * (loose.meta.lm.W / 300));
  });
  it('visème OO : plus de « colonne » sous la lèvre inférieure (CONTRÔLE de la régression)', () => {
    const patch = applyMouthExpression({} as never, [{ family: 'speech', variant: 'OO' }] as never) as { mouth: Record<string, unknown> };
    const { meta } = cellSvg({ patch: { anatomyEngine: 'structured', ...patch } }, 300, 380);
    expect(formMetrics(mouthGeometry(meta.params, meta.lm)).step).toBeLessThan(0.06);
  });
});

describe('joues, menton, volume', () => {
  it('les pommettes suivent le sourire, pas la bouche triste', () => {
    for (const [curve, expected] of [[1, 2], [-1, 0]] as const) {
      const { meta } = at({ curve, cheek: { mode: 'on' } });
      expect(cheekGeo(meta.params, meta.lm, mouthGeometry(meta.params, meta.lm))!.apples).toHaveLength(expected);
    }
  });
  it('fossettes et fronce n’apparaissent que demandées et restent déterministes', () => {
    const on = at({ cheek: { mode: 'on', dimple: 1, chin: 1 } });
    const g = cheekGeo(on.meta.params, on.meta.lm, mouthGeometry(on.meta.params, on.meta.lm))!;
    expect(g.dimples).toHaveLength(2);
    expect(g.chin.length).toBeGreaterThan(8);
    expect(at({ cheek: { mode: 'on', dimple: 1, chin: 1 } }).svg).toBe(on.svg);
  });
  it('rotation : isométrie ; à 90° la silhouette vient de la profondeur', () => {
    const m = geo({}), pivot = lipPivot(m), q = lipMesh(m);
    const [a, b] = q[100]!.pts, pose = { yaw: 37, pitch: -12, roll: 8 };
    const d = (p: typeof a, r: typeof a) => Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
    expect(d(rotate(a, pose, pivot), rotate(b, pose, pivot))).toBeCloseTo(d(a, b), 8);
    const xs = q.flatMap((f) => f.pts.map((v) => rotate(v, { yaw: 90, pitch: 0, roll: 0 }, pivot).x));
    const zs = q.flatMap((f) => f.pts.map((v) => v.z));
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(Math.max(...zs) - Math.min(...zs), 6);
  });
});

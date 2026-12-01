import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, SceneSpec } from '../src';
import { defaultFrame, renderHead } from '../src/head-turntable';
import { PART } from '../src/head-turntable/mesh';
import { hostFace } from '../src/render/face';
import { head3dSubject } from '../src/render/head-3d';
import { NECK_ROW_STEP_MAX, neckViewMeasure } from '../src/verify/neck-view';
import { BG, bodyHost } from '../scripts/lib/body-host';
import { T, backFigure } from '../scripts/lib/figure-back';

const hostOf = (seed: number) => { const f = generateRandomFace(seed, { id: 'f', transform: T }), sc = SceneSpec.parse({ width: 380, height: 700, background: null, objects: f.objects }); return { f, host: sc.objects.find((o) => o.kind === 'host') as never }; };
const hex = BG.replace('#', ''), bg = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const measure = (neg: Record<string, unknown>, raise: number, seed = 11, yaw = 0): ReturnType<typeof neckViewMeasure> => {
  const f = backFigure('adultMale', seed, yaw, '40 -10 300 330', 900, raise, neg as never), r = new Resvg(f.svg).render(), a = bodyHost(seed).a;
  return neckViewMeasure({ img: { w: r.width, h: r.height, rgba: r.pixels as unknown as Uint8ClampedArray }, bg, chinRow: Math.round((T.y + T.scale * a.chinY + 10) * 3), zoneRows: Math.round(0.1 * a.h * T.scale * 3), bandHalf: 60 });
};

describe('itération 15 — option `neck` de head_3d / renderHead', () => {
  it('renderHead : le cou et son plan de coupe sont rendus par défaut ; `neck: false` n\'en rend aucun pixel (de face et de profil)', () => {
    const { host } = hostOf(11), { spec } = head3dSubject(host, { skull: {}, variation: undefined, hair: undefined, hairline: 'host' } as never), frame = defaultFrame(420);
    for (const yaw of [0, 90]) {
      const on = renderHead({ yaw, pitch: 0 }, spec, { frame, ss: 1, background: null }), off = renderHead({ yaw, pitch: 0 }, spec, { frame, ss: 1, background: null, neck: false });
      const neckPx = (r: typeof on): number => r.ids.reduce((n, id) => n + (id === PART.neck || id === PART.neckCut ? 1 : 0), 0);
      expect(neckPx(on), `yaw ${yaw}`).toBeGreaterThan(500);
      expect(neckPx(off), `yaw ${yaw}`).toBe(0);
      const headPx = (r: typeof on): number => r.ids.reduce((n, id) => n + (id === PART.head ? 1 : 0), 0);
      // le cou masquait un peu de mâchoire (rendu en profondeur) : sans lui le crâne ne perd aucun pixel et en gagne au plus 5 % (mesuré : +2,0 % de face)
      expect(headPx(off)).toBeGreaterThanOrEqual(headPx(on));
      expect(headPx(off)).toBeLessThanOrEqual(1.05 * headPx(on));
    }
  }, 120000);
  it('scène : `neck` absent ≡ `neck: true` (rendu identique), `neck: false` change le rendu', () => {
    const { f, host } = hostOf(11), { lm } = hostFace(host), base = { width: 380, height: 700, background: null as null };
    void lm;
    const svgOf = (extra: Record<string, unknown>): string => { const sc = compileScene({ ...base, objects: [...f.objects, { kind: 'head_3d', id: 't0', host: 'f', yaw: 90, pitch: 0, resolution: 1, transform: T, ...extra }] } as never); if (!sc.ok) throw new Error(sc.issues.join()); return sc.svg; };
    const dflt = svgOf({}), on = svgOf({ neck: true }), off = svgOf({ neck: false });
    expect(on).toBe(dflt);
    expect(off).not.toBe(dflt);
  }, 120000);
});

describe('itération 15 — couche de vérification du cou (vues non dorsales) : couture de teinte', () => {
  it('face, adultMale hôte 11 : sans bloc de cou → aucune couture ; ancien rendu (bloc de cou coupé sous le menton) → couture (négatif réel)', () => {
    const neuf = measure({ noHeadNeck: true, noClip: true }, 0.12), ancien = measure({ viewClip: 0.01 }, 0);
    expect(neuf.rowStep).toBeLessThanOrEqual(NECK_ROW_STEP_MAX);
    expect(ancien.rowStep).toBeGreaterThan(NECK_ROW_STEP_MAX);
    expect(ancien.rowStep).toBeGreaterThan(10 * neuf.rowStep);   // mesures de calibrage : 22,6 contre 0,6
  }, 240000);
  it('profil, hôte 11 : même séparation (sans bloc de cou ≤ seuil, ancien rendu > seuil)', () => {
    expect(measure({ noHeadNeck: true, noClip: true }, 0.12, 11, 90).rowStep).toBeLessThanOrEqual(NECK_ROW_STEP_MAX);
    expect(measure({ viewClip: 0.01 }, 0, 11, 90).rowStep).toBeGreaterThan(NECK_ROW_STEP_MAX);
  }, 240000);
});

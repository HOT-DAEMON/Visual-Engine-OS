import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { followIris, followRho, openingGeometry } from '../src/geometry/eye';
import { generateExtra2Eye, extra2Recipes } from '../src/generation/eye-gallery-ext2';
import { resolveEye } from '../src/render/eye/eye';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { famEye } from '../scripts/eye-refs/calibrate-atoms-lib';
import { scleraGrain } from '../scripts/lib/eye-sclera-grain';

/** Passe 43 — `iris.pupilFollow` : les atomes radiaux de l'iris suivent le bord de la pupille (EYE-05 x EYE-04). */
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
/** Œil minimal : iris noir + un seul anneau blanc 0,5-0,6, pupille de repos 0,2, réponse lumineuse circulaire. */
const ringEye = (light: number, follow?: number): any => {
  const e: any = generateExtra2Eye(idx); e.microdetail = null; e.eyebrow = null; delete e.transform; e.lashes = { upper: { count: 0 }, lower: { count: 0 } };
  e.iris = { ...e.iris, detail: null, layers: [{ color: '#000000', mask: 'full', opacity: 1, feather: 0 }, { color: '#ffffff', mask: 'ring', inner: 0.5, outer: 0.6, opacity: 1, feather: 0.05 }], fibers: 0, glow: null, limbalRing: 0, ...(follow === undefined ? {} : { pupilFollow: follow }) };
  e.pupil = { ...e.pupil, size: 0.2, response: { model: 'circular', light, follow: 0 } }; e.highlights = { list: [] };
  return e;
};
/** Centre de l'anneau mesuré dans les pixels (fraction du rayon d'iris), sur la ligne horizontale qui passe par le centre de l'iris, hors pupille. */
const ringCentre = (input: any): { centre: number; pupil: number } => {
  const r: any = compileScene({ width: 700, height: 460, background: '#ff00ff', objects: [{ kind: 'eye', id: 'e', transform: { x: 350, y: 230 }, ...input }] } as never);
  const px = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: 700 } }).render().pixels as unknown as Uint8Array;
  const eye = resolveEye(EyeSpec.parse(input)); const c = irisCenter(eye, openingGeometry(eye.shape, eye.canthi)); const { rx } = irisRadii(eye);
  let sw = 0, sx = 0; const y = Math.round(230 + c.y);
  for (let x = Math.round(350 + c.x + eye.pupil.size * rx * 1.05); x < 350 + c.x + rx * 0.97; x++) { const L = px[(y * 700 + x) * 4]!; if (L > 20) { sw += L; sx += (L * (x - 350 - c.x)) / rx; } }
  return { centre: sx / sw, pupil: eye.pupil.size };
};

describe('followRho : le stroma s’étire entre le bord de la pupille et le limbe', () => {
  it('le limbe ne bouge pas, l’ancien bord de pupille devient le nouveau, k = 0 ou pupille inchangée = identité', () => {
    expect(followRho(1, 0.2, 0.3, 1)).toBe(1);
    expect(followRho(0.2, 0.2, 0.3, 1)).toBeCloseTo(0.3, 12);
    expect(followRho(0.55, 0.2, 0.3, 0)).toBe(0.55);
    expect(followRho(0.55, 0.2, 0.2, 1)).toBe(0.55);
  });
  it('conserve la fraction du chemin pupille -> limbe, reste monotone et borné', () => {
    const u = (r: number, p: number): number => (r - p) / (1 - p);
    expect(u(followRho(0.6, 0.2, 0.35, 1), 0.35)).toBeCloseTo(u(0.6, 0.2), 12);
    let prev = -1; for (let r = 0; r <= 1.0001; r += 0.05) { const v = followRho(Math.min(1, r), 0.2, 0.4, 0.7); expect(v).toBeGreaterThanOrEqual(prev); expect(v).toBeLessThanOrEqual(1); expect(v).toBeGreaterThanOrEqual(0); prev = v; }
  });
  it('un suivi partiel se place entre la position fixe et la position suivie', () => {
    const full = followRho(0.6, 0.2, 0.3, 1), half = followRho(0.6, 0.2, 0.3, 0.5);
    expect(half).toBeCloseTo((0.6 + full) / 2, 12);
  });
});

describe('followIris / resolveEye : identité si le suivi est absent ou si la pupille ne change pas', () => {
  const eye = EyeSpec.parse(ringEye(0.9));
  it('sans `pupilFollow`, l’iris résolu est celui de la spécification (même objet)', () => {
    expect(followIris(eye.iris, 0.2, 0.128)).toBe(eye.iris);
    expect(resolveEye(eye).iris.layers).toEqual(eye.iris.layers);
  });
  it('en réponse `fixed`, même avec `pupilFollow: 1`, rien ne bouge', () => {
    const e = EyeSpec.parse({ ...ringEye(0.9, 1), pupil: { ...ringEye(0.9).pupil, response: { model: 'fixed' } } });
    expect(resolveEye(e).iris.layers).toEqual(e.iris.layers);
  });
  it('les bornes du schéma restent respectées pour les atomes de détail (collerette, vides, arcs, constellation, braises)', () => {
    const e: any = famEye('ice-star'); const d = e.iris.detail as any;
    const moved = followIris({ ...e.iris, pupilFollow: 1, detail: { ...d, collarette: { radius: 0.31 }, voids: [{ inner: 0, outer: 0.06, strength: 0.3 }] } } as never, 0.12, 0.5);
    expect(EyeSpec.shape.iris.safeParse(moved).success).toBe(true);
  });
});

describe('EYE-05 x EYE-04 : l’anneau suit la pupille dans les pixels', () => {
  const at = (light: number, follow?: number) => ringCentre(ringEye(light, follow));
  it('pupille dilatée -> contractée : l’anneau suivi se déplace avec elle, l’anneau fixe reste (à la fenêtre de mesure près)', () => {
    const f = [at(0.1, 1), at(0.5, 1), at(0.9, 1)], n = [at(0.1), at(0.5), at(0.9)];
    expect(f[0]!.pupil).toBeGreaterThan(f[2]!.pupil + 0.1);
    expect(f[0]!.centre - f[2]!.centre).toBeGreaterThan(0.045);        // mesuré : 0,559 -> 0,498
    expect(f[0]!.centre).toBeGreaterThan(f[1]!.centre); expect(f[1]!.centre).toBeGreaterThan(f[2]!.centre);
    expect(Math.abs(n[0]!.centre - n[2]!.centre)).toBeLessThan(0.03);  // sans suivi : 0,523 / 0,539 (biais de la fenêtre hors pupille)
  });
  it('un suivi de 0,5 déplace l’anneau de moitié', () => {
    const full = at(0.1, 1).centre - at(0.5, 1).centre, half = at(0.1, 0.5).centre - at(0.5, 0.5).centre;
    expect(half).toBeGreaterThan(full * 0.3); expect(half).toBeLessThan(full * 0.75);
  });
});

describe('vérification G/A/S du suivi de pupille', () => {
  const ids = (e: any) => verifyEye(e).checks.filter((c) => c.id.startsWith('pupil-follow'));
  it('rien n’est émis quand le suivi est absent', () => { expect(ids(ringEye(0.1))).toHaveLength(0); });
  it('géométrie, anatomie et style sont émis et passent quand la pupille bouge', () => {
    const c = ids(ringEye(0.1, 1)); expect(c.map((x) => x.id).sort()).toEqual(['pupil-follow-finite', 'pupil-follow-limbus-fixed', 'pupil-follow-order', 'pupil-follow-rings-outside-pupil', 'pupil-follow-shift-visible']);
    expect(c.every((x) => x.ok)).toBe(true);
    expect(c.find((x) => x.id === 'pupil-follow-rings-outside-pupil')!.layer).toBe('anatomy');
  });
  it('pas de contrôle de style quand la pupille ne change pas (réponse fixe)', () => {
    const e = ringEye(0.5, 1); e.pupil.response = { model: 'fixed' };
    expect(ids(e).some((x) => x.id === 'pupil-follow-shift-visible')).toBe(false);
  });
});

describe('grain de la sclère : mesure sensible au grain épars (scripts/eye-refs/sclera_grain.py)', () => {
  const REF = (JSON.parse(readFileSync('references/eyes/measures.json', 'utf8')).eyes as Record<string, { scleraGrain?: { sigma: number } }>);
  const refSigma = Object.values(REF).map((m) => m.scleraGrain?.sigma).filter((v): v is number => v !== undefined);
  const at = (st: unknown) => { const e: any = generateExtra2Eye(idx); delete e.transform; e.microdetail = { vessels: null, chroma: null, tearFilm: null, occlusion: 0, imperfections: 0, scleraTexture: st }; return scleraGrain(e)!; };
  it('les références sont mesurées (7 yeux avec sclère visible) : sigma fin 0,4 à 1,6', () => {
    expect(refSigma.length).toBeGreaterThanOrEqual(7); expect(Math.min(...refSigma)).toBeGreaterThan(0.3); expect(Math.max(...refSigma)).toBeLessThan(1.7);
  });
  it('le grain du moteur fait monter le sigma fin de façon monotone (mesuré 0,695 / 0,768 / 0,873 / 0,936) ; les marbrures ne le touchent pas', () => {
    const s = [null, { grain: 0.35, mottling: 0 }, { grain: 0.7, mottling: 0 }, { grain: 1, mottling: 0 }].map((x) => at(x));
    expect(s[1]!.sigma).toBeGreaterThan(s[0]!.sigma * 1.06); expect(s[2]!.sigma).toBeGreaterThan(s[1]!.sigma * 1.06); expect(s[3]!.sigma).toBeGreaterThan(s[2]!.sigma);
    expect(s[2]!.sparse).toBeGreaterThan(s[0]!.sparse * 1.5);
    expect(Math.abs(at({ grain: 0, mottling: 0.8 }).sigma - s[0]!.sigma)).toBeLessThan(0.02);
  }, 120000);
  it('un grain de 0,7 reste dans la plage des références (le grain ne dépasse pas ce que montrent les dessins)', () => {
    const g = at({ grain: 0.7, mottling: 0 }).sigma; expect(g).toBeGreaterThanOrEqual(Math.min(...refSigma)); expect(g).toBeLessThanOrEqual(Math.max(...refSigma));
  }, 60000);
});

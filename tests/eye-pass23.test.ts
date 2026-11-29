import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, lightVector } from '../src';
import { EyeSpec } from '../src/schema';
import { clearHighlightOfPupil, placeHighlights, pupilContoursAll, pupilKeepOut } from '../src/geometry/eye';
import { resolveEye } from '../src/render/eye/eye';
import { highlightOffsets, irisRadii } from '../src/render/eye/helpers';
import { halfVectorXY, toLocal } from '../src/lighting/light';
import { checkSecondaryHighlight } from '../src/verify/eye-clearance';
import { verifyEye } from '../src/verify/eye';

/**
 * PASSE 23 — le reflet SECONDAIRE (petit reflet opposé à la source) quitte la pupille, ronde comprise. Avant : 74 yeux sur 74 de 60 visages générés le posaient entièrement dans la pupille
 * (à 55° d'élévation le vecteur médian est court : 0,6 × 0,30 = 0,18 R pour une pupille de 0,32 R). Le reflet PRIMAIRE garde sa convention (pupille ronde : position historique).
 */
const PLAIN = { kind: 'eye', id: 'e', shape: { width: 240, height: 130 } } as Record<string, unknown>;
const SHAPES = ['round', 'slit_vertical', 'slit_horizontal', 'star', 'diamond', 'cross'] as const;
const LIGHT = (az: number, el = 55) => lightVector({ azimuthDeg: az, elevationDeg: el, color: '#ffffff', intensity: 1 });
const eyeWith = (shape: string, size: number) => EyeSpec.parse({ ...PLAIN, pupil: { shape, size } });
/** Recouvrement du disque secondaire sur la pupille, en fraction de son diamètre (appui de la pupille dans la direction du reflet). */
const overlap = (e: EyeSpec, az: number): number => {
  const { rx, ry } = irisRadii(e), o = highlightOffsets(e, LIGHT(az)).secondary, R = e.highlights.secondary!.size * rx, d = Math.hypot(o.x, o.y);
  const u = d > 1e-9 ? { x: o.x / d, y: o.y / d } : { x: 1, y: 0 };
  let reach = 0; for (const c of pupilContoursAll(e, rx, ry)) for (const q of c) reach = Math.max(reach, q.x * u.x + q.y * u.y);
  return Math.max(0, reach + R - d) / (2 * R);
};

describe('reflet secondaire hors de la pupille (historique, passe 23)', () => {
  for (const shape of SHAPES) it(`${shape} : jamais sur la pupille (6 lumières × 4 tailles), côté opposé à la source, dans l'iris`, () => {
    for (const size of [0.2, 0.32, 0.45, 0.55]) for (const az of [0, 60, 120, 180, 240, 330]) {
      const e = eyeWith(shape, size), { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(az), e.transform.rotationDeg)), o = highlightOffsets(e, LIGHT(az)).secondary;
      const R = e.highlights.secondary!.size * rx;
      expect(overlap(e, az), `${shape} ${size} @${az}°`).toBeLessThanOrEqual(0.05);
      expect(o.x * H.x + o.y * H.y).toBeLessThanOrEqual(1e-9);                                      // opposé à la source
      expect(Math.hypot(o.x, o.y) + R).toBeLessThanOrEqual(1 / Math.hypot(o.x / Math.hypot(o.x, o.y) / rx, o.y / Math.hypot(o.x, o.y) / ry) + 1e-6);   // disque dans l'iris
    }
  });
  it('ne se rapproche jamais du centre que la position historique (−0,6 × vecteur médian)', () => {
    for (const shape of SHAPES) for (const az of [0, 90, 200, 330]) {
      const e = eyeWith(shape, 0.4), { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(az), e.transform.rotationDeg)), o = highlightOffsets(e, LIGHT(az)).secondary;
      expect(Math.hypot(o.x, o.y)).toBeGreaterThanOrEqual(Math.hypot(H.x * rx * 0.6, H.y * ry * 0.6) - 1e-9);
    }
  });
  it('un reflet déjà dégagé ne bouge pas (lumière rasante, petite pupille : position historique exacte)', () => {
    const e = eyeWith('round', 0.15), { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(330, 15), e.transform.rotationDeg)), o = highlightOffsets(e, LIGHT(330, 15)).secondary;
    expect(o.x).toBeCloseTo(-H.x * rx * 0.6, 12); expect(o.y).toBeCloseTo(-H.y * ry * 0.6, 12);
  });
  it('sans reflet secondaire (`secondary: null`) la position historique est conservée et aucun contrôle de secondaire n’est émis', () => {
    const e = EyeSpec.parse({ ...PLAIN, highlights: { secondary: null } }), { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(330), e.transform.rotationDeg));
    const o = highlightOffsets(e, LIGHT(330)).secondary; expect(o.x).toBeCloseTo(-H.x * rx * 0.6, 12); expect(o.y).toBeCloseTo(-H.y * ry * 0.6, 12);
    expect(verifyEye({ ...PLAIN, highlights: { secondary: null } }).checks.filter((c) => c.id.startsWith('secondary-'))).toEqual([]);
  });
  it('le reflet PRIMAIRE d’une pupille ronde garde sa convention (pupilKeepOut = null, 0,85 × vecteur médian)', () => {
    const e = EyeSpec.parse(PLAIN); expect(pupilKeepOut(e, 100, 100)).toBeNull();
    const { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(330), e.transform.rotationDeg)), o = highlightOffsets(e, LIGHT(330)).primary;
    expect(o.x).toBeCloseTo(H.x * rx * 0.85, 12); expect(o.y).toBeCloseTo(H.y * ry * 0.85, 12);
  });
  it('repli au limbe quand aucune place (pupille de 0,7 R) : jamais plus de recouvrement que la position demandée', () => {
    const e = eyeWith('round', 0.7), { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(330), e.transform.rotationDeg));
    const asked = { x: -H.x * rx * 0.6, y: -H.y * ry * 0.6 }, R = e.highlights.secondary!.size * rx, keep = pupilContoursAll(e, rx, ry);
    const q = clearHighlightOfPupil(asked, R, keep, rx, ry), ov = (p: { x: number; y: number }) => { const d = Math.hypot(p.x, p.y), u = { x: p.x / d, y: p.y / d }; let r = 0; for (const c of keep) for (const v of c) r = Math.max(r, v.x * u.x + v.y * u.y); return r + R - d; };
    expect(ov(q)).toBeLessThanOrEqual(ov(asked) + 1e-9); expect(ov(q)).toBeLessThan(R * 0.5);
  });
});

describe('reflet secondaire de la liste détaillée (passe 23)', () => {
  const list = (anchor: 'light' | 'iris') => [{ kind: 'reflection', role: 'secondary', anchor, along: 0.85, size: 0.11, x: 0.1, y: 0.4, opacity: 0.8 }];
  const e = EyeSpec.parse({ ...PLAIN, highlights: { list: list('light') } });
  const { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(330), e.transform.rotationDeg));
  const ctx = { c: { x: 0, y: -16.2 }, irisRx: rx, irisRy: ry, half: H, bbox: { x: -120, y: -82, w: 240, h: 132 } };
  it('avec keepOutSecondary le disque quitte la pupille ; sans, position historique (appelants non migrés inchangés)', () => {
    const [plain] = placeHighlights(e.highlights.list, ctx), [clear] = placeHighlights(e.highlights.list, { ...ctx, keepOutSecondary: pupilContoursAll(e, rx, ry) });
    const d = (p: { cx: number; cy: number }) => Math.hypot(p.cx - ctx.c.x, p.cy - ctx.c.y);
    expect(d(clear!)).toBeGreaterThan(d(plain!)); expect(plain!.cx - ctx.c.x).toBeCloseTo(-H.x * rx * 0.85 * 0.7, 9);   // k = −along × 0,7 : opposé à la source
    const reach = Math.max(...pupilContoursAll(e, rx, ry).flat().map((q) => q.x * ((clear!.cx - ctx.c.x) / d(clear!)) + q.y * ((clear!.cy - ctx.c.y) / d(clear!))));
    expect(d(clear!)).toBeGreaterThanOrEqual(reach + clear!.rx - 1e-6);
  });
  it('un secondaire ancré à l’IRIS (étoiles, familles photo) n’est pas déplacé : sa position est une donnée de la famille', () => {
    const f = EyeSpec.parse({ ...PLAIN, highlights: { list: list('iris') } });
    const [a] = placeHighlights(f.highlights.list, ctx), [b] = placeHighlights(f.highlights.list, { ...ctx, keepOutSecondary: pupilContoursAll(f, rx, ry) });
    expect(b).toEqual(a);
  });
  it('verifyEye : la liste passe les 4 contrôles du secondaire (sans erreur)', () => {
    const r = verifyEye({ ...PLAIN, highlights: { list: [{ kind: 'reflection', role: 'primary', anchor: 'light', along: 0.85, size: 0.24, opacity: 1 }, ...list('light')] } });
    const ids = r.checks.filter((c) => c.id.startsWith('secondary-')).map((c) => c.id).sort();
    expect(ids).toEqual(['secondary-clear-of-pupil', 'secondary-inside-iris', 'secondary-opposes-light', 'secondary-visible']);
    expect(r.checks.filter((c) => c.id.startsWith('secondary-') && !c.ok && c.severity !== 'warn')).toEqual([]);
  });
});

describe('vérification G / A / S du secondaire (passe 23)', () => {
  const e = resolveEye(EyeSpec.parse(PLAIN), 1), { rx, ry } = irisRadii(e), H = halfVectorXY(toLocal(LIGHT(330), e.transform.rotationDeg));
  const run = (off: { x: number; y: number }, r: number, px = 1) => Object.fromEntries(checkSecondaryHighlight(e, off, r, H, rx, ry, px).map((c) => [c.id, c.ok]));
  const good = highlightOffsets(e, LIGHT(330)).secondary, R = e.highlights.secondary!.size * rx;
  it('œil par défaut : tout passe', () => expect(Object.values(run(good, R))).toEqual([true, true, true, true]));
  it('geometry : un disque posé au centre de la pupille est signalé', () => expect(run({ x: 0, y: 0 }, R)['secondary-clear-of-pupil']).toBe(false));
  it('anatomy : un secondaire passé du côté de la lumière est une ERREUR (pas un avertissement)', () => {
    const c = checkSecondaryHighlight(e, { x: -good.x, y: -good.y }, R, H, rx, ry, 1).find((k) => k.id === 'secondary-opposes-light')!;
    expect(c.ok).toBe(false); expect(c.severity).not.toBe('warn');
  });
  it('anatomy : un disque qui sort de l’iris est signalé', () => expect(run({ x: good.x * 3, y: good.y * 3 }, R)['secondary-inside-iris']).toBe(false));
  it('style : invisible à 0,05 px/unité (rayon < 0,8 px), visible à 1 px/unité', () => { expect(run(good, R, 0.05)['secondary-visible']).toBe(false); expect(run(good, R, 1)['secondary-visible']).toBe(true); });
});

describe('preuve en pixels : le secondaire se voit à côté de la pupille, jamais dedans (passe 23)', () => {
  const W = 420, H = 300, S = 1.6;
  const px = (secondary: unknown, shape: string, size: number): { pixels: Uint8Array } => {
    const r = compileScene({ width: W, height: H, background: '#ffffff', objects: [{ ...PLAIN, transform: { x: 210, y: 150, scale: S }, pupil: { shape, size }, highlights: { secondary }, eyebrow: null }] } as never) as { ok: boolean; svg: string };
    const img = new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render(); return { pixels: img.pixels as unknown as Uint8Array };
  };
  for (const [shape, size] of [['round', 0.36], ['round', 0.5], ['star', 0.5], ['slit_vertical', 0.5]] as const) it(`${shape} ${size} : les pixels ajoutés par le secondaire sont hors de la pupille`, () => {
    const a = px({ size: 0.11, opacity: 0.75 }, shape, size).pixels, b = px(null, shape, size).pixels;
    const e = resolveEye(EyeSpec.parse({ ...PLAIN, pupil: { shape, size } }), 1), { rx, ry } = irisRadii(e), g = highlightOffsets(e, LIGHT(330));
    const keep = pupilContoursAll(e, rx, ry); const c = { x: 210, y: 150 - 16.22 * S };   // centre de l'iris en pixels (origine de l'œil + échelle)
    let changed = 0, inPupil = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) < 24) continue;
      changed++;
      const lx = (x - c.x) / S, ly = (y - c.y) / S, d = Math.hypot(lx, ly), u = { x: lx / d, y: ly / d };
      let reach = 0; for (const k of keep) for (const q of k) reach = Math.max(reach, q.x * u.x + q.y * u.y);
      if (d < reach) inPupil++;
    }
    expect(changed, 'le secondaire se voit').toBeGreaterThan(30);
    expect(inPupil / changed, 'dont dans la pupille').toBeLessThanOrEqual(0.05);
    expect(Math.hypot(g.secondary.x, g.secondary.y)).toBeGreaterThan(0);
  });
});

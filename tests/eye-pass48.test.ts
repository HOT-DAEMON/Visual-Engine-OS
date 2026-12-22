import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { openingGeometry, openingPolygon, sampleCubic } from '../src/geometry/eye';
import { followIris } from '../src/geometry/eye/pupil-follow';
import { resolveEye } from '../src/render/eye/eye';
import { INNER_CLEAR_SPAN, TARSAL_PEAK_AT, upperEdgeWidth } from '../src/render/eye/lid-edge-render';
import { richFeaturePatch } from '../src/generation/eye-feature-variation-rich';
import { eyeLatents } from '../src/generation/eye-feature-variation';
import { irisFamilySwap } from '../src/generation/eye-iris-swap49';
import { flowerOutlines, petalBulge } from '../src/render/eye/iris-flower';
import { halftoneCovers, halftoneDots } from '../src/render/eye/iris-halftone';
import { irisFrame } from '../src/render/eye/iris-strands';
import { hostEyeLook } from '../src/render/head-3d-eye-look';
import { caruncleCovered } from '../src/verify/eye-lids48';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

const W = 1000, H = 700;
const raster = (input: Record<string, unknown>, k = 2.2): { px: Uint8ClampedArray; w: number; h: number } => {
  const r: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: k }, ...input, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  const img = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render();
  return { px: img.pixels as unknown as Uint8ClampedArray, w: img.width, h: img.height };
};
const lum = (p: Uint8ClampedArray, i: number): number => 0.2126 * p[i * 4]! + 0.7152 * p[i * 4 + 1]! + 0.0722 * p[i * 4 + 2]!;
const base = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ kind: 'eye', id: 'e', seed: 7, shape: { style: 'almond' }, lashes: { upper: { count: 0 }, lower: { count: 0 } }, lids: { wing: 0, liner: null }, ...over });
const edge = (e: Record<string, unknown>): Record<string, unknown> => ({ upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55, upperTaper: 0, ...e });
const changed = (a: ReturnType<typeof raster>, b: ReturnType<typeof raster>): number => { let n = 0; for (let i = 0; i < a.w * a.h; i++) if (Math.abs(lum(a.px, i) - lum(b.px, i)) > 6) n++; return n; };

describe('passe 48 : bord supérieur pointu au canthus interne, tarse renflé', () => {
  it('profil : historique sans les paramètres ; pointe à 10 % au canthus interne, pleine épaisseur dès INNER_CLEAR_SPAN ; pic de +50 % vers le tiers externe', () => {
    expect(upperEdgeWidth(1, 0, 0.3)).toBe(1);
    expect(upperEdgeWidth(1, 0, 0, 1, 0)).toBeCloseTo(0.1, 6);
    expect(upperEdgeWidth(1, 0, INNER_CLEAR_SPAN, 1, 0)).toBeCloseTo(1, 6);
    expect(upperEdgeWidth(1, 0, TARSAL_PEAK_AT, 0, 1)).toBeCloseTo(1.5, 3);
    expect(upperEdgeWidth(1, 0, 0.64, 0, 0)).toBe(1);
  });
  it('pixels : moins d’encre au canthus interne avec innerClear, identique au milieu', () => {
    // lignes du HAUT de l'ouverture seulement (le trait de paupière) : la pupille, sombre aussi, ne dilue pas la mesure
    const ink = (e: Record<string, unknown>, from: number, to: number, top = false): number => {
      const spec = base({ lids: { wing: 0, liner: null, edge: edge(e) } }); const r = raster(spec); const eye = resolveEye(EyeSpec.parse(spec)); const g = openingGeometry(eye.shape, eye.canthi);
      let n = 0; const x0 = Math.round(W / 2 + (g.bbox.x + g.bbox.w * from) * 2.2), x1 = Math.round(W / 2 + (g.bbox.x + g.bbox.w * to) * 2.2), yEnd = top ? Math.round(H / 2 + (g.bbox.y + g.bbox.h * 0.3) * 2.2) : r.h;
      for (let y = 0; y < yEnd; y++) for (let x = x0; x < x1; x++) if (lum(r.px, y * r.w + x) < 60) n++;
      return n;
    };
    expect(ink({ innerClear: 1 }, 0.0, 0.1)).toBeLessThan(ink({}, 0.0, 0.1) * 0.7);
    const mid0 = ink({}, 0.45, 0.6, true); expect(Math.abs(ink({ innerClear: 1 }, 0.45, 0.6, true) - mid0) / mid0).toBeLessThan(0.03);
    expect(ink({ tarsalPeak: 1 }, 0.55, 0.7, true)).toBeGreaterThan(ink({}, 0.55, 0.7, true) * 1.08);
  });
  it('la caroncule est moins recouverte avec innerClear (même fonction que la vérification)', () => {
    const e = EyeSpec.parse(base({ canthi: { inner: { roundness: 0.4, caruncle: 0.8 } }, lids: { wing: 0, liner: null, thickness: 0.08, edge: edge({ innerClear: 1 }) } })); const r = resolveEye(e); const g = openingGeometry(r.shape, r.canthi); const poly = openingPolygon(g, 24);
    const th = e.lids.thickness * e.shape.height; const upper = sampleCubic(g.pi, g.u1, g.u2, g.po);
    const was = caruncleCovered(e, g, poly, upper, th, 0, 0), now = caruncleCovered(e, g, poly, upper, th, 1, 0);
    expect(was).not.toBeNull(); expect(now!).toBeLessThan(was! - 0.02);
  });
  it('vérification : aucune erreur de la passe 48 sur un œil avec les deux paramètres', () => {
    const rep = verifyEye(EyeSpec.parse(base({ canthi: { inner: { roundness: 0.4, caruncle: 0.7 } }, lids: { wing: 0, liner: null, thickness: 0.07, edge: edge({ innerClear: 0.9, tarsalPeak: 0.7 }) }, transform: { scale: 4 } })));
    const bad = rep.checks.filter((c) => !c.ok && c.severity === 'error' && /^(upper-profile|inner-clear|flower|halftone)/.test(c.id)); expect(bad).toEqual([]);
  });
});

describe('passe 48 : iris-fleur et trame de points', () => {
  const fl = { count: 5, reach: 0.8, innerRho: 0.14, width: 0.95, notch: 0.3, vein: 0.5, rim: 0.4, gap: 0.6, tint: '#ffe3ec', twist: 0, irregularity: 0.25, stamens: 8, core: null, coreSize: 0.07, opacity: 0.92 };
  const withDetail = (d: Record<string, unknown>, pupil: Record<string, unknown> = { size: 0.14, response: { model: 'fixed', light: 0.5, follow: 0 } }): Record<string, unknown> => base({ pupil, iris: { fibers: 0, detail: { density: 0.4, contrast: 0.4, ...d } } });
  it('profil de pétale : base à 34 %, pic vers 55 %, bout arrondi ; contours finis, dans l’iris et hors de la pupille', () => {
    expect(petalBulge(0)).toBeCloseTo(0.34, 3); expect(petalBulge(1)).toBeLessThan(0.02); expect(petalBulge(0.55)).toBeGreaterThan(0.95);
    const o = EyeSpec.parse(withDetail({ flower: fl })).iris.detail!.flower!; const ps = flowerOutlines(irisFrame({ x: 0, y: 0 }, 1, 1, null), o, 0.2, 7);
    expect(ps.length).toBe(5);
    for (const p of ps) for (const q of p.pts) { const r = Math.hypot(q.x, q.y); expect(r).toBeLessThanOrEqual(1); expect(r).toBeGreaterThanOrEqual(0.2 - 1e-9); }
  });
  it('pixels : la fleur et la trame changent l’iris, chacune pour des centaines de pixels', () => {
    const none = raster(withDetail({}), 4);
    expect(changed(none, raster(withDetail({ flower: fl }), 4))).toBeGreaterThan(300);
    expect(changed(none, raster(withDetail({ halftone: { pitch: 0.09, angle: 45, size: 0.35, falloff: 0.5, axisDeg: -90, shape: 'dot', color: '#ffffff', opacity: 0.8 } }), 4))).toBeGreaterThan(300);
  });
  it('trame : points dans l’iris, plus gros côté axe, couverture par pixel = réseau de halftoneDots', () => {
    const o = EyeSpec.parse(withDetail({ halftone: {} })).iris.detail!.halftone!; const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); const dots = halftoneDots(f, o);
    expect(dots.length).toBeGreaterThan(24); for (const p of dots) expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(1.03);
    const up = dots.filter((p) => p.y < -0.5).reduce((m, p) => Math.max(m, p.r), 0), down = dots.filter((p) => p.y > 0.5).reduce((m, p) => Math.max(m, p.r), 0); expect(up).toBeGreaterThan(down);
    let agree = 0, n = 0; for (let i = 0; i < 600; i++) { const a = (i * 2.399963) % (2 * Math.PI), r = Math.sqrt((i + 0.5) / 600) * 0.98; const u = r * Math.cos(a), v = r * Math.sin(a); const byDots = dots.some((p) => (u - p.x) ** 2 + (v - p.y) ** 2 <= p.r * p.r); n++; if (byDots === halftoneCovers(o, u, v)) agree++; }
    expect(agree / n).toBeGreaterThan(0.97);
  });
  it('suivi de la pupille : les pétales naissent au bord de la pupille dilatée', () => {
    const iris = EyeSpec.parse(withDetail({ flower: fl }, { size: 0.2, response: { model: 'circular', light: 0.1 } })).iris; const moved = followIris({ ...iris, pupilFollow: 1 }, 0.2, 0.35);
    expect(moved.detail!.flower!.innerRho).toBeGreaterThan(iris.detail!.flower!.innerRho); expect(followIris(iris, 0.2, 0.35)).toBe(iris);
  });
  it('vérification : fleur et trame bien formées ne sortent aucune erreur', () => {
    const rep = verifyEye(EyeSpec.parse({ ...withDetail({ flower: { ...fl, tint: '#fff3f7' }, halftone: { color: '#ffffff' } }), transform: { scale: 4 } }));
    expect(rep.checks.filter((c) => !c.ok && c.severity === 'error' && /^(flower|halftone|iris48)/.test(c.id))).toEqual([]);
    expect(rep.checks.some((c) => c.id === 'flower-clear-of-pupil' && c.ok)).toBe(true);
  });
});

describe('passe 48 : variation (mode rich) et têtes en rotation', () => {
  const eyes = (n: number): any[] => { const out: any[] = []; for (let s = 1; s <= n; s++) for (const o of generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1 }, eyePreset: 'full' } as never).objects) if ((o as any).kind === 'eye') out.push(o); return out; };
  it('passe 50 : plus aucune greffe — le mode rich ne pose la fleur / la trame que par les familles (forget-me-not, sakura, camellia), jamais en complément d\'un autre iris', () => {
    const e: any = { kind: 'eye', iris: {}, pupil: {}, highlights: {}, lids: {} }; let n = 0;
    for (let sd = 1; sd <= 200; sd++) { const p: any = richFeaturePatch(sd, 'shaded', e, 260, eyeLatents(sd), {}); const d = p.iris?.detail ?? {}; const swp = irisFamilySwap(sd, 'shaded', e)?.family; const fam = swp; if (d.halftone && swp !== 'pop-halftone') throw new Error(`trame greffée (graine ${sd})`); if (d.flower) { n++; expect(['forget-me-not', 'sakura', 'camellia']).toContain(fam); } else expect(['forget-me-not', 'sakura', 'camellia']).not.toContain(fam); }
    expect(n).toBeGreaterThan(5);
  });
  it('visages tirés en mode full : les yeux à atome ne sortent aucune erreur de la passe 48', () => {
    const list = eyes(14); const withAtom = list.filter((e) => e.iris?.detail?.flower || e.iris?.detail?.halftone);
    for (const e of withAtom.slice(0, 10)) { const rep = verifyEye(EyeSpec.parse({ ...e, id: 'e', transform: { x: 0, y: 0, scale: 3 } })); expect(rep.checks.filter((c) => !c.ok && c.severity === 'error' && /^(flower|halftone|iris48|upper-profile|inner-clear)/.test(c.id)).map((c) => c.id)).toEqual([]); }
    expect(JSON.stringify(eyes(2))).toBe(JSON.stringify(eyes(2)));
  }, 240_000);
  it('jamais sur un œil flat, ni avec une constellation', () => {
    for (let sd = 1; sd < 80; sd++) { expect((richFeaturePatch(sd, 'flat', { kind: 'eye', iris: {}, pupil: {}, highlights: {}, lids: {} } as any, 260, eyeLatents(sd), {}) as any).iris?.detail?.flower).toBeUndefined(); expect((richFeaturePatch(sd, 'shaded', { kind: 'eye', iris: { detail: { constellation: {} } }, pupil: {}, highlights: {}, lids: {} } as any, 260, eyeLatents(sd), {}) as any).iris?.detail?.flower).toBeUndefined(); }
  });
  it('hostEyeLook : absent sans atome, présent avec fleur / profondeur de pupille / bord ; la tête en rotation change', () => {
    const e0 = EyeSpec.parse(base({})); expect(hostEyeLook(e0)).toBeUndefined();
    expect(hostEyeLook(EyeSpec.parse(withFlowerEye()))?.flower?.petals.length).toBe(5);
    expect(hostEyeLook(EyeSpec.parse(base({ pupil: { depth: { core: '#101830' } } })))?.depth?.core).toBe('#101830');
    expect(hostEyeLook(EyeSpec.parse(base({ lids: { edge: edge({ innerClear: 0.8 }) } })))?.edge?.innerClear).toBe(0.8);
    const scene = (flowerOn: boolean) => { const objs = generateRandomFace(11, { id: 'f0', transform: { x: 150, y: 220, scale: 0.8 } } as never).objects.map((o: any) => o.kind === 'eye' && flowerOn ? { ...o, pupil: { ...o.pupil, size: 0.14 }, iris: { ...o.iris, detail: { density: 0.4, contrast: 0.4, flower: { count: 5, tint: '#ffe3ec' } } } } : o); return { width: 700, height: 460, background: '#ece6dc', objects: [...objs, { kind: 'head_3d', id: 't0', host: 'f0', resolution: 1, transform: { x: 380, y: 30, scale: 0.8 }, yaw: 0 }] }; };
    const a: any = compileScene(scene(false) as never), b: any = compileScene(scene(true) as never); expect(a.ok && b.ok).toBe(true);
    const img = (s: string): string[] => s.match(/base64,[A-Za-z0-9+/=]+/g) ?? [];
    expect(img(a.svg).join('')).not.toBe(img(b.svg).join(''));
  });
});
const withFlowerEye = (): Record<string, unknown> => base({ pupil: { size: 0.14, response: { model: 'fixed', light: 0.5, follow: 0 } }, iris: { detail: { density: 0.4, contrast: 0.4, flower: { count: 5 } } } });

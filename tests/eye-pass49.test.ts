import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { pupilContours } from '../src/geometry/eye';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';
import { irisFamilySwap, IRIS49_SHARE } from '../src/generation/eye-iris-swap49';
import { PHOTO3_IRIS_FAMILIES, PHOTO3_IRIS_MEASURES, photoIrisFamily3 } from '../src/generation/eye-iris-families-photo3';
import { richFeaturePatch } from '../src/generation/eye-feature-variation-rich';
import { eyeLatents } from '../src/generation/eye-feature-variation';
import { generateExtraEye } from '../src/generation/eye-gallery-ext';
import { emblemBase, emblemCrescent, emblemMoon, emblemRays, emblemReach, emblemStars } from '../src/render/eye/iris-emblem';
import { irisFrame } from '../src/render/eye/iris-strands';
import { irisPupilRho } from '../src/geometry/eye/pupil-follow';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { checkIris49 } from '../src/verify/eye-iris49';
import { checkPupil49 } from '../src/verify/eye-pupil49';

type Obj = Record<string, any>;
const W = 1000, H = 700;
const raster = (input: Obj, k = 2.4): { px: Uint8ClampedArray; n: number } => {
  const r: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: k }, ...input, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  const img = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render(); return { px: img.pixels as unknown as Uint8ClampedArray, n: img.width * img.height };
};
const lum = (p: Uint8ClampedArray, i: number): number => 0.2126 * p[i * 4]! + 0.7152 * p[i * 4 + 1]! + 0.0722 * p[i * 4 + 2]!;
const changed = (a: ReturnType<typeof raster>, b: ReturnType<typeof raster>): number => { let c = 0; for (let i = 0; i < a.n; i++) if (Math.abs(lum(a.px, i) - lum(b.px, i)) > 6) c++; return c; };
const eyeBase = (over: Obj = {}): Obj => ({ kind: 'eye', id: 'e', seed: 7, shape: { style: 'almond' }, finish: 'shaded', lashes: { upper: { count: 0 }, lower: { count: 0 } }, lids: { wing: 0, liner: null }, ...over });

describe('passe 49 : pupilles multiples organiques', () => {
  const P = (m: Obj, p: Obj = {}): any => EyeSpec.parse(eyeBase({ pupil: { size: 0.3, ...p, multiple: { count: 3, layout: 'orbit', spread: 0.42, scale: 0.75, ...m } } })).pupil;
  const area = (c: readonly { x: number; y: number }[]): number => { let a = 0; for (let i = 0; i < c.length; i++) { const p = c[i]!, q = c[(i + 1) % c.length]!; a += p.x * q.y - q.x * p.y; } return Math.abs(a) / 2; };
  it('valeurs neutres : mêmes contours que sans les paramètres (octet pour octet)', () => {
    const a = pupilContours(P({}), 0.3, 50, 50, 7).contours; const b = pupilContours(P({ taper: 0, aim: 0, scatter: 0, satellite: 'same' }), 0.3, 50, 50, 7).contours;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('orbit : la maîtresse est au centre, les satellites autour ; taper les rapetisse', () => {
    const cs = pupilContours(P({ taper: 0.6 }), 0.3, 50, 50, 7).contours; const ce = cs.map((c) => ({ x: c.reduce((s, p) => s + p.x, 0) / c.length, y: c.reduce((s, p) => s + p.y, 0) / c.length }));
    expect(Math.hypot(ce[0]!.x, ce[0]!.y)).toBeLessThan(1); expect(Math.hypot(ce[1]!.x, ce[1]!.y)).toBeGreaterThan(8);
    expect(area(cs[1]!)).toBeLessThan(area(cs[0]!) * 0.9); expect(area(cs[1]!) / area(cs[2]!)).toBeCloseTo(1, 1);
  });
  it('scatter : déterministe pour une graine, différent d’une graine à l’autre ; aim fait tourner une silhouette non ronde', () => {
    const s1 = JSON.stringify(pupilContours(P({ scatter: 0.6 }), 0.3, 50, 50, 7).contours); expect(s1).toBe(JSON.stringify(pupilContours(P({ scatter: 0.6 }), 0.3, 50, 50, 7).contours));
    expect(s1).not.toBe(JSON.stringify(pupilContours(P({ scatter: 0.6 }), 0.3, 50, 50, 8).contours));
    const a = JSON.stringify(pupilContours(P({ aim: 0 }, { shape: 'teardrop' }), 0.3, 50, 50, 7).contours); const b = JSON.stringify(pupilContours(P({ aim: 0.9 }, { shape: 'teardrop' }), 0.3, 50, 50, 7).contours); expect(a).not.toBe(b);
  });
  it('satellite : les satellites changent de silhouette, la maîtresse garde la sienne', () => {
    const a = pupilContours(P({ satellite: 'same' }), 0.3, 50, 50, 7).contours; const b = pupilContours(P({ satellite: 'heart' }), 0.3, 50, 50, 7).contours;
    expect(JSON.stringify(a[0])).toBe(JSON.stringify(b[0])); expect(JSON.stringify(a[1])).not.toBe(JSON.stringify(b[1]));
  });
  it('pixels : chaque levier change l’œil rendu', () => {
    const e = (m: Obj): Obj => eyeBase({ pupil: { size: 0.3, multiple: { count: 3, layout: 'orbit', spread: 0.42, scale: 0.75, ...m } } }); const r0 = raster(e({}));
    for (const m of [{ taper: 0.6 }, { scatter: 0.6 }, { satellite: 'crescent' }]) expect(changed(r0, raster(e(m)))).toBeGreaterThan(60);
  }, 60_000);
  it('vérification : disques clones signalés, pupilles qui se touchent en erreur', () => {
    const clones: any = EyeSpec.parse(eyeBase({ pupil: { size: 0.3, multiple: { count: 3, layout: 'ring', spread: 0.4, scale: 0.55 } } })); expect(checkPupil49(clones, 50, 50).find((c) => c.id === 'multi-not-clones')!.ok).toBe(false);
    const touch: any = EyeSpec.parse(eyeBase({ pupil: { size: 0.3, multiple: { count: 3, layout: 'ring', spread: 0.15, scale: 0.95, taper: 0 } } })); expect(checkPupil49(touch, 50, 50).find((c) => c.id === 'multi-separated')!.ok).toBe(false);
    const good: any = EyeSpec.parse(eyeBase({ pupil: { size: 0.3, depth: { core: '#06231a', rim: '#9be8c0' }, multiple: { count: 3, layout: 'orbit', spread: 0.45, scale: 0.7, taper: 0.5, scatter: 0.3, satellite: 'teardrop' } } }));
    expect(checkPupil49(good, 50, 50).filter((c) => !c.ok && c.severity === 'error').map((c) => c.id)).toEqual([]); expect(checkPupil49(EyeSpec.parse(eyeBase()), 50, 50)).toEqual([]);
  });
});

describe('passe 49 : iris de la photo 3 (réfs 41, 44, 45a, 45b) — un iris par référence', () => {
  const J: any = JSON.parse(readFileSync('references/eyes/measures-iris-photo3.json', 'utf8')); const byId = (id: string): any => J.eyes.find((e: any) => e.id === id);
  it('mesures : chaque couleur et chaque aspect des constantes vient du JSON mesuré', () => {
    for (const f of PHOTO3_IRIS_FAMILIES) {
      const M = PHOTO3_IRIS_MEASURES[f]; const e = byId(M.ref); const set = new Set<string>([...e.radial.filter(Boolean).flatMap((r: any) => [r.color, r.dark, r.bright]), ...e.tone.vividBands.filter(Boolean)]);
      for (const c of [...M.dark, ...M.bright, ...M.vivid]) expect(set.has(c), `${f} ${c}`).toBe(true);
      expect(M.irisAspect).toBeCloseTo(e.limbe.aspectHW, 2);
    }
  });
  it('chaque famille donne un iris à part : détail propre, aucun atome d’une autre famille', () => {
    const k = (f: (typeof PHOTO3_IRIS_FAMILIES)[number]): string[] => Object.keys(photoIrisFamily3(f, mulberry32(3)).detail as Obj).filter((x) => ['emblem', 'halftone', 'constellation', 'flower', 'embers'].includes(x));
    expect(k('sun-gold')).toEqual(['emblem']); expect(k('moon-night')).toEqual(['emblem']); expect(k('pop-halftone')).toEqual(['halftone']); expect(k('sunburst-gold')).toEqual([]);
    expect((photoIrisFamily3('sun-gold', mulberry32(3)).detail as Obj).emblem.moon).toBe(0); expect((photoIrisFamily3('moon-night', mulberry32(3)).detail as Obj).emblem.disc).toBe(0);
  });
  it('variation DANS la famille : rayons, étoiles, trame, croissant prennent ≥ 3 valeurs sur 40 graines', () => {
    const vals = (f: (typeof PHOTO3_IRIS_FAMILIES)[number], g: (d: Obj) => unknown): number => new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(g(photoIrisFamily3(f, mulberry32(i * 97 + 1)).detail as Obj)))).size;
    expect(vals('sun-gold', (d) => d.emblem.rays)).toBeGreaterThanOrEqual(3); expect(vals('moon-night', (d) => d.emblem.stars)).toBeGreaterThanOrEqual(3); expect(vals('moon-night', (d) => d.emblem.moonDeg)).toBeGreaterThanOrEqual(10);
    expect(vals('pop-halftone', (d) => d.halftone.pitch)).toBeGreaterThanOrEqual(3); expect(vals('pop-halftone', (d) => d.halftone.shape)).toBeGreaterThanOrEqual(2); expect(vals('sunburst-gold', (d) => d.ornaments[0].count)).toBeGreaterThanOrEqual(3);   // passe 53 : la couronne de tirets remplace les pointes `accent`
  });
  it('toutes les familles passent le schéma et verifyEye sans erreur, 6 variantes chacune', () => {
    const base: Obj = JSON.parse(JSON.stringify(generateExtraEye(6)));
    for (const f of PHOTO3_IRIS_FAMILIES) for (let i = 1; i <= 6; i++) {
      const e = EyeSpec.parse({ ...applyIrisPreset(base as never, photoIrisFamily3(f, mulberry32(i * 7919 + 3)), String(base.shape?.style ?? ''), false), id: 'x', transform: { x: 0, y: 0, scale: 3 } });
      expect(verifyEye(e).checks.filter((c) => !c.ok && c.severity === 'error' && /^(emblem|multi|halftone)/.test(c.id)).map((c) => c.id), `${f} ${i}`).toEqual([]);
    }
  }, 120_000);
  it('échange : ≈ 16 % des yeux, toutes les familles, jamais en flat / cel, jamais sur une constellation ou des braises', () => {
    const eye: Obj = JSON.parse(JSON.stringify(generateExtraEye(6))); let n = 0; const fam = new Set<string>();
    for (let s = 1; s <= 400; s++) { const r = irisFamilySwap(s, 'shaded', eye); if (r && (PHOTO3_IRIS_FAMILIES as readonly string[]).includes(r.family)) { n++; fam.add(r.family); }   /* passe 50 : les familles de la photo 4 viennent d'un second flux, en plus de ces 16 % (voir tests/eye-pass50.test.ts) */ expect(irisFamilySwap(s, 'flat', eye)).toBeNull(); expect(irisFamilySwap(s, 'cel', eye)).toBeNull(); }
    expect(n / 400).toBeGreaterThan(IRIS49_SHARE - 0.05); expect(n / 400).toBeLessThan(IRIS49_SHARE + 0.05); expect(fam.size).toBe(4);
    const ice = { ...eye, iris: { ...eye.iris, detail: { ...(eye.iris.detail ?? {}), constellation: { count: 8 } } } }; for (let s = 1; s <= 200; s++) expect(irisFamilySwap(s, 'shaded', ice)).toBeNull();
  });
  it('rich : l’œil échangé porte l’iris de la famille en entier (aucun atome étranger) et reste valide', () => {
    const e0: Obj = JSON.parse(JSON.stringify(generateExtraEye(6))); let seen = 0;
    for (let s = 1; s <= 120 && seen < 6; s++) {
      if (!irisFamilySwap(s, 'shaded', e0)) continue; seen++;
      const patch: Obj = richFeaturePatch(s, 'shaded', e0 as never, 260, eyeLatents(s), {}); const d = patch.iris.detail as Obj;
      expect(d.flower).toBeUndefined(); expect(d.constellation).toBeUndefined(); expect(Number(!!d.emblem) + Number(!!d.halftone)).toBeLessThanOrEqual(1);
      expect(() => EyeSpec.parse({ ...e0, ...patch, id: 'x' })).not.toThrow();
    }
    expect(seen).toBeGreaterThanOrEqual(4);
  });
  it('rich : l’iris de la réf. 10 varie dans sa famille (étoiles de la constellation, braises) sans rien greffer', () => {
    const ice: Obj = JSON.parse(JSON.stringify(generateExtraEye(6))); ice.iris = { ...ice.iris, detail: { ...(ice.iris.detail ?? {}), constellation: { count: 8, ringRho: 0.74, jitter: 8, size: 0.134, radial: 1.3, points: 4, specks: 24, spokes: 0.6, petals: 0.8 }, embers: { count: 40, ringRho: 0.4, spread: 0.3, size: 0.02, streak: 0.5 } } };
    const cnt = new Set<number>(), sz = new Set<number>(), emb = new Set<number>();
    for (let s = 1; s <= 80; s++) { const p: Obj = richFeaturePatch(s, 'shaded', ice as never, 260, eyeLatents(s), {}); const d = p.iris.detail; cnt.add(d.constellation.count); sz.add(d.constellation.size); emb.add(d.embers.count); expect(d.flower).toBeUndefined(); expect(() => EyeSpec.parse({ ...ice, ...p, id: 'x' })).not.toThrow(); }
    expect(cnt.size).toBeGreaterThanOrEqual(4); expect(sz.size).toBeGreaterThanOrEqual(5); expect(emb.size).toBeGreaterThanOrEqual(6); expect(Math.min(...cnt)).toBeGreaterThanOrEqual(5); expect(Math.max(...cnt)).toBeLessThanOrEqual(12);
  });
});

describe('passe 49 : atome emblème — géométrie, anatomie, pixels, vérification', () => {
  const E = (emblem: Obj, pupil: Obj = { size: 0.16 }): Obj => eyeBase({ pupil, iris: { detail: { density: 0.2, contrast: 0.3, emblem } } });
  const frame = irisFrame({ x: 0, y: 0 }, 1, 1, null);
  it('rayons : n rayons, naissent au bord de la pupille, restent dans l’iris et dans leur secteur', () => {
    const o: any = EyeSpec.parse(E({ rays: 14, rayInner: 0.1 })).iris.detail!.emblem; const rho = irisPupilRho('round', 0.16); const b = emblemBase(o, rho); const R = emblemReach(o, rho);
    expect(b).toBeGreaterThanOrEqual(rho + 0.04); const rs = emblemRays(frame, o, b, R); expect(rs).toHaveLength(14);
    for (const r of rs) for (const p of r.pts) { const m = Math.hypot(p.x, p.y); expect(m).toBeLessThanOrEqual(1); expect(m).toBeGreaterThanOrEqual(b - 1e-6); }
  });
  it('croissant : concentrique à la pupille (le cercle qui le creuse la contient), dans l’iris ; étoiles déterministes', () => {
    const o: any = EyeSpec.parse(E({ rays: 0, disc: 0, moon: 0.2, moonBite: 0.8, stars: 5 })).iris.detail!.emblem; const rho = irisPupilRho('round', 0.16);
    const m = emblemCrescent(frame, o, rho); expect(m.length).toBeGreaterThan(20); expect(Math.min(...m.map((p) => Math.hypot(p.x, p.y)))).toBeGreaterThanOrEqual(rho); expect(Math.max(...m.map((p) => Math.hypot(p.x, p.y)))).toBeLessThanOrEqual(1);
    expect(emblemMoon(o, rho)).toBeGreaterThanOrEqual((rho + 0.03) / 0.8 - 1e-9);
    expect(JSON.stringify(emblemStars(frame, o, 7))).toBe(JSON.stringify(emblemStars(frame, o, 7))); expect(JSON.stringify(emblemStars(frame, o, 7))).not.toBe(JSON.stringify(emblemStars(frame, o, 8)));
  });
  it('pixels : rayons, disque, croissant et étoiles changent chacun l’œil rendu', () => {
    const r0 = raster(E({ rays: 0, disc: 0, moon: 0, stars: 0 }));
    for (const em of [{ rays: 12, disc: 0, moon: 0, stars: 0 }, { rays: 0, disc: 0.3, moon: 0, stars: 0 }, { rays: 0, disc: 0, moon: 0.34, stars: 0 }, { rays: 0, disc: 0, moon: 0, stars: 5 }]) expect(changed(r0, raster(E(em)))).toBeGreaterThan(60);
  }, 60_000);
  it('wave : des rayons ondulés (rangs impairs) changent le contour, les longs restent droits', () => {
    const o = (w: number): any => EyeSpec.parse(E({ rays: 8, wave: w })).iris.detail!.emblem; const rho = irisPupilRho('round', 0.16);
    const a = emblemRays(frame, o(0), emblemBase(o(0), rho), emblemReach(o(0), rho)); const b = emblemRays(frame, o(0.9), emblemBase(o(0.9), rho), emblemReach(o(0.9), rho));
    expect(JSON.stringify(a[0])).toBe(JSON.stringify(b[0])); expect(JSON.stringify(a[1])).not.toBe(JSON.stringify(b[1]));
  });
  it('vérification : emblème vide et rayons sub-pixel signalés, emblème sain sans erreur', () => {
    const full: any = EyeSpec.parse(E({ rays: 12, disc: 0.28, moon: 0.34, stars: 3, rayTint: '#ffe9b0', moonTint: '#fff2c8' })); expect(checkIris49(full, 50, 3).filter((c) => !c.ok && c.severity === 'error').map((c) => c.id)).toEqual([]);
    const empty: any = EyeSpec.parse(E({ rays: 0, disc: 0, moon: 0, stars: 0 })); expect(checkIris49(empty, 50, 3).find((c) => c.id === 'emblem-has-content')!.ok).toBe(false);
    expect(checkIris49(full, 50, 0.02).find((c) => c.id === 'emblem-ray-px')!.ok).toBe(false); expect(checkIris49(EyeSpec.parse(eyeBase()), 50, 3)).toEqual([]);
  });
  it('élagage : trame ou rayons sub-pixel retirés à petite taille, l’iris de la famille reste', () => {
    const base: Obj = JSON.parse(JSON.stringify(generateExtraEye(6))); const e = applyIrisPreset(base as never, photoIrisFamily3('pop-halftone', mulberry32(3)), '', false) as Obj;
    const small = { ...e, transform: { ...(e.transform ?? { x: 0, y: 0 }), scale: 0.12 } }; const { eye } = pruneLidDetail(small as never, { transform: small.transform }) as any;
    expect(eye.iris.detail.halftone).toBeUndefined(); expect(eye.iris.layers.length).toBeGreaterThan(0);
  });
});

describe('passe 49 : têtes en mode full', () => {
  it('visages tirés en full : aucune erreur emblem / multi / halftone, plusieurs familles présentes', () => {
    const fam = { emblem: 0, halftone: 0, multi: 0 };
    for (let s = 1; s <= 40; s++) for (const o of generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1 }, eyePreset: 'full' } as never).objects) {
      if ((o as any).kind !== 'eye') continue; const d = (o as any).iris?.detail ?? {}; if (d.emblem) fam.emblem++; if (d.halftone) fam.halftone++; if ((o as any).pupil?.multiple?.count > 1) fam.multi++;
      const rep = verifyEye(EyeSpec.parse({ ...o, id: 'e', transform: { x: 0, y: 0, scale: 3 } })); expect(rep.checks.filter((c) => !c.ok && c.severity === 'error' && /^(emblem|multi|halftone)/.test(c.id)).map((c) => c.id)).toEqual([]);
    }
    expect(fam.emblem + fam.halftone).toBeGreaterThanOrEqual(3);
  }, 280_000);
});

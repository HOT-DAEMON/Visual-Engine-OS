import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace } from '../src';
import { mulberry32 } from '../src/core/prng';
import { eyeLashSet, marginBand, marginWidthAt, openingGeometry, lowerFrame } from '../src/geometry/eye';
import { irisPupilRho } from '../src/geometry/eye/pupil-follow';
import { applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { ENV_FAMILIES, ENV_OF_IRIS, ENV_REF, envelopeFamilyPick, envelopeLids, envelopeRnd, ENV50_SHARE } from '../src/generation/eye-envelope-families50';
import { PHOTO4_IRIS_FAMILIES, PHOTO4_IRIS_MEASURES, photoIrisFamily4 } from '../src/generation/eye-iris-families-photo4';
import { PHOTO3_IRIS_FAMILIES } from '../src/generation/eye-iris-families-photo3';
import { IRIS49_SALT, IRIS49_SHARE, irisFamilySwap } from '../src/generation/eye-iris-swap49';
import { hostEyeLook } from '../src/render/head-3d-eye-look';
import { irisAtoms } from '../src/head-turntable/eye-host-look';
import { beadsOutlines, MOTIF_PUPIL_GAP, motifReach, rosetteOutline, rosetteRadii, rosetteRadius } from '../src/render/eye/iris-motifs';
import { whorlOutlines, flowerBase } from '../src/render/eye/iris-flower';
import { resolveEye } from '../src/render/eye/eye';
import { irisFrame } from '../src/render/eye/iris-strands';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

type Obj = Record<string, any>;
const W = 800, H = 560;
const raster = (input: Obj, k = 2): { px: Uint8ClampedArray; n: number } => {
  const r: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: k }, ...input, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  const img = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render(); return { px: img.pixels as unknown as Uint8ClampedArray, n: img.width * img.height };
};
const lum = (p: Uint8ClampedArray, i: number): number => 0.2126 * p[i * 4]! + 0.7152 * p[i * 4 + 1]! + 0.0722 * p[i * 4 + 2]!;
const changed = (a: ReturnType<typeof raster>, b: ReturnType<typeof raster>): number => { let c = 0; for (let i = 0; i < a.n; i++) if (Math.abs(lum(a.px, i) - lum(b.px, i)) > 6 || Math.abs(a.px[i * 4]! - b.px[i * 4]!) + Math.abs(a.px[i * 4 + 2]! - b.px[i * 4 + 2]!) > 24) c++; return c; };
const eyeBase = (over: Obj = {}): Obj => ({ kind: 'eye', id: 'e', seed: 7, shape: { style: 'almond' }, finish: 'shaded', lashes: { upper: { count: 14 }, lower: { count: 8 } }, lids: { wing: 0, liner: null }, ...over });
const spec = (o: Obj): any => EyeSpec.parse(o);

describe('passe 50 : contrats du schéma (valeurs neutres = rendu historique)', () => {
  it('lids.margin / shadow valent null, crease.weight / echo 0, flower.whorl / motifs absents par défaut', () => {
    const e = spec(eyeBase({ iris: { detail: { flower: {} } } }));
    expect(e.lids.margin).toBeNull(); expect(e.lids.shadow).toBeNull(); expect(e.lids.crease.weight).toBe(0); expect(e.lids.crease.echo).toBe(0);
    expect(e.iris.detail.flower.whorl).toBeUndefined(); expect(e.iris.detail.motifs).toBeUndefined();
  });
  it('un œil sans les nouveaux paramètres rend octet pour octet comme avec leurs valeurs neutres', () => {
    const a = raster(eyeBase(), 1.2); const b = raster(eyeBase({ lids: { wing: 0, liner: null, margin: null, shadow: null, crease: { weight: 0, echo: 0 } } }), 1.2);
    expect(changed(a, b)).toBe(0);
  });
  it('rejette les valeurs hors plage (marge > 1, rosace à 30 pétales, 7 motifs)', () => {
    expect(() => spec(eyeBase({ lids: { margin: { width: 1.5 } } }))).toThrow();
    expect(() => spec(eyeBase({ iris: { detail: { motifs: [{ kind: 'rosette', petals: 30 }] } } }))).toThrow();
    expect(() => spec(eyeBase({ iris: { detail: { motifs: Array.from({ length: 7 }, () => ({ kind: 'beads' })) } } }))).toThrow();
  });
});

describe('passe 50 : motifs d’iris (géométrie)', () => {
  const R = (o: Obj) => ({ kind: 'rosette' as const, petals: 8, inner: 0.5, outer: 0.8, sharp: 1, twist: 0, fill: null, stroke: null, strokeWidth: 0.02, opacity: 0.9, ...o });
  const B = (o: Obj) => ({ kind: 'beads' as const, count: 8, rho: 0.6, spread: 0, size: 0.05, elong: 1, taper: 0, jitter: 0.3, twist: 0, fill: null, opacity: 0.9, ...o });
  it('la rosace a `petals` pétales identiques (symétrie d’ordre N) et son rayon reste entre inner et outer', () => {
    for (const p of [3, 5, 8, 12]) { const m = R({ petals: p }); for (let k = 0; k < 30; k++) { const a = k * 0.21; expect(rosetteRadius(m, 0.1, a)).toBeCloseTo(rosetteRadius(m, 0.1, a + (2 * Math.PI) / p), 9); } }
    const rs = Array.from({ length: 360 }, (_, i) => rosetteRadius(R({ petals: 6 }), 0.1, (i / 360) * Math.PI * 2)); expect(Math.min(...rs)).toBeGreaterThanOrEqual(0.5 - 1e-9); expect(Math.max(...rs)).toBeLessThanOrEqual(0.8 + 1e-9);
  });
  it('petals = 0 : disque de rayon outer ; inner est remonté au bord de la pupille (le motif la suit)', () => {
    expect(rosetteRadius(R({ petals: 0, outer: 0.4 }), 0.1, 1.234)).toBe(0.4);
    expect(rosetteRadii(R({ inner: 0.1, outer: 0.5 }), 0.3).inner).toBeCloseTo(0.3 + MOTIF_PUPIL_GAP, 9);
    expect(rosetteRadii(R({ inner: 0, outer: 0.5 }), 0.3).inner).toBe(0);
  });
  it('sharp < 1 : festons (vallée plus étroite) ; sharp > 1 : rayons (pics plus fins)', () => {
    const wid = (s: number): number => { let n = 0; for (let k = 0; k < 720; k++) if (rosetteRadius(R({ petals: 6, sharp: s }), 0.1, (k / 720) * Math.PI * 2) > 0.65) n++; return n; };
    expect(wid(0.5)).toBeGreaterThan(wid(1)); expect(wid(1)).toBeGreaterThan(wid(3));
  });
  it('perles : déterministes par graine, distinctes d’une graine à l’autre, indépendantes de l’iris (flux dédié), restent hors de la pupille', () => {
    const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); const m = B({ count: 20, spread: 0.3, jitter: 0.8 });
    const a = JSON.stringify(beadsOutlines(f, m, 0.2, 7, 0)); expect(a).toBe(JSON.stringify(beadsOutlines(f, m, 0.2, 7, 0))); expect(a).not.toBe(JSON.stringify(beadsOutlines(f, m, 0.2, 8, 0))); expect(a).not.toBe(JSON.stringify(beadsOutlines(f, m, 0.2, 7, 1)));
    for (const b of beadsOutlines(f, m, 0.2, 7, 0)) expect(b.rho).toBeGreaterThanOrEqual(0.2 + MOTIF_PUPIL_GAP);
  });
  it('allongement et pointe : elong > 1 allonge radialement, taper pointe vers l’extérieur', () => {
    const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); const ext = (o: Obj): number => { const b = beadsOutlines(f, B({ count: 1, jitter: 0, rho: 0.5, ...o }), 0.1, 3, 0)[0]!; return Math.max(...b.pts.map((p) => Math.hypot(p.x, p.y))) - Math.min(...b.pts.map((p) => Math.hypot(p.x, p.y))); };
    expect(ext({ elong: 2 })).toBeGreaterThan(ext({ elong: 1 }) * 1.7); expect(Math.max(...beadsOutlines(f, B({ count: 1, jitter: 0, elong: 2, taper: 1 }), 0.1, 3, 0)[0]!.pts.map((p) => Math.hypot(p.x, p.y)))).toBeGreaterThan(0.55);
  });
  it('contours finis et motifReach cohérent', () => {
    const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); expect(rosetteOutline(f, R({}), 0.1).every((p) => Number.isFinite(p.x + p.y))).toBe(true);
    expect(motifReach(R({ outer: 0.7 }), 0.1)).toBeCloseTo(0.7, 9); expect(motifReach(B({ rho: 0.9, spread: 0.2, size: 0.1 }), 0.1)).toBeGreaterThan(1); expect(motifReach(B({ rho: 0.5, spread: 0.2, size: 0.05 }), 0.1)).toBeLessThanOrEqual(1);
  });
  it('whorl : seconde couronne décalée d’un demi-pétale, plus courte, graine dédiée (première couronne inchangée)', () => {
    const e = spec(eyeBase({ iris: { detail: { flower: { count: 6, whorl: { reach: 0.6 } } } } })); const o = e.iris.detail.flower; const f = irisFrame({ x: 0, y: 0 }, 1, 1, null); const base = flowerBase(o, irisPupilRho(e.pupil.shape, e.pupil.size));
    const w = whorlOutlines(f, o, base, 7); expect(w.length).toBe(6); const none = whorlOutlines(f, { ...o, whorl: undefined }, base, 7); expect(none.length).toBe(0);
    const reach = (ps: { pts: { x: number; y: number }[] }[]): number => Math.max(...ps.flatMap((p) => p.pts.map((q) => Math.hypot(q.x, q.y)))); expect(reach(w)).toBeLessThan(o.reach);
  });
});

describe('passe 50 : familles d’iris (une référence = un iris)', () => {
  const meas = JSON.parse(readFileSync('references/eyes/measures-iris-photo4.json', 'utf8')).eyes as Obj[];
  const byRef = (r: string): Obj => meas.find((e) => e.id === r)!;
  const base = spec(eyeBase());
  it('13 familles, une par référence 30 / 33 / 34 / 36a / 36b / 36c / 37 / 38 / 40 / 42a / 42c / 43 / 46', () => {
    expect(PHOTO4_IRIS_FAMILIES.length).toBe(13); expect(new Set(PHOTO4_IRIS_FAMILIES.map((f) => PHOTO4_IRIS_MEASURES[f].ref)).size).toBe(13);
    expect(PHOTO4_IRIS_FAMILIES.map((f) => PHOTO4_IRIS_MEASURES[f].ref).sort()).toEqual(['30', '33', '34', '36a', '36b', '36c', '37', '38', '40', '42a', '42c', '43', '46'].sort());
  });
  it('les couleurs et l’aspect de PHOTO4_IRIS_MEASURES sont ceux du JSON mesuré (aucune valeur recopiée à la main qui diverge)', () => {
    for (const f of PHOTO4_IRIS_FAMILIES) {
      const M = PHOTO4_IRIS_MEASURES[f]; const m = byRef(M.ref); expect(Math.abs(M.irisAspect - m.limbe.aspectHW)).toBeLessThan(0.002);
      [1, 5, 10].forEach((b, i) => { expect(M.dark[i]).toBe(m.radial[b].dark); expect(M.bright[i]).toBe(m.radial[b].bright); }); expect([...M.vivid]).toEqual(m.tone.vividBands);
    }
  });
  it('chaque famille se pose sur un œil et reste valide (EyeSpec) ; deux familles ne partagent pas le même iris', () => {
    const prints = new Set<string>();
    for (const f of PHOTO4_IRIS_FAMILIES) { const e = applyIrisPreset(base, photoIrisFamily4(f, mulberry32(3)), 'almond', false); const s = spec({ ...e, id: 'x' }); prints.add(JSON.stringify([s.iris.detail, s.iris.layers, s.pupil.fill ?? null, s.pupil.visible])); }
    expect(prints.size).toBe(13);
  });
  it('aucun atome d’une autre référence n’est greffé : emblème, constellation et braises restent à leurs familles ; seules 30 / 33 / 34 portent la fleur', () => {
    for (const f of PHOTO4_IRIS_FAMILIES) {
      const d: Obj = photoIrisFamily4(f, mulberry32(5)).detail as Obj; expect(d.emblem).toBeUndefined(); expect(d.constellation).toBeUndefined(); expect(d.halftone).toBeUndefined();
      expect(Boolean(d.flower)).toBe(['forget-me-not', 'sakura', 'camellia'].includes(f));
    }
  });
  it('la variation DANS la famille existe (deux graines : contenus différents) et reste déterministe', () => {
    for (const f of ['camellia', 'full-moon', 'frost-sparkle', 'scallop-bloom'] as const) { const a = JSON.stringify(photoIrisFamily4(f, mulberry32(1)).detail); expect(a).toBe(JSON.stringify(photoIrisFamily4(f, mulberry32(1)).detail)); expect(a).not.toBe(JSON.stringify(photoIrisFamily4(f, mulberry32(2)).detail)); }
  });
  it('pupilles propres : étoile rouge (38) à 4 branches, pupille absente (36b, 42a, 42c), pupille crème (37)', () => {
    const P = (f: any): any => spec({ ...applyIrisPreset(base, photoIrisFamily4(f, mulberry32(3)), 'almond', false), id: 'x' }).pupil;
    expect(P('crimson-star').shape).toBe('star'); expect(P('crimson-star').lobes.count).toBe(4);
    for (const f of ['full-moon', 'wheel', 'sun-medallion']) expect(P(f).visible).toBe(false);
    expect(JSON.stringify(P('scallop-bloom').fill)).toContain('#f2e8d0');
  });
});

describe('passe 50 : marge palpébrale (géométrie et cils liés)', () => {
  const e = resolveEye(spec(eyeBase({ lids: { wing: 0, liner: null, margin: { width: 0.6 } } }))); const g = openingGeometry(e.shape, e.canthi); const th = e.lids.thickness * e.shape.height;
  it('la bande se referme aux canthi et culmine au milieu', () => {
    const b = marginBand((t) => lowerFrame(g, t), th, e.lids.margin!); const ws = b.inner.map((p, i) => Math.hypot(b.outer[i]!.x - p.x, b.outer[i]!.y - p.y));
    expect(ws[0]!).toBeLessThan(0.02 * th); expect(ws[ws.length - 1]!).toBeLessThan(0.02 * th); expect(Math.max(...ws)).toBeCloseTo(th * 0.6, 2); expect(marginWidthAt(th, e.lids.margin!, 0.5)).toBeCloseTo(th * 0.6, 6);
  });
  it('les racines des cils du bas se décalent du bord libre vers l’extérieur de la marge ; les cils du haut ne bougent pas', () => {
    const e0 = resolveEye(spec(eyeBase({ lids: { wing: 0, liner: null } }))); const a = eyeLashSet(e0, g, th, null, null); const b = eyeLashSet(e, g, th, null, null);
    expect(JSON.stringify(a.upper)).toBe(JSON.stringify(b.upper)); expect(a.lower.length).toBe(b.lower.length);
    const d = b.lower.map((l, i) => Math.hypot(l.base.x - a.lower[i]!.base.x, l.base.y - a.lower[i]!.base.y)); expect(Math.max(...d)).toBeGreaterThan(th * 0.3);
  });
});

describe('passe 50 : consommation en pixels (le paramètre se voit)', () => {
  const K = 1.6; const ref = raster(eyeBase(), K);
  const share = (c: number): number => c / ref.n;
  it('lids.margin', () => { expect(share(changed(ref, raster(eyeBase({ lids: { wing: 0, liner: null, margin: { width: 0.8, visibility: 0.9 } } }), K)))).toBeGreaterThan(0.0008); });
  it('lids.shadow (couleur, hauteur, aile) : la couleur change les pixels, la hauteur aussi', () => {
    const s = (o: Obj): any => raster(eyeBase({ lids: { wing: 0, liner: null, shadow: { color: '#e0508f', ...o } } }), K);
    expect(share(changed(ref, s({})))).toBeGreaterThan(0.01); expect(changed(s({ height: 0.3 }), s({ height: 1.2 }))).toBeGreaterThan(300); expect(changed(s({ spread: 0 }), s({ spread: 1 }))).toBeGreaterThan(50); expect(changed(s({}), s({ color: '#2a8fd0' }))).toBeGreaterThan(2000);
    expect(changed(s({ lower: 0 }), s({ lower: 1 }))).toBeGreaterThan(100);
  });
  it('crease.weight et crease.echo (pli renforcé, double pli)', () => {
    const c = (o: Obj): any => raster(eyeBase({ lids: { wing: 0, liner: null, crease: { span: 1, continuity: 1, ...o } } }), K);
    expect(changed(c({}), c({ weight: 1 }))).toBeGreaterThan(200); expect(changed(c({}), c({ echo: 1 }))).toBeGreaterThan(80);
  });
  it('iris.detail.motifs et flower.whorl, y compris en fini plat (aplats francs)', () => {
    const m = (f: string): any => raster(eyeBase({ finish: f, iris: { detail: { motifs: [{ kind: 'rosette', petals: 8, inner: 0.3, outer: 0.8, sharp: 2, fill: '#ffd24a', stroke: '#7a4a10' }, { kind: 'beads', count: 12, rho: 0.6, size: 0.05, fill: '#ffffff' }] } } }), K);
    const off = (f: string): any => raster(eyeBase({ finish: f }), K);
    expect(changed(off('shaded'), m('shaded'))).toBeGreaterThan(1500); expect(changed(off('flat'), m('flat'))).toBeGreaterThan(1500); expect(changed(off('cel'), m('cel'))).toBeGreaterThan(1500);
    const w = (on: boolean): any => raster(eyeBase({ iris: { detail: { flower: { count: 5, ...(on ? { whorl: { reach: 0.6, tint: '#ff77aa' } } : {}) } } } }), K); expect(changed(w(false), w(true))).toBeGreaterThan(400);
  });
});

describe('passe 50 : couche de vérification (géométrie / anatomie / style)', () => {
  const ok = (o: Obj): any => verifyEye(eyeBase(o)); const bad = (r: any): string[] => r.checks.filter((c: any) => !c.ok && c.severity === 'error').map((c: any) => c.id);
  const dress = { lids: { wing: 0, liner: null, margin: { width: 0.5 }, shadow: { color: '#e0508f', color2: '#f9b4cf', height: 0.6, spread: 0.5, opacity: 0.7 }, crease: { span: 1, continuity: 1, weight: 0.5, echo: 0.4 } }, iris: { detail: { motifs: [{ kind: 'rosette', petals: 6, inner: 0.4, outer: 0.8, sharp: 1.5, fill: '#ffd24a' }, { kind: 'beads', count: 10, rho: 0.6, size: 0.04 }] } } };
  it('un œil habillé correctement : aucun contrôle de la passe 50 en échec', () => { const r = ok(dress); expect(bad(r).filter((i) => /margin|shadow|crease-echo|motif-|lower-lashes/.test(i))).toEqual([]); expect(r.checks.some((c: any) => c.id === 'margin-closes-at-canthi')).toBe(true); expect(r.checks.some((c: any) => c.id === 'motif-0-petal-symmetry')).toBe(true); });
  it('muet quand rien n’est allumé', () => { expect(ok({}).checks.filter((c: any) => /^(margin|shadow|motif-)/.test(c.id)).length).toBe(0); });
  it('anatomie : une marge trop épaisse (paupière 0,2 × marge 1) est refusée', () => { expect(bad(ok({ lids: { wing: 0, liner: null, thickness: 0.2, margin: { width: 1 } } }))).toContain('margin-human-thickness'); });
  it('géométrie : des perles qui sortent de l’iris sont refusées', () => { expect(bad(ok({ iris: { detail: { motifs: [{ kind: 'beads', count: 6, rho: 0.95, spread: 0.5, size: 0.1 }] } } }))).toContain('motif-0-in-iris'); });
  it('géométrie : une rosace entièrement sous la pupille est refusée', () => { expect(bad(ok({ pupil: { size: 0.7 }, iris: { detail: { motifs: [{ kind: 'rosette', petals: 0, inner: 0, outer: 0.2 }] } } }))).toContain('motif-0-not-hidden'); });
  it('style : un fard de la couleur de la peau est signalé comme orphelin (avertissement)', () => { const r = ok({ lids: { wing: 0, liner: null, shadow: { color: '#e8c8b0', opacity: 0.2 } } }); expect(r.checks.find((c: any) => c.id === 'shadow-contrasts-skin')?.ok).toBe(false); });
});

describe('passe 50 : familles d’enveloppe et mode rich', () => {
  it('14 familles d’enveloppe, une par référence ; chaque famille d’iris de la photo 4 a son enveloppe de la MÊME référence', () => {
    expect(ENV_FAMILIES.length).toBe(14); expect(new Set(ENV_FAMILIES.map((f) => ENV_REF[f])).size).toBe(14);
    for (const f of PHOTO4_IRIS_FAMILIES) expect(ENV_REF[ENV_OF_IRIS[f]!]).toBe(PHOTO4_IRIS_MEASURES[f].ref);
  });
  it('envelopeLids : pose fard / marge / pli, respecte le LOD (pas de marge sous 0,7 px d’épaisseur, pas de points sous 140 px), garde les autres feuilles', () => {
    const lids = { thickness: 0.07, waterline: 0.4, crease: { span: 1, continuity: 1 } };
    const big = envelopeLids('star-lagoon', envelopeRnd(3), lids, 200) as Obj; expect(big.shadow.dots).toBeGreaterThan(0); expect(big.margin).toBeTruthy(); expect(big.crease.weight).toBeGreaterThan(0); expect(big.thickness).toBe(0.07); expect(big.crease.span).toBe(1);
    const mid = envelopeLids('star-lagoon', envelopeRnd(3), lids, 120) as Obj; expect(mid.shadow.dots).toBe(0); expect(mid.margin).toBeTruthy();
    const small = envelopeLids('star-lagoon', envelopeRnd(3), lids, 20) as Obj; expect(small.margin).toBeUndefined(); expect(small.crease.weight ?? 0).toBe(0);
    expect(spec(eyeBase({ lids: big })).lids.shadow).toBeTruthy();
  });
  it('part d’enveloppes ≈ ENV50_SHARE (+ appariements) et tirage déterministe', () => {
    let n = 0; for (let s = 1; s <= 600; s++) if (envelopeFamilyPick(s, null)) n++; expect(Math.abs(n / 600 - ENV50_SHARE)).toBeLessThan(0.06); expect(envelopeFamilyPick(77, null)).toBe(envelopeFamilyPick(77, null));
    expect(envelopeFamilyPick(77, 'gilt-doll') === 'gilt-doll' || envelopeFamilyPick(77, 'gilt-doll') === envelopeFamilyPick(77, null)).toBe(true);
  });
  it('échange d’iris : les 16 % de la passe 49 gardent une famille de la photo 3, les familles de la photo 4 ne viennent qu’en plus', () => {
    const e = eyeBase(); let p3 = 0, p4 = 0;
    for (let s = 1; s <= 400; s++) { const sel = mulberry32((s ^ IRIS49_SALT) >>> 0)() < IRIS49_SHARE; const r = irisFamilySwap(s, 'shaded', e); if (sel) { expect((PHOTO3_IRIS_FAMILIES as readonly string[]).includes(r!.family)).toBe(true); p3++; } else if (r) { expect((PHOTO4_IRIS_FAMILIES as readonly string[]).includes(r.family)).toBe(true); p4++; } }
    expect(p3).toBeGreaterThan(40); expect(p4).toBeGreaterThan(30);
    expect(irisFamilySwap(5, 'flat', e)).toBeNull();
  });
  it('visages riches : toutes les scènes compilent, des yeux reçoivent fard / marge / iris de la photo 4, et la vérification n’échoue sur aucun contrôle de la passe 50', () => {
    let dressed = 0, motif = 0; const fails: string[] = [];
    for (let s = 1; s <= 14; s++) {
      const f: any = generateRandomFace(s, { id: 'f0', transform: { x: 400, y: 440, scale: 1 }, eyePreset: 'full' } as never);
      const r: any = compileScene({ width: 800, height: 900, background: '#f4ede6', objects: f.objects } as never); expect(r.ok).toBe(true);
      for (const o of f.objects.filter((x: any) => x.kind === 'eye')) { if (o.lids?.shadow || o.lids?.margin) dressed++; if (o.iris?.detail?.motifs?.length) motif++; }
      const o0 = f.objects.find((x: any) => x.kind === 'eye'); if (o0.lids?.shadow || o0.lids?.margin || o0.iris?.detail?.motifs) for (const c of verifyEye(o0).checks) if (!c.ok && c.severity === 'error' && /margin|shadow|crease-echo|motif-|lower-lashes/.test(c.id)) fails.push(`${s}:${c.id}`);
    }
    expect(dressed).toBeGreaterThan(4); expect(motif).toBeGreaterThan(0); expect(fails).toEqual([]);
  }, 200000);
});

describe('passe 50 : têtes en rotation (HostEye.look)', () => {
  it('les motifs et la couronne de la fleur passent dans look et se peignent par pixel', () => {
    const e = resolveEye(spec(eyeBase({ iris: { detail: { flower: { count: 5, whorl: { reach: 0.6, tint: '#ff77aa' } }, motifs: [{ kind: 'rosette', petals: 0, inner: 0, outer: 0.5, fill: '#112233' }, { kind: 'rosette', petals: 8, inner: 0.6, outer: 0.9, stroke: '#ffd24a', strokeWidth: 0.05 }] } } })));
    const l = hostEyeLook(e)!; expect(l.motifs!.length).toBe(2); expect(l.flower!.whorl!.petals.length).toBe(5);
    const c: [number, number, number] = [0.5, 0.5, 0.5]; const p = irisAtoms(l, c, 0.3, 0, 0.3, [0.1, 0.1, 0.1], [0.4, 0.4, 0.4]); expect(p).not.toEqual(c);
    const ring = irisAtoms({ motifs: l.motifs!.slice(1) }, c, 0, -rosetteRadius(e.iris.detail!.motifs![1] as any, 0.1, 0), 0.9, [0, 0, 0], [0, 0, 0]); expect(ring).not.toEqual(c);
    expect(irisAtoms({ motifs: l.motifs }, c, 0.97, 0, 0.97, [0, 0, 0], [0, 0, 0])).toEqual(c);   // hors de tout motif : couleur de l'iris intacte
  });
  it('sans motifs ni fleur : look inchangé (undefined), rendu historique', () => { expect(hostEyeLook(resolveEye(spec(eyeBase())))).toBeUndefined(); });
});

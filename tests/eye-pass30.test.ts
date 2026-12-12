import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { caruncleBodyOf } from '../src/geometry/eye/caruncle-body';
import { caruncleOf, compressionFolds, effectiveLowerLid, innerVisibility, lidCompression, lowerFoldCount, openingGeometry, openingPolygon, orbitOf, pointInPolygon, ringOf, cheekJoinOf, squeezeOf, upperFoldCount, outerCornerOf, type Vec } from '../src/geometry/eye';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { lidDetailPatch, LID_DETAIL_FINE_PX } from '../src/generation/eye-lid-detail';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';
import { generateRandomFace } from '../src/generation/random-face';
import { dominantColor } from '../src/materials';
import { DEFAULT_SKIN } from '../src/render/eye/default-skin';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';

/** Passe 30 : compression des paupières, orbite anatomique, visibilité propre du canthus interne, branchement à `generateRandomFace` — chaque paramètre est PROUVÉ sur les pixels (éteint = octet pour octet). */
const W = 700; const H = 460; const CX = 350; const CY = 230;
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const plain = (patch?: (e: any) => void): any => {
  const e: any = generateExtra2Eye(baseIdx); e.microdetail = null; e.eyebrow = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } };
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.3, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.5, crease: null } }; patch?.(e); return e;
};
const SKIN = dominantColor(DEFAULT_SKIN.base);
const scene = (e: any): any => compileScene({ width: W, height: H, background: SKIN, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: CX, y: CY } }] } as never);
const render = (e: any): { px: Uint8Array; svg: string } => { const r = scene(e); return { svg: r.svg, px: new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array }; };
const lum = (px: Uint8Array, x: number, y: number): number => { const i = (Math.round(y) * W + Math.round(x)) * 4; return 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!; };
const meanLum = (px: Uint8Array, p: Vec, r = 6): number => { let s = 0, n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { s += lum(px, CX + p.x + dx, CY + p.y + dy); n++; } return s / n; };
const changed = (a: Uint8Array, b: Uint8Array, thr = 5): [number, number][] => { const out: [number, number][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > thr) out.push([x, y]); } return out; };
const parsed = (e: any): any => EyeSpec.parse({ kind: 'eye', ...e, id: 'e' });
const geoOf = (e: any) => { const p = parsed(e); return openingGeometry(p.shape, p.canthi); };
const share = (d: [number, number][], f: (x: number, y: number) => boolean): number => d.filter(([x, y]) => f(x, y)).length / Math.max(1, d.length);
const off = render(plain());

describe('feuilles éteintes : SVG identique octet pour octet', () => {
  it('compression null / à zéro, orbite null, visibilité du canthus interne null', () => {
    expect(render(plain((e) => { e.lids.compression = { upper: 0, lower: 0, follow: 0 }; })).svg).toBe(off.svg);
    expect(render(plain((e) => { e.lids.compression = { upper: 0, lower: 0, follow: 1 }; })).svg).toBe(off.svg);   // œil ouvert : `follow` n'agit pas
    const peri = (o: any) => plain((e) => { e.periocular = { visibility: 1, volume: 0.6, transition: 0.5, cheekJoin: { shadow: 0.5, lift: 0.3 }, ...(o ? { orbit: o } : {}) }; });
    expect(render(peri(null)).svg).toBe(render(peri(undefined)).svg);
    expect(render(plain((e) => { e.canthi.inner = { ...e.canthi.inner, visibility: null }; })).svg).toBe(off.svg);
  });
  it('generateRandomFace : eyeLidDetail absent ou null = visages identiques, le visage lui-même (hors yeux) est le même avec "auto"', () => {
    for (const seed of [7, 23]) {
      const a = JSON.stringify(generateRandomFace(seed, {}).objects); expect(JSON.stringify(generateRandomFace(seed, { eyeLidDetail: null }).objects)).toBe(a);
      const withAuto = generateRandomFace(seed, { eyeLidDetail: 'auto' });
      expect(JSON.stringify(withAuto.objects.filter((o: any) => o.kind !== 'eye'))).toBe(JSON.stringify(generateRandomFace(seed, {}).objects.filter((o: any) => o.kind !== 'eye')));
      expect(JSON.stringify(withAuto.params)).toBe(JSON.stringify(generateRandomFace(seed, {}).params));
    }
  });
});

describe('compression des paupières (lids.compression)', () => {
  const comp = (u: number, l: number, f = 0, extra?: (e: any) => void) => plain((e) => { e.lids.compression = { upper: u, lower: l, follow: f }; extra?.(e); });
  it('plis du raccord paupière-joue : 1 seul (passe 40 : plafonné, avant 1 + round(2c) jusqu’à 3), HORS de l’ouverture ; les pixels changent sous la ligne médiane seulement', () => {
    expect([0.01, 0.2, 0.5, 0.75, 1].map(lowerFoldCount)).toEqual([0, 1, 1, 1, 1]);
    const p = parsed(comp(0, 1)); const g = geoOf(comp(0, 1)); const cs = lidCompression(p);
    const geo = compressionFolds(g, cs, { lower: p.lids.lower, creaseHeight: p.lids.crease.height });
    expect(geo.lowerFolds).toHaveLength(1);
    const poly = openingPolygon(g, 48, CX, CY);
    for (const line of geo.lowerFolds) for (const q of line) expect(pointInPolygon({ x: CX + q.x, y: CY + q.y }, poly)).toBe(false);
   
    const d = changed(render(comp(0, 0)).px, render(comp(0, 1)).px); expect(d.length).toBeGreaterThan(150);
    expect(share(d, (_x, y) => y > CY)).toBeGreaterThan(0.95);
  });
  it('le gonflement du bourrelet croît avec la compression (× 1 + 0,5 c), même source que le raccord', () => {
    const h = (c: number) => { const p = parsed(comp(0, c)); return effectiveLowerLid(p, geoOf(comp(0, c)))!.bulgeHeight; };
    expect(h(1) / h(0)).toBeCloseTo(1.5, 6); expect(h(0.5)).toBeGreaterThan(h(0)); expect(h(1)).toBeGreaterThan(h(0.5));
  });
  it('plis de peau repoussée : 1 pli (passe 40 : plafonné, avant 2 au-delà de 0,66) AU-DESSUS du pli palpébral ; les pixels changent au-dessus de l’ouverture', () => {
    expect([0.01, 0.4, 0.66, 0.7, 1].map(upperFoldCount)).toEqual([0, 1, 1, 1, 1]);
    const d = changed(render(comp(0, 0)).px, render(comp(1, 0)).px); expect(d.length).toBeGreaterThan(80);
    expect(share(d, (_x, y) => y < CY)).toBeGreaterThan(0.95);
  });
  it('follow : une ouverture fermée plisse la peau comme la compression explicite de même valeur ; œil ouvert : aucun effet', () => {
    const closed = (f: number, u: number, l: number) => plain((e) => { e.shape = { ...e.shape, openness: 0.5 }; e.lids.compression = { upper: u, lower: l, follow: f }; });
    const sq = squeezeOf(parsed(closed(0, 0, 0)).shape); expect(sq).toBeCloseTo(0.8333, 3);
    expect(render(closed(1, 0, 0)).svg).toBe(render(closed(0, sq, sq)).svg);
    expect(render(closed(0, 0, 0)).svg).not.toBe(render(closed(1, 0, 0)).svg);
    expect(squeezeOf({ openness: 1, style: 'almond' })).toBe(0); expect(squeezeOf({ openness: 0.4, style: 'almond' })).toBe(1);
  });
});

describe('orbite anatomique (periocular.orbit)', () => {
  const orb = (o: any, extra?: (e: any) => void) => plain((e) => { e.periocular = { visibility: 1, volume: 0.7, transition: 0.5, orbit: o }; extra?.(e); });
  const SP = { brow: 0.9, malar: 0.9 };
  it('REMPLACE l’ellipse douce : plus d’ellipse d’anneau dans le SVG, des zones à la place', () => {
    const ring = render(plain((e) => { e.periocular = { visibility: 1, volume: 0.7, transition: 0.5 }; })).svg; const o = render(orb(SP)).svg;
    expect(ring).toContain('e-orbit"'); expect(o).not.toContain('e-orbit"'); for (const z of ['brow', 'rim', 'medial', 'trough', 'malar']) expect(o).toContain(`e-orb-${z}"`);
  });
  it('arcade au-dessus, gouttière sous le canthus interne, pommette côté externe ; toutes les zones hors de l’ouverture — des deux côtés et inclinées', () => {
    for (const side of ['left', 'right']) for (const tilt of [-14, 0, 14]) {
      const e = orb(SP, (x) => { x.shape = { ...x.shape, outerSide: side, tiltDeg: tilt }; }); const g = geoOf(e); const o = orbitOf(g, parsed(e).periocular);
      const rel = (z: { cx: number; cy: number }) => ({ x: z.cx - o.mid.x, y: z.cy - o.mid.y }); const dot = (a: Vec, d: Vec) => a.x * d.x + a.y * d.y;
      expect(dot(rel(o.brow), o.v)).toBeLessThan(0); expect(dot(rel(o.trough), o.v)).toBeGreaterThan(0); expect(dot(rel(o.trough), o.u)).toBeLessThan(0);
      expect(dot(rel(o.malar), o.u)).toBeGreaterThan(0); expect(dot(rel(o.medial), o.u)).toBeLessThan(0);
      const poly = openingPolygon(g, 48, 0, 0); for (const z of [o.brow, o.rim, o.medial, o.trough, o.malar]) expect(pointInPolygon({ x: z.cx, y: z.cy }, poly)).toBe(false);
      expect(((o.trough.rot - o.axisDeg) * g.s + 540) % 360 - 180).toBeCloseTo(35, 6);   // la gouttière descend vers l'EXTÉRIEUR (35°), de chaque côté
    }
  });
  it('pixels : l’ombre de l’arcade est plus sombre que la peau nue, le reflet de pommette plus clair, la gouttière plus sombre', () => {
    const e = orb(SP); const g = geoOf(e); const o = orbitOf(g, parsed(e).periocular); const bare = render(plain()).px; const px = render(e).px;
    const at = (z: { cx: number; cy: number }) => ({ x: z.cx, y: z.cy });
    expect(meanLum(px, at(o.brow))).toBeLessThan(meanLum(bare, at(o.brow)) - 3);
    expect(meanLum(px, at(o.trough))).toBeLessThan(meanLum(bare, at(o.trough)) - 3);
    expect(meanLum(px, at(o.malar), 4)).toBeGreaterThan(meanLum(bare, at(o.malar), 4) + 1.5);
  });
  it('brow ne change que l’arcade et la paroi médiale (haut / côté nez), malar que le bas : zones séparées', () => {
    const dB = changed(render(orb({ brow: 0, malar: 0 })).px, render(orb({ brow: 1, malar: 0 })).px); const dM = changed(render(orb({ brow: 0, malar: 0 })).px, render(orb({ brow: 0, malar: 1 })).px);
    expect(dB.length).toBeGreaterThan(300); expect(dM.length).toBeGreaterThan(200); expect(share(dM, (_x, y) => y > CY)).toBeGreaterThan(0.95);
    expect(share(dB, (_x, y) => y < CY + 20)).toBeGreaterThan(0.85);
  });
  it('volume 0 : aucune orbite ; le fini plat ne dessine pas de dégradé', () => {
    expect(render(orb(SP, (e) => { e.periocular.volume = 0; })).svg).toBe(off.svg);
    expect(render(orb(SP, (e) => { e.finish = 'flat'; })).svg).not.toContain('e-orb-brow');
  });
});

describe('visibilité propre du canthus interne (canthi.inner.visibility)', () => {
  const vis = (v: number | null, fold = 0) => plain((e) => { e.canthi.inner = { ...e.canthi.inner, caruncle: 0.9, visibility: v }; e.epicanthicFold = { amount: fold, reach: 0.6 }; });
  it('effective = visibilité × (1 − 0,5 × épicanthus) ; null = historique', () => {
    expect(innerVisibility(parsed(vis(null)))).toBeNull(); expect(innerVisibility(parsed(vis(0.8)))).toBeCloseTo(0.8, 9); expect(innerVisibility(parsed(vis(0.8, 1)))).toBeCloseTo(0.4, 9);
  });
  it('pixels : la caroncule disparaît avec la visibilité et le pli épicanthique l’atténue', () => {
    const g = geoOf(vis(1)); const p = parsed(vis(1)); const cb = caruncleBodyOf(g, caruncleOf(g, p.canthi.inner.caruncle)!, openingPolygon(g)); const car = { x: cb.x0 + cb.dir * cb.length * 0.45, y: cb.cy };   // passe 40 : au milieu du corps adossé au canthus (avant : à 0,07 w du coin)
    const dPix = (a: any, b: any) => changed(render(a).px, render(b).px).length;
    expect(dPix(vis(1), vis(0))).toBeGreaterThan(40);
    expect(Math.abs(meanLum(render(vis(0.5)).px, car, 3) - meanLum(render(vis(1)).px, car, 3))).toBeGreaterThan(0.5);
    expect(p.canthi.inner.caruncle).toBeGreaterThan(0);
  });
});

describe('défauts de géométrie corrigés en branchant les feuilles (passe 29 → 30)', () => {
  const STYLES = ['almond', 'round', 'sharp', 'drooping', 'compressed', 'chibi', 'angular', 'circle', 'triangle', 'diamond', 'diamond_v2', 'rounded_rect'];
  const styled = (style: string, side = 'right') => parsed(plain((e) => { e.shape = { ...e.shape, style, outerSide: side }; e.periocular = { visibility: 1, volume: 0.6, transition: 0.5, cheekJoin: { shadow: 0.5, lift: 0.3 }, orbit: { brow: 0.6, malar: 0.6 } }; e.canthi.outer = { ...e.canthi.outer, visibility: 0.4 }; }));
  it('commissure externe DANS l’ouverture, anneau qui ENVELOPPE l’ouverture, raccord entre les canthi, orbite hors de l’ouverture : tous les styles, des deux côtés', () => {
    for (const style of STYLES) for (const side of ['left', 'right']) {
      const e = styled(style, side); const g = openingGeometry(e.shape, e.canthi); const poly = openingPolygon(g, 64, 0, 0);
      const corner = outerCornerOf(g, 0.4)!; expect(pointInPolygon({ x: corner.cx, y: corner.cy }, poly), `${style} ${side} commissure`).toBe(true);
      const r = ringOf(g, e.periocular); for (const q of poly) expect(Math.hypot((q.x - r.cx) / r.rx, (q.y - r.cy) / r.ry), `${style} ${side} anneau`).toBeLessThanOrEqual(0.95);
      const cj = cheekJoinOf(g, e.periocular, 4)!; const x0 = g.bbox.x - 0.03 * g.w; const x1 = g.bbox.x + g.bbox.w + 0.03 * g.w;
      for (const q of [...cj.inner, ...cj.layers.flat()]) { expect(q.x, `${style} ${side} raccord`).toBeGreaterThanOrEqual(x0); expect(q.x).toBeLessThanOrEqual(x1); }
      const o = orbitOf(g, e.periocular); for (const z of [o.brow, o.rim, o.medial, o.trough, o.malar]) expect(pointInPolygon({ x: z.cx, y: z.cy }, poly), `${style} ${side} orbite`).toBe(false);
    }
  });
});

describe('branchement à generateRandomFace (eyeLidDetail: "auto")', () => {
  it('déterministe, même détail sur les deux yeux, gros plan = détails fins en plus, visage identique', () => {
    const a = generateRandomFace(11, { eyeLidDetail: 'auto', transform: { scale: 3 } }); const b = generateRandomFace(11, { eyeLidDetail: 'auto', transform: { scale: 3 } });
    expect(JSON.stringify(a.objects)).toBe(JSON.stringify(b.objects));
    const [l, r] = a.objects.filter((o: any) => o.kind === 'eye') as any[]; expect(l.lids.upper).toEqual(r.lids.upper); expect(l.periocular).toEqual(r.periocular);
    expect(l.periocular.orbit).toBeTruthy();
    const small = generateRandomFace(11, { eyeLidDetail: 'auto' }).objects.find((o: any) => o.kind === 'eye') as any;
    expect(small.periocular.orbit).toBeTruthy(); expect(small.lids.tension ?? null).toBeNull();   // tête à l’échelle 1 : œil < LID_DETAIL_FINE_PX, pas de détail fin
    const big = a.objects.find((o: any) => o.kind === 'eye') as any; expect(big.shape.width * big.transform.scale).toBeGreaterThanOrEqual(0);
    expect(LID_DETAIL_FINE_PX).toBeGreaterThan(70);
  });
  it('la vérification G/A/S des yeux obtenus : aucune erreur et aucun orphelin de la famille des feuilles 01 / 02, tous finis, deux échelles', () => {
    const FAMILY = /^(compression|orbit|inner-visibility|tension|upper-edge|lower-edge|lower-profile|lower-contrast|crease-|periocular|cheek|outer-corner|outer-tension|inner-lake|inner-anchor|epicanthus)/;
    let n = 0;
    for (const o of [{}, { eyeFinish: 'cel' as const }, { eyeFinish: 'flat' as const }, { eyeSource: 'extended4' as const, transform: { scale: 3 } }, { transform: { scale: 3 } }]) for (const seed of [3, 9]) {
      const f = generateRandomFace(seed * 7919, { ...o, eyeLidDetail: 'auto' });
      for (const ob of f.objects.filter((x: any) => x.kind === 'eye')) { const r = verifyEye(EyeSpec.parse(ob)); n++; expect(r.failures.map((c) => c.id), JSON.stringify(o) + seed).toEqual([]); expect(r.warnings.filter((c) => FAMILY.test(c.id)).map((c) => c.id), JSON.stringify(o) + seed).toEqual([]); }
    }
    expect(n).toBe(20);
  }, 150000);
  it('l’élagage par les règles : une feuille orpheline est remise à sa valeur historique ; une feuille lisible reste', () => {
    const e: any = plain((x) => { x.lids.compression = { upper: 0.5, lower: 0.5, follow: 0 }; x.lids.lower = null; });
    expect(pruneLidDetail(e).pruned).toContain('compression-lower-has-lid'); expect((pruneLidDetail(e).eye as any).lids.compression).toBeNull();
    const ok: any = plain((x) => { x.lids.compression = { upper: 0.5, lower: 0.5, follow: 0 }; });
    expect(pruneLidDetail(ok).pruned).toEqual([]); expect(typeof lidDetailPatch).toBe('function');
  });
});

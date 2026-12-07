import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { LOWER_CREST_W, LOWER_FOLD_FIRST_W, UPPER_CREST_W, compressionFolds, effectiveLowerLid, lidCompression, lowerFrame, expectedCrestW, openingGeometry, openingPolygon, orbitMargin, pointInPolygon, upperFoldStepH, type Vec } from '../src/geometry/eye';
import * as RefMod from '../src/geometry/eye/periocular-ref';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { lidDetailPatch } from '../src/generation/eye-lid-detail';
import { pruneLidDetail } from '../src/generation/eye-lid-prune';
import { generateRandomFace } from '../src/generation/random-face';
import { dominantColor } from '../src/materials';
import { DEFAULT_SKIN } from '../src/render/eye/default-skin';
import { legibleStroke, READABLE_STROKE_PX, resolvable } from '../src/render/eye/legibility';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { checkMargin } from '../src/verify/eye-margin';

/** Passe 31 : constantes MESURÉES sur les références, marge orbitaire osseuse (`periocular.orbit.margin`), plancher de lisibilité des plis, branchement à `generateRandomFace` — chaque paramètre PROUVÉ sur les pixels. */
const W = 700; const H = 460; const CX = 350; const CY = 230;
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const plain = (patch?: (e: any) => void): any => {
  const e: any = generateExtra2Eye(baseIdx); e.microdetail = null; e.eyebrow = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } };
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.3, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.4, crease: null } };
  e.periocular = { visibility: 1, volume: 0.7, transition: 0.5, cheekJoin: null, orbit: { brow: 0, malar: 0, margin: 0 } }; patch?.(e); return e;
};
const SKIN = dominantColor(DEFAULT_SKIN.base);
const scene = (e: any): any => compileScene({ width: W, height: H, background: SKIN, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: CX, y: CY } }] } as never);
const render = (e: any): { px: Uint8Array; svg: string } => { const r = scene(e); return { svg: r.svg, px: new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array }; };
const changed = (a: Uint8Array, b: Uint8Array, thr = 4): [number, number][] => { const out: [number, number][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > thr) out.push([x, y]); } return out; };
const parsed = (e: any): any => EyeSpec.parse({ kind: 'eye', ...e, id: 'e' });
const withMargin = (m: number): any => plain((e) => { e.periocular.orbit.margin = m; });

describe('constantes mesurées (references/eyes/measures-periocular.json)', () => {
  const j = JSON.parse(readFileSync('references/eyes/measures-periocular.json', 'utf8'));
  it('le module généré porte exactement les médianes adoptées du JSON (aucune valeur recopiée à la main)', () => {
    const med = j.aggregate.median_w; const adopted: string[] = j.aggregate.adopted;
    expect(adopted.sort()).toEqual(['LOWER_BAND_DEPTH', 'LOWER_CREST_W', 'LOWER_FOLD_FIRST_W', 'MARGIN_LOWER_THICK_W', 'MARGIN_UPPER_THICK_W', 'UPPER_CREST_W', 'UPPER_FOLD_STEP_W']);   // passe 32 : UPPER_CREST_W (8 colonnes) et les épaisseurs de marge adoptées
    for (const k of adopted) expect((RefMod as Record<string, number>)[k]).toBeCloseTo(med[k], 3);
    expect(Object.keys(RefMod).sort()).toEqual(adopted.sort());   // rien d'orphelin : tout ce qui est généré est adopté
  });
  it('les valeurs adoptées reposent sur au moins 5 mesures indépendantes ; les autres sont documentées comme non branchées', () => {
    for (const k of j.aggregate.adopted) expect(j.aggregate.n[k]).toBeGreaterThanOrEqual(5);
    expect(j.aggregate.note).toMatch(/LOWER_FOLD_STEP_W/); expect(j.aggregate.adopted).not.toContain('LOWER_FOLD_STEP_W'); expect(j.aggregate.n.LOWER_FOLD_STEP_W).toBeLessThan(5);   // passe 32 : 1 seule mesure, à tout seuil de proéminence
  });
  it('plis de compression : le 1er pli inférieur est à ≈ LOWER_FOLD_FIRST_W × w du bord libre, le pas supérieur vaut UPPER_FOLD_STEP_W × w', () => {
    const e = plain((x) => { x.lids.compression = { upper: 0.5, lower: 0.5, follow: 0 }; }); const p = parsed(e); const g = openingGeometry(p.shape, p.canthi);
    const geo = compressionFolds(g, lidCompression(p), { lower: p.lids.lower, creaseHeight: p.lids.crease.height });
    const mid = geo.lowerFolds[0]![Math.floor(geo.lowerFolds[0]!.length / 2)]!; const fr = lowerFrame(g, 0.5);
    const d = ((mid.x - fr.pos.x) * fr.N.x + (mid.y - fr.pos.y) * fr.N.y) / g.w;
    expect(d).toBeGreaterThanOrEqual(LOWER_FOLD_FIRST_W * 0.9);
    expect(d).toBeLessThan(LOWER_FOLD_FIRST_W * 1.6);   // borne haute : le bourrelet peut pousser le pli, jamais le doubler
    expect(upperFoldStepH(g) * g.h / g.w).toBeCloseTo(RefMod.UPPER_FOLD_STEP_W, 6);
  });
});

describe('marge orbitaire osseuse (periocular.orbit.margin)', () => {
  const off = render(withMargin(0));
  it('margin 0 : SVG identique à l’orbite sans la feuille (octet pour octet) ; absente du schéma = 0', () => {
    const noKey = plain((e) => { delete e.periocular.orbit.margin; });
    expect(render(noKey).svg).toBe(off.svg);
    expect(off.svg).not.toContain('-mrg-');
  });
  it('pixels : elle agit au-dessus du pli ET sous le bourrelet, jamais dans l’ouverture', () => {
    const on = render(withMargin(0.8)); const d = changed(off.px, on.px); expect(d.length).toBeGreaterThan(300);
    const p = parsed(withMargin(0.8)); const g = openingGeometry(p.shape, p.canthi); const poly = openingPolygon(g, 48).map((q: Vec) => ({ x: q.x + CX, y: q.y + CY }));
    expect(d.filter(([x, y]) => pointInPolygon({ x, y }, poly)).length).toBe(0);
    const midY = CY + (g.pi.y + g.po.y) / 2; const above = d.filter(([, y]) => y < midY).length; const below = d.filter(([, y]) => y > midY).length;
    expect(above).toBeGreaterThan(80); expect(below).toBeGreaterThan(80);
  });
  it('monotone : 0,3 < 0,6 < 1 changent de plus en plus de pixels', () => {
    const n = [0.3, 0.6, 1].map((m) => changed(off.px, render(withMargin(m)).px, 3).length);
    expect(n[0]).toBeLessThan(n[1]!); expect(n[1]).toBeLessThan(n[2]!);
  });
  it('fini plat : inerte (aucun octet de plus) ; périoculaire visibility 0 : inerte', () => {
    const flat = (m: number): any => plain((e) => { e.finish = 'flat'; e.periocular.orbit.margin = m; });
    expect(render(flat(0.9)).svg).toBe(render(flat(0)).svg);
    expect(render(plain((e) => { e.periocular.visibility = 0; e.periocular.orbit.margin = 0.9; })).svg).toBe(render(plain((e) => { e.periocular.visibility = 0; })).svg);
  });
  it('géométrie : la crête tombe sur la crête MESURÉE (±3 % de w) ; l’arcade est plus épaisse au milieu qu’aux canthi', () => {
    const e = plain((x) => { x.lids.crease = { height: 0.15, depth: 0.7 }; x.lids.lower = { bulge: 0.2, crease: null }; x.periocular.orbit.margin = 0.7; }); const p = parsed(e); const g = openingGeometry(p.shape, p.canthi);
    const geo = orbitMargin(g, { creaseHeight: p.lids.crease.height, bulge: effectiveLowerLid(p, g)?.bulgeHeight ?? 0 });
    const far = (b: { outer: Vec[] }, fr: (t: number) => { pos: Vec; N: Vec }): number => Math.max(...b.outer.map((q, i) => { const f = fr(i / (b.outer.length - 1)); return ((q.x - f.pos.x) * f.N.x + (q.y - f.pos.y) * f.N.y) / g.w; }));
    expect(far(geo.lower, (t) => lowerFrame(g, t))).toBeCloseTo(LOWER_CREST_W, 1);
    expect(Math.abs(far(geo.lower, (t) => lowerFrame(g, t)) - LOWER_CREST_W)).toBeLessThan(0.03);
    expect(UPPER_CREST_W).toBeGreaterThan(0.15);
    const th = (i: number): number => Math.hypot(geo.upper.outer[i]!.x - geo.upper.inner[i]!.x, geo.upper.outer[i]!.y - geo.upper.inner[i]!.y);
    expect(th(6)).toBeGreaterThan(2 * th(0)); expect(th(6)).toBeGreaterThan(2 * th(12));
  });
});

describe('vérification de la marge (géométrique, anatomique, style)', () => {
  const run = (e: any) => { const p = parsed(e); const g = openingGeometry(p.shape, p.canthi); const poly = openingPolygon(g, 64); return checkMargin(p, g, poly, undefined, false, 1); };
  const bad = (cs: ReturnType<typeof run>): string[] => cs.filter((c) => !c.ok).map((c) => c.id);
  it('une marge nominale (pli à hauteur humaine) ne signale rien', () => {
    const e = plain((x) => { x.lids.crease = { height: 0.15, depth: 0.7 }; x.lids.lower = { bulge: 0.2, crease: null }; x.periocular.orbit.margin = 0.5; });
    expect(run(e).length).toBeGreaterThan(8); expect(bad(run(e))).toEqual([]);
  });
  it('un pli très haut repousse l’os SANS rien signaler (crête attendue = au-delà du pli) ; une marge caricaturale : plage humaine ; sans volume : orphelin', () => {
    const high = plain((x) => { x.lids.crease = { height: 0.6, depth: 0.7 }; x.periocular.orbit.margin = 0.5; });
    expect(bad(run(high))).toEqual([]);
    const p = parsed(high); const g = openingGeometry(p.shape, p.canthi); expect(expectedCrestW(g, { creaseHeight: 0.6, bulge: 0 }).upper).toBeGreaterThan(UPPER_CREST_W);
    expect(bad(run(plain((x) => { x.periocular.orbit.margin = 0.95; })))).toContain('margin-human-range');
    expect(bad(run(plain((x) => { x.periocular.volume = 0.001; x.periocular.orbit.margin = 0.5; })))).toContain('margin-visible');
  });
  it('sans marge : aucune règle (la couche n’existe pas)', () => { expect(run(withMargin(0)).length).toBe(0); });
});

describe('plancher de lisibilité des plis (render/eye/legibility.ts)', () => {
  it('le trait est relevé à READABLE_STROKE_PX en pixels, jamais amaigri ; null = nominal', () => {
    expect(legibleStroke(0.5, null)).toBe(0.5); expect(legibleStroke(0.5, 0.5) * 0.5).toBeCloseTo(READABLE_STROKE_PX, 6); expect(legibleStroke(5, 1)).toBe(5);
  });
  it('deux traits à moins de 2 px ne se séparent plus ; null = toujours', () => {
    expect(resolvable(1, 1)).toBe(false); expect(resolvable(3, 1)).toBe(true); expect(resolvable(0.01, null)).toBe(true);
  });
  it('à petite échelle les plis restent PRÉSENTS et épaissis (avant : élagués) ; à pleine précision le SVG est celui d’avant', () => {
    const e = plain((x) => { x.lids.compression = { upper: 0.8, lower: 0.8, follow: 0 }; });
    const big = scene(e).svg; const tiny = compileScene({ width: W, height: H, background: SKIN, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: CX, y: CY, scale: 0.25 } }] } as never) as any;
    const w = (s: string): number[] => [...s.matchAll(/id="e-compress-lower-0"[^>]*><path[^>]*stroke-width="([\d.]+)"[^>]*><path[^>]*stroke-width="([\d.]+)"/g)].map((m) => Number(m[2]));
    expect(w(big).length).toBe(1); expect(w(tiny.svg).length).toBe(1);
    expect(w(tiny.svg)[0]! * 0.25).toBeGreaterThanOrEqual(READABLE_STROKE_PX - 0.05);   // sous le pixel nominal, relevé au plancher
  });
});

describe('branchement à generateRandomFace (eyeLidDetail: "auto")', () => {
  it('à l’échelle 1 (œil ≈ 70 px) la compression est allumée sur un visage qui plisse l’œil et la vérification ne signale ni erreur ni orphelin de la famille', () => {
    const g: any = generateRandomFace(7, { id: 'f0', transform: { x: 400, y: 400, scale: 1 }, eyeLidDetail: 'auto', expression: { kind: 'drowsy' as never, intensity: 1 } } as never);
    const eyes = g.objects.filter((o: any) => o.kind === 'eye'); expect(eyes.length).toBe(2);
    for (const e of eyes) {
      expect(e.lids.compression).toBeTruthy(); expect(e.periocular.orbit.margin).toBeGreaterThan(0.29);
      const r: any = verifyEye(EyeSpec.parse({ ...e, id: 'v', transform: e.transform }));
      expect(r.failures.length).toBe(0);
      expect(r.warnings.filter((c: any) => /^(compression|margin|orbit|tension|outer|inner|epicanthus)/.test(c.id)).map((c: any) => c.id)).toEqual([]);
    }
    const r: any = compileScene({ width: 800, height: 800, background: SKIN, objects: g.objects } as never); expect(r.ok).toBe(true); expect(r.svg).toContain('compress-lower');
  });
  it('élagage : à 12 px de large la marge et la compression sont retirées plutôt que rendues en bavure', () => {
    const e0 = plain(); const sc = 12 / e0.shape.width;
    const e = pruneLidDetail({ ...e0, ...lidDetailPatch(3, 'shaded', e0, 12, 0.6) } as never, { transform: { scale: sc, x: 0, y: 0, rotationDeg: 0 } }).eye as any;
    expect(e.lids.compression ?? null).toBeNull(); expect(e.periocular.orbit.margin).toBe(0);
  });
  it('« éteint » inchangé : sans eyeLidDetail, aucun id de marge ni de compression', () => {
    const g: any = generateRandomFace(7, { id: 'f0', transform: { x: 400, y: 400, scale: 1 }, expression: { kind: 'drowsy' as never, intensity: 1 } } as never);
    const r: any = compileScene({ width: 800, height: 800, background: SKIN, objects: g.objects } as never); expect(r.svg).not.toContain('-mrg-');
  });
});

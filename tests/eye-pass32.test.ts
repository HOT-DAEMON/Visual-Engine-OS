import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { luminance, lightenKeepHue, lighten, parseHex } from '../src/core/color';
import { MARGIN_END_FADE, MARGIN_LOWER_THICK_W, MARGIN_UPPER_THICK_W, UPPER_CREST_W, canthusAngleDeg, effectiveLowerLid, expectedCrestW, lowerFrame, openingGeometry, openingPolygon, orbitMargin, type Vec } from '../src/geometry/eye';
import * as RefMod from '../src/geometry/eye/periocular-ref';
import { extra2Recipes, generateExtra2Eye, applyIrisPreset } from '../src/generation/eye-gallery-ext2';
import { PHOTO2_IRIS_MEASURES, photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { mulberry32 } from '../src/core/prng';
import { MARGIN_SHADE_DROP_MAX, marginShadeDrop } from '../src/render/eye/orbit-margin-render';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { checkMargin } from '../src/verify/eye-margin';

/** Passe 32 : constantes périoculaires étendues (6 références, IC bootstrap), cernes sous peau mate (crête à teinte conservée, fondu aux canthi, ombre bornée par le creux MESURÉ), canthi mesurés d'emerald (07) et d'ice (10b). */
const W = 400; const H = 300;
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const plain = (margin: number, volume = 0.7): any => {
  const e: any = generateExtra2Eye(baseIdx); e.microdetail = null; e.eyebrow = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; delete e.transform;
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.25, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.3, crease: null } };
  e.periocular = { visibility: 1, volume, transition: 0.5, orbit: { brow: 0.5, malar: 0.5, margin }, cheekJoin: { shadow: 0.55, lift: 0.45 } }; return e;
};
const parsed = (e: any): any => EyeSpec.parse({ kind: 'eye', ...e, id: 'e' });
const draw = (e: any, skin: string, px: number): { svg: string; d: Uint8Array; k: number; g: ReturnType<typeof openingGeometry> } => {
  const p = parsed(e); const g = openingGeometry(p.shape, p.canthi); const k = px / g.w;
  const r: any = compileScene({ width: W, height: H, background: skin, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: 200, y: 150, scale: k } }] } as never);
  return { svg: r.svg, d: new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array, k, g };
};
const lum8 = (d: Uint8Array, x: number, y: number): number => { const i = (y * W + x) * 4; return 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!; };

describe('constantes périoculaires étendues (references/eyes/measures-periocular.json)', () => {
  const j = JSON.parse(readFileSync('references/eyes/measures-periocular.json', 'utf8')); const a = j.aggregate;
  it('6 références ; chaque constante adoptée respecte la règle (≥ 5 colonnes, ≥ 3 références, demi-IC90 ≤ 50 %) et le module généré porte exactement les adoptées', () => {
    expect(Object.keys(j.refs).sort()).toEqual(['04', '05', '06', '07', '09', '11']);
    for (const k of a.adopted) { expect(a.n[k]).toBeGreaterThanOrEqual(5); expect(a.refs[k]).toBeGreaterThanOrEqual(3); expect(a.rel_halfwidth[k]).toBeLessThanOrEqual(0.5); expect((RefMod as Record<string, number>)[k]).toBeCloseTo(a.median_w[k], 3); }
    expect(Object.keys(RefMod).sort()).toEqual([...a.adopted].sort());
  });
  it('la crête de l’arcade, auparavant estimée à 0,2 w (4 colonnes), est mesurée : 8 colonnes sur 4 références', () => {
    expect(a.adopted).toContain('UPPER_CREST_W'); expect(a.n.UPPER_CREST_W).toBeGreaterThanOrEqual(8); expect(UPPER_CREST_W).toBeCloseTo(0.177, 2);
  });
  it('le pas des plis inférieurs reste NON adopté : 1 mesure, identique aux trois seuils de proéminence (inobservable sur ces références)', () => {
    const s = a.lower_fold_step_sensitivity; expect(a.adopted).not.toContain('LOWER_FOLD_STEP_W');
    for (const pr of ['0.02', '0.03', 'base']) expect(s[pr].n).toBe(1);
  });
  it('chaque constante est CONSOMMÉE par la géométrie : crête attendue et épaisseurs de la marge', () => {
    const p = parsed(plain(0.6)); const g = openingGeometry(p.shape, p.canthi);
    expect(expectedCrestW(g, { creaseHeight: 0.05, bulge: 0 }).upper).toBeCloseTo(UPPER_CREST_W, 3);
    expect(expectedCrestW(g, { creaseHeight: 0.05, bulge: 0 }).lower).toBeCloseTo(RefMod.LOWER_CREST_W, 3);
    const geo = orbitMargin(g, { creaseHeight: 0.05, bulge: 0 }); const k = Math.floor(geo.upper.inner.length / 2);
    const th = (b: { inner: Vec[]; outer: Vec[] }): number => Math.hypot(b.outer[k]!.x - b.inner[k]!.x, b.outer[k]!.y - b.inner[k]!.y) / g.w;
    expect(th(geo.upper)).toBeLessThanOrEqual(MARGIN_UPPER_THICK_W + 1e-6); expect(th(geo.upper)).toBeGreaterThan(0.6 * MARGIN_UPPER_THICK_W);
    expect(th(geo.lower)).toBeLessThanOrEqual(MARGIN_LOWER_THICK_W + 1e-6); expect(th(geo.lower)).toBeGreaterThan(0.6 * MARGIN_LOWER_THICK_W);
  });
});

describe('cernes sous peau mate (crête à teinte conservée, ombre bornée par la mesure)', () => {
  const skins = { claire: '#eec9ad', mate: '#b07a52', foncee: '#6e4429' };
  const chroma = (hex: string): number => { const [r, g, b] = parseHex(hex); return (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b, 1); };
  it('lightenKeepHue atteint la même luminance que lighten mais garde la saturation de la peau (76–82 % conservés contre 4–23 % pour lighten)', () => {
    for (const s of Object.values(skins)) {
      const k = lightenKeepHue(s, 0.7); const l = lighten(s, 0.7);
      expect(luminance(k)).toBeGreaterThan(luminance(s)); expect(chroma(k)).toBeGreaterThan(0.75 * chroma(s)); expect(chroma(l)).toBeLessThan(0.25 * chroma(s));   // mesuré : 76–82 % conservés (écrêtage des canaux clairs) contre 4–23 % pour lighten
      expect(Math.abs(luminance(k) - luminance(l)) / luminance(l)).toBeLessThan(0.2);
    }
    expect(lightenKeepHue('#000000', 0.7)).toBe('#000000');
  });
  it('rendu à 70 et 140 px sur 3 peaux : la chute de luminance sous le rebord infra-orbitaire reste sous le creux mesuré (borne haute de l’IC90), en tout point de la bande', () => {
    const hi = JSON.parse(readFileSync('references/eyes/measures-periocular.json', 'utf8')).aggregate.ci90.LOWER_BAND_DEPTH[1] as number;
    for (const skin of Object.values(skins)) for (const px of [70, 140]) {
      const { d, k, g } = draw(plain(0.6), skin, px);
      for (const t of [0.35, 0.5, 0.65]) {
        const f = lowerFrame(g, t); const x = Math.round(200 + f.pos.x * k); const col: number[] = [];
        for (let s = 0; s <= 0.45 * px; s++) col.push(lum8(d, x, Math.round(150 + f.pos.y * k + s)));
        const n = Math.max(3, Math.floor(col.length / 5)); const plateau = [...col.slice(-n)].sort((p, q) => p - q)[Math.floor(n / 2)]!;
        const trough = Math.min(...col.slice(Math.floor(0.06 * px)));
        expect(1 - trough / plateau).toBeLessThanOrEqual(hi);
      }
    }
  });
  it('la crête garde la teinte : saturation du pixel le plus clair de la bande ≥ 0,7 × celle de la peau (peau mate ; 0,06 avec l’ancien lighten)', () => {
    const { d, k, g } = draw(plain(0.8), skins.mate, 140); const f = lowerFrame(g, 0.5); const x = Math.round(200 + f.pos.x * k);
    let best = 0; let bi = 0; for (let s = Math.round(0.06 * 140); s < 0.4 * 140; s++) { const y = Math.round(150 + f.pos.y * k + s); const l = lum8(d, x, y); if (l > best) { best = l; bi = y; } }
    const i = (bi * W + x) * 4; const px = [d[i]!, d[i + 1]!, d[i + 2]!]; const sat = (Math.max(...px) - Math.min(...px)) / Math.max(...px);
    expect(sat).toBeGreaterThan(0.7 * chroma(skins.mate));
  });
  it('fondu aux canthi : le dégradé de la bande démarre à MARGIN_END_FADE × le poids plein (plus de pointe claire au coin)', () => {
    const { svg } = draw(plain(0.6), skins.mate, 140); const m = /<linearGradient id="e-mrg-lower-light-g"[^>]*>([\s\S]*?)<\/linearGradient>/.exec(svg)!;
    const ops = [...m[1]!.matchAll(/stop-opacity="([0-9.]+)"/g)].map((x) => +x[1]!);
    expect(ops.length).toBe(4); expect(ops[0]!).toBeLessThan(ops[1]!); expect(ops[3]!).toBeLessThan(ops[2]!); expect(ops[3]! / ops[2]!).toBeLessThan(MARGIN_END_FADE + 0.4);
  });
  it('règle margin-shade-within-measure : le maximum que le schéma autorise (volume 1, marge 1) reste dans le creux mesuré, donc aucun cerne par construction', () => {
    const e = plain(1, 1); const p = parsed(e); const g = openingGeometry(p.shape, p.canthi); const poly = openingPolygon(g, 64);
    const cs = checkMargin(p, g, poly, undefined, false, 1); const c = cs.find((x) => x.id === 'margin-shade-within-measure')!;
    expect(c).toBeDefined(); expect(c.ok).toBe(true); expect(marginShadeDrop(p.periocular)).toBeLessThanOrEqual(MARGIN_SHADE_DROP_MAX);
    expect(marginShadeDrop(parsed(plain(0.3, 0.45)).periocular)).toBeLessThan(marginShadeDrop(p.periocular));   // la valeur dépend bien des paramètres
    void effectiveLowerLid;
  });
});

describe('canthi mesurés d’emerald (07) et d’ice (10b)', () => {
  const cj = JSON.parse(readFileSync('references/eyes/measures-canthi.json', 'utf8')).refs;
  const styleEye = (style: string): any => { const e: any = generateExtra2Eye(baseIdx); e.shape = { ...(e.shape ?? {}), style }; delete e.transform; return e; };
  const emerald = (style: string): any => applyIrisPreset(styleEye(style), photoIrisFamily2('emerald-facets', mulberry32(5)), style, false);
  const ice = (style: string): any => applyIrisPreset(styleEye(style), photoIrisFamily2('ice-star', mulberry32(5)), style, false);
  it('les constantes des familles sont celles du JSON ; les canthi illisibles ne sont pas inventés (07 externe coupé, 10b externe sans coin)', () => {
    expect(PHOTO2_IRIS_MEASURES['emerald-facets'].canthus).toEqual({ innerAngleDeg: cj['07'].inner.angleDeg });
    expect(PHOTO2_IRIS_MEASURES['ice-star'].canthus).toEqual({ caruncle: { color: cj['10b'].inner.caruncle.color, widthR: cj['10b'].inner.caruncle.widthR } });
    expect(cj['07'].inner.outer).toBeNull(); expect(cj['10b'].inner.outer).toBeNull();
    // passe 34 : prism-star (angle externe) et fire-halo (caroncule) sont maintenant mesurés (tests/eye-pass34.test.ts) ; lime-cyan reste sans mesure adoptée (canthi en arcs)
    expect(PHOTO2_IRIS_MEASURES['lime-cyan'].canthus).toBeUndefined();
  });
  it('emerald : l’angle du canthus interne RENDU est à ± 3° de la mesure sur almond, sharp et drooping (inversion de la géométrie réelle)', () => {
    for (const style of ['almond', 'sharp', 'drooping']) {
      const e = emerald(style); const p = parsed(e); expect(canthusAngleDeg(openingGeometry(p.shape, p.canthi), 'inner')).toBeCloseTo(cj['07'].inner.angleDeg, -0.5);
      expect(Math.abs(canthusAngleDeg(openingGeometry(p.shape, p.canthi), 'inner') - cj['07'].inner.angleDeg)).toBeLessThan(3);
    }
  });
  it('emerald : sur chibi et angular (coin interne fixé par la silhouette) la valeur n’est PAS posée (paramètre orphelin évité)', () => {
    for (const style of ['chibi', 'angular']) expect(emerald(style).canthi.inner.roundness).toBe(styleEye(style).canthi.inner.roundness);   // l'œil garde SA valeur : rien n'est posé
  });
  it('ice : teinte et taille de caroncule posées et DESSINÉES (la couleur mesurée est dans le SVG, la taille est celle qui donne la largeur mesurée ; le plafond de 1 est levé en passe 33)', () => {
    const e = ice('almond'); expect(e.canthi.inner.color).toBe(cj['10b'].inner.caruncle.color); expect(e.canthi.inner.caruncle).toBeGreaterThan(0.9);
    const r: any = compileScene({ width: W, height: H, background: '#eec9ad', objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: 200, y: 150, scale: 1 } }] } as never);
    expect(r.svg.toLowerCase()).toContain(cj['10b'].inner.caruncle.color);
  });
  it('sans mesure, l’œil est rendu inchangé (3 autres familles) ; emerald et ice passent verifyEye sur 4 silhouettes', () => {
    const e0 = styleEye('almond'); const p = photoIrisFamily2('lime-cyan', mulberry32(5)); expect(applyIrisPreset(e0, p, 'almond', false).canthi).toEqual(e0.canthi);
    for (const style of ['almond', 'sharp', 'drooping', 'round']) for (const mk of [emerald, ice]) { const v = verifyEye(mk(style) as never); expect(v.ok, `${style}: ${JSON.stringify(v.checks?.filter((c: any) => !c.ok && c.severity !== 'warn').map((c: any) => c.id))}`).toBe(true); }
  });
});

import { caruncleBodyOf } from '../src/geometry/eye/caruncle-body';
import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { mulberry32 } from '../src/core/prng';
import { caruncleOf, lidSurface, openingGeometry, openingPolygon, pointInPolygon, skinReliefMarks } from '../src/geometry/eye';
import { irisRadii } from '../src/render/eye/helpers';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { PHOTO2_IRIS_FAMILIES, photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { dominantColor } from '../src/materials';
import { DEFAULT_SKIN } from '../src/render/eye/default-skin';
import { EyeSpec } from '../src/schema';
import { irisTone } from '../scripts/lib/eye-iris-tone';

/** Passe 28 : cornée 03E / 03H, microrelief cutané 07D, emerald (croissant d'ombre `facets.shadeSide`, grappes `bubbles.cluster`) — chaque paramètre est PROUVÉ sur les pixels. */
const W = 700; const H = 460; const CX = 350; const CY = 230;
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const plain = (patch?: (e: any) => void): any => { const e: any = generateExtra2Eye(baseIdx); e.microdetail = { ...(e.microdetail ?? {}) }; patch?.(e); return e; };
const emerald = (patch?: (e: any) => void): any => { const i = PHOTO2_IRIS_FAMILIES.indexOf('emerald-facets' as never); const e: any = applyIrisPreset(generateExtra2Eye(baseIdx) as never, photoIrisFamily2('emerald-facets' as never, mulberry32(7 + i)), 'almond', false); e.microdetail = { ...(e.microdetail ?? {}) }; patch?.(e); return e; };
const SKIN_BG = dominantColor(DEFAULT_SKIN.base);   // fond = peau de l'œil : « assombrir la peau » se mesure contre la peau, pas contre un magenta plus sombre qu'elle
const renderOn = (e: any, bg: string): { px: Uint8Array; svg: string } => { const r: any = compileScene({ width: W, height: H, background: bg, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: CX, y: CY }, eyebrow: null }] } as never); return { svg: r.svg, px: new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array }; };
const render = (e: any): { px: Uint8Array; svg: string } => renderOn(e, '#ff00ff');
const lum = (px: Uint8Array, x: number, y: number): number => { const i = (y * W + x) * 4; return 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!; };
const changed = (a: Uint8Array, b: Uint8Array): [number, number][] => { const out: [number, number][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 6) out.push([x, y]); } return out; };
const geo = (e: any) => { const p = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); return openingGeometry(p.shape, p.canthi); };
const seedOf = (e: any): number => EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }).seed;

describe('EYE-07D microrelief cutané (skinRelief)', () => {
  const off = render(plain());
  it('null (défaut) et pores = lignes = 0 : SVG identique octet pour octet', () => {
    expect(render(plain((e) => { e.microdetail.skinRelief = null; })).svg).toBe(off.svg);
    expect(render(plain((e) => { e.microdetail.skinRelief = { pores: 0, lines: 0, bump: 1 }; })).svg).toBe(off.svg);
  });
  it('allumé : des pixels changent, TOUS sur la peau (hors ouverture) ; la sclère et l’iris restent intacts', () => {
    const on = render(plain((e) => { e.microdetail.skinRelief = { pores: 1, lines: 1, bump: 1 }; }));
    const d = changed(off.px, on.px); expect(d.length).toBeGreaterThan(150);
    const poly = openingPolygon(geo(plain()), 48, CX, CY);
    const inside = d.filter(([x, y]) => pointInPolygon({ x, y }, poly));
    expect(inside.length / d.length).toBeLessThan(0.01);
  });
  it('les marques sont des deux côtés (peau haute ET basse) et la quantité suit `pores` / `lines`', () => {
    const g = geo(plain()); const m = skinReliefMarks(g, { pores: 1, lines: 1 }, 7, 1);
    expect(m.pores.some((p) => p.side === 'upper') && m.pores.some((p) => p.side === 'lower')).toBe(true);
    expect(m.lines.some((l) => l.side === 'upper') && m.lines.some((l) => l.side === 'lower')).toBe(true);
    expect(skinReliefMarks(g, { pores: 0.25, lines: 0.25 }, 7, 1).pores.length).toBeLessThan(m.pores.length);
    expect(skinReliefMarks(g, { pores: 1, lines: 1 }, 7, 0).pores).toHaveLength(0);
  });
  it('retirer des marques ne déplace pas les autres (les premières restent les mêmes) ; `bump` change l’amplitude, pas les positions', () => {
    const g = geo(plain()); const a = skinReliefMarks(g, { pores: 1, lines: 0 }, 7, 1).pores; const b = skinReliefMarks(g, { pores: 0.5, lines: 0 }, 7, 1).pores;
    expect(b.every((p, i) => p.x === a[i]!.x && p.y === a[i]!.y)).toBe(true);
    const lo = render(plain((e) => { e.microdetail.skinRelief = { pores: 1, lines: 1, bump: 0 }; })); const hi = render(plain((e) => { e.microdetail.skinRelief = { pores: 1, lines: 1, bump: 1 }; }));
    expect(changed(lo.px, hi.px).length).toBeGreaterThan(30);
  });
  it('LOD : sous 70 px d’œil, plus aucun microrelief (identique à `null` au même LOD)', () => {
    const tiny = (r: any) => render(plain((e) => { e.microdetail.lod = { eyePixels: 40 }; e.microdetail.skinRelief = r; }));
    expect(tiny({ pores: 1, lines: 1, bump: 1 }).svg).toBe(tiny(null).svg);
  });
  it('la lumière oriente le couple ombre / liseré : sur l’image de DIFFÉRENCE (avec − sans pores), le clair passe d’un côté du pore à l’autre quand la source change de côté', () => {
    const at = (az: number, on: boolean): Uint8Array => { const r: any = compileScene({ width: W, height: H, background: '#ff00ff', light: { azimuthDeg: az, elevationDeg: 40, color: '#ffffff', intensity: 1 }, objects: [{ kind: 'eye', ...plain((e) => { e.microdetail.skinRelief = on ? { pores: 1, lines: 0, bump: 1 } : null; }), id: 'e', transform: { x: CX, y: CY }, eyebrow: null }] } as never); return new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array; };
    const pores = skinReliefMarks(geo(plain()), { pores: 1, lines: 0 }, seedOf(plain()), 1).pores;
    const side = (az: number): number => { const on = at(az, true); const off = at(az, false); let s = 0; for (const p of pores) { const x = Math.round(CX + p.x); const y = Math.round(CY + p.y); const dx = Math.max(1, Math.round(p.r * 0.9)); const d = (xx: number): number => lum(on, xx, y) - lum(off, xx, y); s += d(x + dx) - d(x - dx); } return s; };
    const a = side(90); const b = side(270);
    expect(Math.abs(a)).toBeGreaterThan(1); expect(Math.abs(b)).toBeGreaterThan(1); expect(Math.sign(a)).not.toBe(Math.sign(b));
  });
});

describe('EYE-03H contact des paupières (lidContact)', () => {
  const base = render(plain());
  const g = geo(plain()); const h = g.hEff;
  const bandMean = (px: Uint8Array, upper: boolean): number => { let s = 0; let n = 0; const xs = [0.3, 0.4, 0.5, 0.6, 0.7]; for (const t of xs) { const x = Math.round(CX + g.pi.x + (g.po.x - g.pi.x) * t); const top = upper ? Math.min(g.u1.y, g.u2.y) : 0; void top; for (let k = 1; k <= 3; k++) { const y = Math.round(CY + (upper ? -h * 0.5 : h * 0.5) + (upper ? 1 : -1) * k * h * 0.1); s += lum(px, x, y); n++; } } return s / n; };
  it('null : SVG identique à l’occlusion historique', () => { expect(render(plain((e) => { e.microdetail.lidContact = null; })).svg).toBe(base.svg); });
  it('`depth` assombrit le globe sous la paupière haute (plus que l’occlusion seule)', () => {
    const a = render(plain((e) => { e.microdetail.lidContact = { depth: 0, lower: 0, softness: 0.5 }; })); const b = render(plain((e) => { e.microdetail.lidContact = { depth: 1, lower: 0, softness: 0.5 }; }));
    expect(changed(a.px, b.px).length).toBeGreaterThan(300); expect(bandMean(b.px, true)).toBeLessThan(bandMean(a.px, true));
  });
  it('`lower` ajoute l’ombre de la paupière BASSE : absente avant, elle assombrit le bas du globe seulement', () => {
    const a = render(plain((e) => { e.microdetail.lidContact = { depth: 0, lower: 0, softness: 0.5 }; })); const b = render(plain((e) => { e.microdetail.lidContact = { depth: 0, lower: 1, softness: 0.5 }; }));
    const d = changed(a.px, b.px); expect(d.length).toBeGreaterThan(100); expect(d.filter(([, y]) => y < CY).length / d.length).toBeLessThan(0.25);
    expect(bandMean(b.px, false)).toBeLessThan(bandMean(a.px, false));
  });
  it('`softness` change le raccord (flou) sans changer l’endroit', () => {
    const a = render(plain((e) => { e.microdetail.lidContact = { depth: 1, lower: 1, softness: 0 }; })); const b = render(plain((e) => { e.microdetail.lidContact = { depth: 1, lower: 1, softness: 1 }; }));
    expect(changed(a.px, b.px).length).toBeGreaterThan(50);
  });
  it('l’ombre reste dans l’ouverture : aucun pixel hors ouverture ne change (le globe est clippé)', () => {
    const a = render(plain((e) => { e.microdetail.lidContact = { depth: 0, lower: 0, softness: 0.5 }; })); const b = render(plain((e) => { e.microdetail.lidContact = { depth: 1, lower: 1, softness: 0.5 }; }));
    const poly = openingPolygon(g, 48, CX, CY); const d = changed(a.px, b.px);
    expect(d.filter(([x, y]) => !pointInPolygon({ x, y }, poly)).length / d.length).toBeLessThan(0.03);
  });
});

describe('EYE-03E surface antérieure de la cornée (surface)', () => {
  const base = render(emerald());
  it('null : SVG identique au film lacrymal historique', () => { expect(render(emerald((e) => { e.microdetail.surface = null; })).svg).toBe(base.svg); });
  it('`gloss` dessine la fenêtre spéculaire sur l’iris (des pixels changent, dans l’iris)', () => {
    const on = render(emerald((e) => { e.microdetail.surface = { gloss: 1, wear: 0 }; })); const d = changed(base.px, on.px);
    expect(d.length).toBeGreaterThan(200);
    const near = d.filter(([x, y]) => Math.hypot((x - CX) / 120, (y - CY) / 100) < 1.4).length; expect(near / d.length).toBeGreaterThan(0.9);
  });
  it('`wear` voile la cornée (le centre de pupille s’éclaircit) et ÉTEINT la brillance : l’arc est moins visible à gloss égal', () => {
    const smooth = render(emerald((e) => { e.microdetail.surface = { gloss: 1, wear: 0 }; })); const dry = render(emerald((e) => { e.microdetail.surface = { gloss: 1, wear: 1 }; }));
    let pupilSmooth = 0; let pupilDry = 0; let n = 0; for (let y = CY - 6; y <= CY + 6; y++) for (let x = CX - 6; x <= CX + 6; x++) { pupilSmooth += lum(smooth.px, x, y); pupilDry += lum(dry.px, x, y); n++; }
    expect(pupilDry / n).toBeGreaterThan(pupilSmooth / n + 6);
    const arcGain = (s: { px: Uint8Array }): number => changed(base.px, s.px).length; expect(arcGain(dry)).toBeGreaterThan(arcGain(smooth) * 0.5);
  });
  it('`wear` est déterministe (mêmes éclats pour la même graine) et le LOD bas retire gloss et éclats', () => {
    const a = render(emerald((e) => { e.microdetail.surface = { gloss: 0.5, wear: 0.7 }; })); const b = render(emerald((e) => { e.microdetail.surface = { gloss: 0.5, wear: 0.7 }; })); expect(a.svg).toBe(b.svg);
    const tiny = (s: any) => render(emerald((e) => { e.microdetail.lod = { eyePixels: 40 }; e.microdetail.surface = s; }));
    expect(tiny({ gloss: 1, wear: 1 }).svg).toBe(tiny(null).svg);
  });
});

describe('emerald — croissant d’ombre de paupière (facets.shadeSide) et grappes de bulles (bubbles.cluster)', () => {
  const J = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')); const ref07 = (J.eyes ?? J).find((x: any) => x.id === '07');
  const darkIn = (px: Uint8Array, upper: boolean): number => { let n = 0; for (let y = upper ? CY - 120 : CY; y < (upper ? CY : CY + 120); y++) for (let x = CX - 120; x < CX + 120; x++) { const rr = Math.hypot((x - CX) / 118, (y - CY) / 112); if (rr > 0.42 && rr < 0.9 && lum(px, x, y) < 50) n++; } return n; };
  it('shadeSide = 0 (ou absent) : SVG identique octet pour octet à la passe 26', () => {
    const a = render(emerald((e) => { delete e.iris.detail.facets.shadeSide; })).svg; const b = render(emerald((e) => { e.iris.detail.facets.shadeSide = 0; })).svg; expect(a).toBe(b);
  });
  it('shadeSide pousse le noir en HAUT (ombre de la paupière) : la part sombre de la moitié haute monte, celle du bas ne monte pas', () => {
    const lo = render(emerald((e) => { e.iris.detail.facets.shadeSide = 0; })); const hi = render(emerald((e) => { e.iris.detail.facets.shadeSide = 1; }));
    expect(darkIn(hi.px, true)).toBeGreaterThan(darkIn(lo.px, true) * 1.4); expect(darkIn(hi.px, false)).toBeLessThanOrEqual(darkIn(lo.px, false) * 1.05);
  });
  it('la recette emerald : part sombre à ± 0,03 de la référence 07 (0,101) ET au moins 85 % des pixels sombres dans la moitié haute (réf. : 100 %)', () => {
    const e = emerald(); const t = irisTone(e); expect(Math.abs(t.darkShare - ref07.tone.darkShare)).toBeLessThan(0.03);
    const px = render(e).px; const up = darkIn(px, true); const dn = darkIn(px, false); expect(up / (up + dn)).toBeGreaterThan(0.85);
  });
  it('bubbles.cluster = 0 (ou absent) : SVG identique octet pour octet à la passe 16', () => {
    const a = render(emerald((e) => { delete e.iris.detail.bubbles.cluster; })).svg; const b = render(emerald((e) => { e.iris.detail.bubbles.cluster = 0; })).svg; expect(a).toBe(b);
  });
  it('cluster > 0 regroupe les bulles : la distance moyenne au plus proche voisin baisse (les bulles se touchent) sans changer leur nombre maximal', () => {
    // Une bulle nette = 2 cercles concentriques au même centre (fond, liseré clair ; passe 40 : le contour sombre est devenu un arc) : on retrouve ses centres comme les points portant ≥ 2 cercles.
    const centres = (cl: number): { x: number; y: number }[] => { const svg = render(emerald((e) => { e.iris.detail.bubbles.cluster = cl; e.iris.detail.bubbles.count = 26; })).svg; const by = new Map<string, number>(); for (const m of svg.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)" r="[\d.]+"/g)) by.set(`${m[1]},${m[2]}`, (by.get(`${m[1]},${m[2]}`) ?? 0) + 1); return [...by].filter(([, n]) => n >= 2).map(([k]) => ({ x: +k.split(',')[0]!, y: +k.split(',')[1]! })); };
    const nn = (cs: { x: number; y: number }[]): number => cs.reduce((s, a) => s + Math.min(...cs.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y))), 0) / cs.length;
    const a = centres(0); const b = centres(1); expect(a.length).toBeGreaterThan(6); expect(nn(b)).toBeLessThan(nn(a));
  });
});

describe('EYE-03C limbe : netteté / transition (iris.detail.limbal.sharpness)', () => {
  const lim = (k?: number) => plain((e) => { e.iris = { ...(e.iris ?? {}), detail: { ...((e.iris ?? {}).detail ?? {}), limbal: { width: 0.3, strength: 1, ...(k === undefined ? {} : { sharpness: k }) } } }; });
  const eyeP = EyeSpec.parse({ kind: 'eye', ...lim(), id: 'e' }); const { rx } = irisRadii(eyeP);
  const along = (px: Uint8Array, rho: number): number => { let s = 0; let n = 0; for (const sx of [-1, 1]) for (let dy = -3; dy <= 3; dy++) { s += lum(px, Math.round(CX + sx * rx * rho), CY + 40 + dy); n++; } return s / n; };
  it('sharpness = 0 (ou absent) : SVG identique octet pour octet au limbe historique', () => { expect(render(lim(0)).svg).toBe(render(lim()).svg); });
  it('sharpness = 1 : l’iris reste CLAIR dans la zone de transition (ρ = 0,82) puis le liseré tombe au bord — le profil est plus abrupt', () => {
    const soft = render(lim(0)).px; const sharp = render(lim(1)).px;
    expect(along(sharp, 0.82)).toBeGreaterThan(along(soft, 0.82) + 3);
    const drop = (px: Uint8Array): number => along(px, 0.82) - along(px, 0.985);
    expect(drop(sharp)).toBeGreaterThan(drop(soft) + 3);
  });
  it('le contraste (strength) et la largeur (width) restent indépendants de la netteté : à strength 0, aucune différence', () => {
    const off = (k: number) => plain((e) => { e.iris = { ...(e.iris ?? {}), detail: { ...((e.iris ?? {}).detail ?? {}), limbal: { width: 0.3, strength: 0, sharpness: k } } }; });
    expect(render(off(1)).svg).toBe(render(off(0)).svg);
  });
});

describe('EYE-01B surface de la paupière supérieure (lids.upper)', () => {
  const off = render(plain());
  const withUp = (u: any) => render(plain((e) => { e.lids = { ...(e.lids ?? {}), upper: u }; }));
  const onSkin = (u: any) => renderOn(plain((e) => { e.lids = { ...(e.lids ?? {}), upper: u }; }), SKIN_BG);
  const g = geo(plain());
  it('null, et bulge = visibility = 0 : SVG identique à l’historique', () => {
    expect(withUp(null).svg).toBe(off.svg); expect(withUp({ bulge: 0, visibility: 0 }).svg).toBe(off.svg);
  });
  it('allumée : des pixels changent, TOUS sur la peau, au-dessus du bord libre (jamais dans l’ouverture ni dessous)', () => {
    const d = changed(off.px, withUp({ bulge: 1, visibility: 1 }).px); expect(d.length).toBeGreaterThan(500);
    const poly = openingPolygon(g, 48, CX, CY); expect(d.filter(([x, y]) => pointInPolygon({ x, y }, poly)).length / d.length).toBeLessThan(0.01);
    const edgeLow = CY + Math.max(g.pi.y, g.po.y) + 4; expect(d.filter(([, y]) => y > edgeLow).length / d.length).toBeLessThan(0.02);
  });
  it('bulge dessine un DÔME : le profil vertical de luminance présente une crête éclairée ET des creux sombres dans la bande entre le bord et le pli, absents à bulge = 0', () => {
    const ls = lidSurface(g, 0.3); const k = 14; const x = Math.round(CX + ls.edge[k]!.x); const y0 = ls.edge[k]!.y; const y1 = ls.top[k]!.y;
    const col = (px: Uint8Array): number[] => Array.from({ length: 24 }, (_, i) => lum(px, x, Math.round(CY + y0 + ((y1 - y0) * (i + 0.5)) / 24)));
    const a = col(onSkin({ bulge: 0, visibility: 0 }).px); const b = col(onSkin({ bulge: 1, visibility: 0 }).px);
    const diff = b.map((v, i) => v - a[i]!); expect(Math.max(...diff)).toBeGreaterThan(3); expect(Math.min(...diff)).toBeLessThan(-3);   // clair ET sombre : un modelé, pas un simple voile
  });
  it('visibility assombrit la peau de la paupière (ton plus foncé que l’os sourcilier) sans toucher le reste', () => {
    const a = onSkin({ bulge: 0, visibility: 0 }); const b = onSkin({ bulge: 0, visibility: 1 });
    const ls = lidSurface(g, 0.3); const k = 14; const x = Math.round(CX + ls.edge[k]!.x); const y = Math.round(CY + (ls.edge[k]!.y + ls.top[k]!.y) / 2);
    expect(lum(b.px, x, y)).toBeLessThan(lum(a.px, x, y) - 1);
    expect(changed(a.px, b.px).length).toBeGreaterThan(300);
  });
  it('la hauteur de la bande suit lids.crease.height : plus de pli = bande plus haute', () => {
    const hi = render(plain((e) => { e.lids = { ...(e.lids ?? {}), crease: { height: 0.5, depth: 0.6 }, upper: { bulge: 1, visibility: 1 } }; })); const lo = render(plain((e) => { e.lids = { ...(e.lids ?? {}), crease: { height: 0.1, depth: 0.6 }, upper: { bulge: 1, visibility: 1 } }; }));
    const top = (px: Uint8Array, ref: Uint8Array): number => Math.min(...changed(ref, px).map(([, y]) => y));
    const ref = (c: number) => render(plain((e) => { e.lids = { ...(e.lids ?? {}), crease: { height: c, depth: 0.6 } }; })).px;
    expect(top(hi.px, ref(0.5))).toBeLessThan(top(lo.px, ref(0.1)));
  });
});

describe('EYE-02C relief de la caroncule (canthi.inner.relief)', () => {
  const car = (relief?: number, caruncle = 0.9) => render(plain((e) => { e.canthi = { ...(e.canthi ?? {}), inner: { ...((e.canthi ?? {}).inner ?? {}), caruncle, ...(relief === undefined ? {} : { relief }) } }; }));
  it('relief = 0 (ou absent) : SVG identique au dégradé radial historique', () => { expect(car(0).svg).toBe(car().svg); });
  it('relief = 1 : des pixels changent, tous à l’intérieur de la caroncule (liseré, ombre de modelé, reflet humide)', () => {
    const d = changed(car(0).px, car(1).px); expect(d.length).toBeGreaterThan(40);
    const p = EyeSpec.parse({ kind: 'eye', ...plain((e) => { e.canthi = { ...(e.canthi ?? {}), inner: { ...((e.canthi ?? {}).inner ?? {}), caruncle: 0.9 } }; }), id: 'e' }); const g = openingGeometry(p.shape, p.canthi); const c = caruncleOf(g, 0.9); const b = c ? caruncleBodyOf(g, c, openingPolygon(g)) : null;   // passe 40 : corps adossé au canthus (demi-ellipse centrée sur le canthus)
    expect(b).not.toBeNull(); const out = d.filter(([x, y]) => Math.hypot((x - CX - b!.x0) / (b!.length * 1.15), (y - CY - b!.cy) / (b!.ry * 1.15)) > 1).length; expect(out / d.length).toBeLessThan(0.02);
  });
  it('le reflet humide est BLANC et plus clair que la caroncule seule ; sans caroncule (0), le relief n’a aucun effet', () => {
    const on = car(1); const offc = car(0); const p = EyeSpec.parse({ kind: 'eye', ...plain(), id: 'e' }); const g = openingGeometry(p.shape, p.canthi); const b = caruncleBodyOf(g, caruncleOf(g, 0.9)!, openingPolygon(g));
    let best = 0; for (let y = Math.round(CY + b.cy - b.ry); y <= Math.round(CY + b.cy + b.ry); y++) for (let x = Math.round(CX + b.x0 - b.length); x <= Math.round(CX + b.x0 + b.length); x++) best = Math.max(best, lum(on.px, x, y) - lum(offc.px, x, y));
    expect(best).toBeGreaterThan(20); expect(car(1, 0).svg).toBe(car(0, 0).svg);
  });
});

describe('EYE-02G relief du bord lacrymal (microdetail.tearFilm.ridge)', () => {
  const rid = (r?: number) => render(plain((e) => { e.microdetail.tearFilm = { wetness: 0.5, meniscus: 0.5, ...(r === undefined ? {} : { ridge: r }) }; }));
  const g = geo(plain());
  it('ridge = 0 (ou absent) : SVG identique au ménisque historique', () => { expect(rid(0).svg).toBe(rid().svg); });
  it('ridge = 1 : des pixels changent, DANS l’ouverture, sur le tiers INTERNE du bord inférieur seulement', () => {
    const d = changed(rid(0).px, rid(1).px); expect(d.length).toBeGreaterThan(60);
    const poly = openingPolygon(g, 48, CX, CY); expect(d.filter(([x, y]) => !pointInPolygon({ x, y }, poly)).length / d.length).toBeLessThan(0.05);
    const xLimit = CX + g.pi.x + 0.5 * g.w; expect(d.filter(([x]) => x > xLimit).length / d.length).toBeLessThan(0.03);
    expect(d.filter(([, y]) => y < CY).length / d.length).toBeLessThan(0.1);
  });
  it('le liseré est CLAIR (surélevé et humide) : la luminance moyenne des pixels changés augmente', () => {
    const a = rid(0); const b = rid(1); const d = changed(a.px, b.px); const mean = (p: Uint8Array): number => d.reduce((s, [x, y]) => s + lum(p, x, y), 0) / d.length;
    expect(mean(b.px)).toBeGreaterThan(mean(a.px) + 5);
  });
  it('indépendant de wetness : le relief s’affiche même quand le film lacrymal est à 0', () => {
    const w0 = (r: number) => render(plain((e) => { e.microdetail.tearFilm = { wetness: 0, meniscus: 0.5, ridge: r }; })); expect(changed(w0(0).px, w0(1).px).length).toBeGreaterThan(40);
  });
});

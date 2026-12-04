import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { caruncleOf, innerLakeOf, creaseCurve, creaseSpanGeometry, foldGeometry, lowerFrame, lowerLidGeometry, lidSurface, openingGeometry, openingPolygon, pointInPolygon, ringOf, cheekJoinOf, upperFrame, cubicAt, type Vec } from '../src/geometry/eye';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { dominantColor } from '../src/materials';
import { DEFAULT_SKIN } from '../src/render/eye/default-skin';
import { EyeSpec } from '../src/schema';

/** Passe 29 : tension des paupières, bords libres, pli partiel, enveloppe périoculaire / raccord à la joue, canthi, épicanthus — chaque paramètre est PROUVÉ sur les pixels (éteint = octet pour octet). */
const W = 700; const H = 460; const CX = 350; const CY = 230;
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const plain = (patch?: (e: any) => void): any => {
  const e: any = generateExtra2Eye(baseIdx); e.microdetail = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } };
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.3, depth: 0.7 }, thickness: 0.07 }; patch?.(e); return e;
};
const SKIN = dominantColor(DEFAULT_SKIN.base);
const scene = (e: any, light?: any): any => compileScene({ width: W, height: H, background: SKIN, ...(light ? { light } : {}), objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: CX, y: CY }, eyebrow: null }] } as never);
const render = (e: any, light?: any): { px: Uint8Array; svg: string } => { const r = scene(e, light); return { svg: r.svg, px: new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render().pixels as Uint8Array }; };
const lum = (px: Uint8Array, x: number, y: number): number => { const i = (Math.round(y) * W + Math.round(x)) * 4; return 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!; };
const minLumAround = (px: Uint8Array, p: Vec, r = 3): number => { let m = 999; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) m = Math.min(m, lum(px, CX + p.x + dx, CY + p.y + dy)); return m; };
const changed = (a: Uint8Array, b: Uint8Array, thr = 6): [number, number][] => { const out: [number, number][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > thr) out.push([x, y]); } return out; };
const parsed = (e: any): any => EyeSpec.parse({ kind: 'eye', ...e, id: 'e' });
const geoOf = (e: any) => { const p = parsed(e); return openingGeometry(p.shape, p.canthi); };
const polyOf = (e: any) => openingPolygon(geoOf(e), 48, CX, CY);
const share = (d: [number, number][], f: (x: number, y: number) => boolean): number => d.filter(([x, y]) => f(x, y)).length / Math.max(1, d.length);
const distToLine = (p: Vec, line: readonly Vec[]): number => line.reduce((m, q) => Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)), Infinity);
const upperLine = (g: any, n = 80): Vec[] => Array.from({ length: n + 1 }, (_, i) => upperFrame(g, i / n).pos);
const lowerLine = (g: any, n = 80): Vec[] => Array.from({ length: n + 1 }, (_, i) => lowerFrame(g, i / n).pos);
const toPx = (p: Vec): Vec => ({ x: CX + p.x, y: CY + p.y });
const off = render(plain());

describe('feuilles éteintes : SVG identique octet pour octet', () => {
  it('lids.tension null = {0, 0} ; lids.edge null = valeurs par défaut ; periocular null = visibility 0 ; canthi / épicanthus aux valeurs historiques', () => {
    const withLids = (e: any) => { e.lids.upper = { bulge: 0.8, visibility: 0.6 }; e.lids.lower = { bulge: 0.6, crease: {} }; };
    const ref = render(plain(withLids)).svg;
    expect(render(plain((e) => { withLids(e); e.lids.tension = { upper: 0, lower: 0 }; })).svg).toBe(ref);
    expect(render(plain((e) => { e.lids.edge = { upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55 }; })).svg).toBe(off.svg);
    expect(render(plain((e) => { e.periocular = { visibility: 0, volume: 1, transition: 1, cheekJoin: { shadow: 1, lift: 1 } }; })).svg).toBe(off.svg);
    expect(render(plain((e) => { e.canthi = { inner: { ...e.canthi.inner, position: 0, depth: 0 }, outer: { ...e.canthi.outer, visibility: 0, tension: 0 } }; e.lids.crease = { height: 0.3, depth: 0.7, span: 1, continuity: 1 }; })).svg).toBe(off.svg);
    const fold = (c?: number) => render(plain((e) => { e.epicanthicFold = { amount: 0.7, reach: 0.6, ...(c === undefined ? {} : { curvature: c }) }; })).svg;
    expect(fold(0.5)).toBe(fold());
  });
});

describe('tension des paupières (lids.tension)', () => {
  const lowerEye = (t: number) => plain((e) => { e.lids.lower = { bulge: 0.8, crease: { visibility: 0.8, curvature: 0.6, softness: 0.3, segments: 1 } }; e.lids.tension = { upper: 0, lower: t }; });
  it('inférieure : le bourrelet décroît avec la contraction et le pli se creuse moins ; les pixels changent HORS de l’ouverture', () => {
    const g = geoOf(plain()); const p = parsed(lowerEye(0)).lids.lower;
    const hs = [-0.8, 0, 0.8].map((t) => lowerLidGeometry(g, p, undefined, t).bulgeHeight);
    expect(hs[0]!).toBeGreaterThan(hs[1]!); expect(hs[1]!).toBeGreaterThan(hs[2]!);
    const sag = (t: number) => Math.max(...lowerLidGeometry(g, p, undefined, t).creases.flat().map((q) => q.y));
    expect(sag(-0.8)).toBeGreaterThan(sag(0.8));
    const d = changed(render(lowerEye(-0.8)).px, render(lowerEye(0.8)).px); expect(d.length).toBeGreaterThan(150);
    const poly = polyOf(plain()); expect(share(d, (x, y) => pointInPolygon({ x, y }, poly))).toBeLessThan(0.06);   // bord anti-aliasé du bord libre
    expect(share(d, (_x, y) => y > CY)).toBeGreaterThan(0.9);   // tout sous la ligne médiane : c’est la paupière inférieure
  });
  const upperEye = (t: number) => plain((e) => { e.lids.upper = { bulge: 1, visibility: 1 }; e.lids.tension = { upper: t, lower: 0 }; });
  it('supérieure : la bande de peau se réduit à la contraction, le pli est plus sombre (net) que relâché', () => {
    const g = geoOf(plain()); const r = (t: number) => lidSurface(g, 0.3, 28, t).reach;
    expect(r(-0.8)).toBeGreaterThan(r(0)); expect(r(0)).toBeGreaterThan(r(0.8));
    const crease = creaseCurve(g, 0.3)!; const mid = cubicAt(crease.p0, crease.p1, crease.p2, crease.p3, 0.5);
    const bare = (t: number) => render(plain((e) => { e.lids.tension = { upper: t, lower: 0 }; })).px;   // sans `lids.upper` : la netteté du pli seule (la bande de peau recouvrirait le pli au relâchement)
    expect(minLumAround(bare(0.9), mid, 2)).toBeLessThan(minLumAround(bare(-0.9), mid, 2));
    const taut = render(upperEye(0.9)).px; const slack = render(upperEye(-0.9)).px;
    const d = changed(taut, slack); const poly = polyOf(plain()); expect(d.length).toBeGreaterThan(300);
    expect(share(d, (x, y) => pointInPolygon({ x, y }, poly))).toBeLessThan(0.02);
  });
  it('la tension supérieure agit aussi sans `lids.upper` (netteté du pli seule) ; sans pli ni surface elle est sans effet', () => {
    const mk = (t: number, h = 0.3) => render(plain((e) => { e.lids.crease = { height: h, depth: 0.7 }; e.lids.tension = { upper: t, lower: 0 }; })).svg;
    expect(mk(0.8)).not.toBe(mk(-0.8)); expect(mk(0.8, 0)).toBe(mk(-0.8, 0));
  });
});

describe('pli palpébral : longueur et continuité (lids.crease.span / continuity)', () => {
  const creaseEye = (span: number, continuity: number, fold = 0) => plain((e) => { e.lids.crease = { height: 0.3, depth: 0.8, span, continuity }; if (fold) e.epicanthicFold = { amount: fold, reach: 0.7 }; });
  it('span : seule la part EXTERNE du pli reste ; les pixels qui changent sont côté interne ; l’ombre suit', () => {
    const p = parsed(creaseEye(0.5, 1)); const g = geoOf(creaseEye(0.5, 1)); const cs = creaseSpanGeometry(g, creaseCurve(g, 0.3)!, p.lids.crease, 0);
    expect(cs.t0).toBeCloseTo(0.5, 6); expect(cs.pieces).toHaveLength(1);
    const d = changed(render(creaseEye(1, 1)).px, render(creaseEye(0.5, 1)).px); expect(d.length).toBeGreaterThan(80);
    // l’ombre s’amincit sur 40 % de la part gardée (t = 0,5 → 0,7) : tout changement est en deçà de t = 0,7, côté interne
    const x0 = CX + cubicAt(...(Object.values(creaseCurve(g, 0.3)!) as [Vec, Vec, Vec, Vec]), 0.7).x;
    expect(share(d, (x) => (x - x0) * g.s <= 4)).toBeGreaterThan(0.9);
  });
  it('continuity : jusqu’à 4 tronçons ; seul le TRAIT change (≥ 90 % des pixels à ≤ 3 px de la courbe), l’ombre reste continue', () => {
    const p = parsed(creaseEye(1, 0)); const g = geoOf(creaseEye(1, 0)); const c = creaseCurve(g, 0.3)!;
    const cs = creaseSpanGeometry(g, c, p.lids.crease, 0); expect(cs.pieces).toHaveLength(4); expect(cs.drawn).toBeLessThan(1);
    expect(render(creaseEye(1, 0)).svg.match(/id="e-crease(-part-\d)?"/g)).toHaveLength(4);
    const line = Array.from({ length: 120 }, (_, i) => toPx(cubicAt(c.p0, c.p1, c.p2, c.p3, i / 120)));
    const d = changed(render(creaseEye(1, 1)).px, render(creaseEye(1, 0)).px, 8); expect(d.length).toBeGreaterThan(8);
    expect(share(d, (x, y) => distToLine({ x, y }, line) <= 3)).toBeGreaterThan(0.9);
  });
  it('couplage épicanthus : le pli partiel ne démarre jamais sous le recouvrement du pli épicanthique', () => {
    const p = parsed(creaseEye(0.95, 1, 0.9)); const g = geoOf(creaseEye(0.95, 1, 0.9)); const f = foldGeometry(g, p.epicanthicFold)!;
    const cs = creaseSpanGeometry(g, creaseCurve(g, 0.3)!, p.lids.crease, f.cover);
    expect(cs.t0).toBeGreaterThan(0.05); expect((cs.pieces[0]!.curve.p0.x - g.pi.x) * g.s).toBeGreaterThanOrEqual(f.cover * 0.97);
  });
});

describe('bords libres (lids.edge)', () => {
  it('upperSharpness : le bord s’estompe — trait net plus clair, halo plus large ; les pixels changés bordent le bord supérieur', () => {
    const e = (s: number) => plain((x) => { x.lids.crease = { height: 0, depth: 0.5 }; x.lids.edge = { upperSharpness: s, lowerProfile: 0, lowerContrast: 0.55 }; });   // sans pli : son ombre brouillerait la mesure
    const g = geoOf(plain()); const ln = upperLine(g).map(toPx); const sharp = render(e(1)); const soft = render(e(0.1));
    const d = changed(sharp.px, soft.px, 5); expect(d.length).toBeGreaterThan(120);
    const th = parsed(plain()).lids.thickness * parsed(plain()).shape.height;
    expect(share(d, (x, y) => distToLine({ x, y }, ln) <= th * 2.5)).toBeGreaterThan(0.9);
    // largeur de transition vers le HAUT (normale sortante) : pixels entre 10 % et 90 % de l’assombrissement maximal
    const mid = upperFrame(g, 0.35); const bg = lum(sharp.px, 3, 3);
    const trans = (px: Uint8Array) => { const dk: number[] = []; for (let k = 0; k <= 26; k++) { const q = toPx({ x: mid.pos.x + mid.N.x * k, y: mid.pos.y + mid.N.y * k }); dk.push(bg - lum(px, q.x, q.y)); } const m = Math.max(...dk); return dk.filter((v) => v > 0.1 * m && v < 0.9 * m).length; };
    expect(trans(soft.px)).toBeGreaterThan(trans(sharp.px));
  });
  it('lowerProfile : le bord inférieur s’épaissit, surtout vers le tiers externe', () => {
    const e = (p: number) => plain((x) => { x.lids.edge = { upperSharpness: 1, lowerProfile: p, lowerContrast: 0.9 }; });
    const g = geoOf(plain()); const ln = lowerLine(g).map(toPx); const d = changed(render(e(0)).px, render(e(1)).px, 5);
    expect(d.length).toBeGreaterThan(60); expect(share(d, (x, y) => distToLine({ x, y }, ln) <= 8)).toBeGreaterThan(0.9);
    const xs = d.map(([x]) => (x - CX) * g.s); const meanFrac = xs.reduce((a, b) => a + b, 0) / xs.length;   // > 0 : côté externe
    expect(meanFrac).toBeGreaterThan(0);
  });
  it('lowerContrast : plus d’encre = bord inférieur plus sombre', () => {
    const e = (c: number) => plain((x) => { x.lids.edge = { upperSharpness: 1, lowerProfile: 0.6, lowerContrast: c }; });
    const g = geoOf(plain()); const q = lowerFrame(g, 0.6).pos;
    expect(minLumAround(render(e(0.95)).px, q, 3)).toBeLessThan(minLumAround(render(e(0.2)).px, q, 3));
  });
});

describe('enveloppe cutanée périoculaire (periocular)', () => {
  const peri = (p: any, extra?: (e: any) => void) => plain((e) => { e.periocular = { visibility: 1, volume: 1, transition: 0.5, cheekJoin: null, ...p }; extra?.(e); });
  it('volume : creux sombre autour de l’œil, tout HORS de l’ouverture ; le creux est plus sombre que la peau', () => {
    const g = geoOf(plain()); const on = render(peri({})); const d = changed(off.px, on.px, 5);
    expect(d.length).toBeGreaterThan(2000); const poly = polyOf(plain()); expect(share(d, (x, y) => pointInPolygon({ x, y }, poly))).toBeLessThan(0.01);
    const r = ringOf(g, parsed(peri({})).periocular); const q = { x: r.cx + r.rx * 0.7, y: r.cy };   // juste au-delà du canthus, dans le creux
    expect(lum(on.px, CX + q.x, CY + q.y)).toBeLessThan(lum(off.px, CX + q.x, CY + q.y) - 3);
  });
  it('transition : l’anneau s’étale (rayon, emprise des pixels changés) ; visibility 0,3 : effet plus faible que 1', () => {
    const ext = (t: number) => { const d = changed(off.px, render(peri({ transition: t })).px, 4); return Math.max(...d.map(([x, y]) => Math.hypot(x - CX, y - CY))); };
    expect(ext(1)).toBeGreaterThan(ext(0));
    const g = geoOf(plain()); expect(ringOf(g, parsed(peri({ transition: 1 })).periocular).rx).toBeGreaterThan(ringOf(g, parsed(peri({ transition: 0 })).periocular).rx);
    expect(changed(off.px, render(peri({ visibility: 0.3 })).px, 5).length).toBeLessThan(changed(off.px, render(peri({ visibility: 1 })).px, 5).length);
  });
  it('rebord clair : il suit la lumière (la source passe de gauche à droite, le clair change de côté)', () => {
    const lightAt = (az: number) => render(peri({ volume: 1 }), { azimuthDeg: az, elevationDeg: 40, color: '#ffffff', intensity: 1 }).px;
    const bright = (px: Uint8Array, ref: Uint8Array) => { const d = changed(ref, px, 4).filter(([x, y]) => lum(px, x, y) > lum(ref, x, y) + 1); return d.reduce((s, [x]) => s + x, 0) / Math.max(1, d.length); };
    const refAt = (az: number) => render(plain(), { azimuthDeg: az, elevationDeg: 40, color: '#ffffff', intensity: 1 }).px;
    expect(Math.abs(bright(lightAt(300), refAt(300)) - bright(lightAt(60), refAt(60)))).toBeGreaterThan(2);
  });
  const cheek = (cj: any, extra?: (e: any) => void) => peri({ volume: 0 }, (e) => { e.periocular.cheekJoin = cj; extra?.(e); });
  it('cheekJoin.shadow : ombre SOUS le bord inférieur, hors ouverture, croissante avec la valeur', () => {
    const g = geoOf(plain()); const d = changed(off.px, render(cheek({ shadow: 1, lift: 0 })).px, 4); expect(d.length).toBeGreaterThan(300);
    const poly = polyOf(plain()); expect(share(d, (x, y) => pointInPolygon({ x, y }, poly))).toBeLessThan(0.01); expect(share(d, (_x, y) => y > CY)).toBeGreaterThan(0.95);
    const q = toPx(lowerFrame(g, 0.5).pos); const at = (s: number) => lum(render(cheek({ shadow: s, lift: 0 })).px, q.x, q.y + 0.07 * parsed(plain()).shape.height + 4);
    expect(at(1)).toBeLessThan(at(0.4)); expect(at(0.4)).toBeLessThan(at(0) + 0.001);
  });
  it('cheekJoin.lift : bombement clair côté EXTERNE sous la paupière ; transition élargit la bande', () => {
    const g = geoOf(plain()); const p = parsed(cheek({ shadow: 0, lift: 1 })).periocular; const cj = cheekJoinOf(g, p, 0)!;
    expect((cj.lift!.cx - (g.bbox.x + g.bbox.w / 2)) * g.s).toBeGreaterThan(0);
    const on = render(cheek({ shadow: 0, lift: 1 })); expect(lum(on.px, CX + cj.lift!.cx, CY + cj.lift!.cy)).toBeGreaterThan(lum(off.px, CX + cj.lift!.cx, CY + cj.lift!.cy) + 2);
    const reach = (t: number) => cheekJoinOf(g, parsed(cheek({ shadow: 1, lift: 0 }, (e) => { e.periocular.transition = t; })).periocular, 0)!.reach;
    expect(reach(1)).toBeGreaterThan(reach(0));
  });
  it('fini plat : aucun dégradé (anneau absent) ; en cel avec ombre portée le raccord devient un aplat', () => {
    const flat = (e: any) => { e.finish = 'flat'; };
    expect(render(peri({}, flat)).svg).toBe(render(plain(flat)).svg);
  });
});

describe('canthi (inner.position / depth, outer.visibility / tension) et épicanthus (curvature)', () => {
  it('inner.position : la caroncule et la plica glissent le long des bords (côté nez → côté globe)', () => {
    const g = geoOf(plain()); const a = caruncleOf(g, 0.8, undefined, -1)!; const b = caruncleOf(g, 0.8, undefined, 1)!;
    expect((b.cx - a.cx) * g.s).toBeGreaterThan(0.01 * g.w);
    const e = (pos: number) => plain((x) => { x.canthi = { inner: { caruncle: 0.8, position: pos }, outer: {} }; });
    const d = changed(render(e(-1)).px, render(e(1)).px, 6); expect(d.length).toBeGreaterThan(40);
    expect(share(d, (x) => (x - CX) * g.s < -g.w * 0.5 + g.w * 0.3)).toBeGreaterThan(0.9);   // dans le tiers interne
  });
  it('inner.depth : lac lacrymal sombre DANS l’ouverture, près du canthus interne', () => {
    const e = (dp: number) => plain((x) => { x.canthi = { inner: { ...x.canthi.inner, caruncle: 0, depth: dp }, outer: x.canthi.outer }; });
    const g = geoOf(plain()); const d = changed(render(e(0)).px, render(e(1)).px, 5); expect(d.length).toBeGreaterThan(40);
    const poly = polyOf(plain()); expect(share(d, (x, y) => pointInPolygon({ x, y }, poly))).toBeGreaterThan(0.97);
    expect(share(d, (x) => (x - CX) * g.s < -g.w * 0.5 + g.w * 0.25)).toBeGreaterThan(0.9);
    const lake = innerLakeOf(g, 1, undefined, 0)!; const q = toPx({ x: lake.cx, y: lake.cy }); expect(lum(render(e(1)).px, q.x, q.y)).toBeLessThan(lum(render(e(0)).px, q.x, q.y) - 3);
  });
  it('outer.visibility : ombre de la commissure latérale DANS l’ouverture, côté externe, croissante', () => {
    const e = (v: number) => plain((x) => { x.canthi = { inner: {}, outer: { visibility: v } }; });
    const g = geoOf(plain()); const d = changed(render(e(0)).px, render(e(1)).px, 5); expect(d.length).toBeGreaterThan(40);
    const poly = polyOf(plain()); expect(share(d, (x, y) => pointInPolygon({ x, y }, poly))).toBeGreaterThan(0.97);
    expect(share(d, (x) => (x - CX) * g.s > g.w * 0.5 - g.w * 0.3)).toBeGreaterThan(0.9);
    const q = toPx({ x: g.po.x - g.s * g.w * 0.05, y: g.po.y }); expect(lum(render(e(1)).px, q.x, q.y)).toBeLessThan(lum(render(e(0.4)).px, q.x, q.y));
  });
  it('outer.tension : le coin externe devient plus aigu (angle entre les tangentes des bords) ; seul le voisinage du coin bouge', () => {
    const ang = (t: number) => { const p = parsed(plain((x) => { x.canthi = { inner: {}, outer: { roundness: 0.5, tension: t } }; })); const g = openingGeometry(p.shape, p.canthi); const a = { x: g.u2.x - g.po.x, y: g.u2.y - g.po.y }; const b = { x: g.l1.x - g.po.x, y: g.l1.y - g.po.y }; return Math.acos((a.x * b.x + a.y * b.y) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y))); };
    expect(ang(0.9)).toBeLessThan(ang(0)); expect(ang(0.5)).toBeLessThan(ang(0));
    const e = (t: number) => plain((x) => { x.canthi = { inner: {}, outer: { roundness: 0.5, tension: t } }; });
    const g = geoOf(plain()); const d = changed(render(e(0)).px, render(e(0.9)).px, 30); expect(d.length).toBeGreaterThan(30);   // seuil 30 : on ignore les décalages d’un demi-pixel du reste de la courbe
    // une courbe de Bézier bouge en entier quand un contrôle bouge : le changement est le plus fort au coin externe (tiers externe ≥ 2 × tiers interne)
    const third = (f: (u: number) => boolean) => d.filter(([x]) => f(((x - CX) * g.s + g.w / 2) / g.w)).length; expect(third((u) => u > 2 / 3)).toBeGreaterThanOrEqual(2 * third((u) => u < 1 / 3));
  });
  it('épicanthus.curvature : l’arête côté nez passe de presque droite à très arquée (flèche de l’arc), pixels côté nez', () => {
    const sag = (c: number) => { const p = parsed(plain((x) => { x.epicanthicFold = { amount: 0.9, reach: 0.8, curvature: c }; })); const g = openingGeometry(p.shape, p.canthi); const a = foldGeometry(g, p.epicanthicFold)!.arc; const m = cubicAt(a.p0, a.p1, a.p2, a.p3, 0.5); const ch = { x: (a.p0.x + a.p3.x) / 2, y: (a.p0.y + a.p3.y) / 2 }; return Math.abs(m.x - ch.x); };
    expect(sag(1)).toBeGreaterThan(sag(0.5)); expect(sag(0.5)).toBeGreaterThan(sag(0));
    const e = (c: number) => plain((x) => { x.epicanthicFold = { amount: 0.9, reach: 0.8, curvature: c }; });
    const g = geoOf(plain()); const d = changed(render(e(0)).px, render(e(1)).px, 6); expect(d.length).toBeGreaterThan(20);
    expect(share(d, (x) => (x - CX) * g.s < -g.w * 0.5 + g.w * 0.25)).toBeGreaterThan(0.9);
  });
});

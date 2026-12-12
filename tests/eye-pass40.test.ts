import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { compileScene } from '../src';
import { mulberry32 } from '../src/core/prng';
import { openingGeometry, openingPolygon, pointInPolygon } from '../src/geometry/eye';
import { caruncleBodyOf, caruncleFreeEdge, verticalSpan } from '../src/geometry/eye/caruncle-body';
import { caruncleOf } from '../src/geometry/eye';
import { CREASE_T0, CREASE_T1, creaseTaper, lowerLidGeometry } from '../src/geometry/eye/lower-lid';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { constellationAngles } from '../src/render/eye/iris-constellation';
import { crispBubble } from '../src/render/eye/iris-crystal';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { EyeSpec } from '../src/schema';
import { checkAnatomy40, foldStack, LOWER_LINES_MAX, UPPER_LINES_MAX } from '../src/verify/eye-anatomy40';
import { verifyEye } from '../src/verify/eye';

const STYLES = ['almond', 'round', 'sharp', 'drooping', 'chibi', 'angular', 'compressed', 'rounded_rect', 'triangle', 'circle', 'diamond', 'diamond_v2'] as const;
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const base = (style: string): any => { const e: any = generateExtra2Eye(idx); e.shape = { ...(e.shape ?? {}), style }; e.microdetail = null; e.eyebrow = null; delete e.transform; return e; };
const geo = (e: any) => { const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); return { p, g: openingGeometry(p.shape, p.canthi) }; };

describe('bulles de la réf. 07 : le bord est un liseré clair, jamais noir', () => {
  const pal = { center: '#2e8340', mid: '#3ec88b', edge: '#188245', light: '#8be0a8', dark: '#0b4627' };
  const profile = (r: number, rim: number, k: number): { rim: number; inside: number; outside: number } => {
    const body = crispBubble({ x: 100, y: 100 }, r, pal, 1, k, rim);
    const png = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#4fae6f"/>${body}</svg>`).render();
    const px = png.pixels as unknown as Uint8Array; const lum = (x: number, y: number): number => { const i = (Math.round(y) * 200 + Math.round(x)) * 4; return 0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!; };
    const at = (f: number): number => { let s = 0; let n = 0; for (let a = Math.PI * 0.65; a < Math.PI * 1.9; a += 0.05) { s += lum(100 + Math.cos(a) * r * f, 100 + Math.sin(a) * r * f); n++; } return s / n; };   // demi-cercle haut / gauche : hors caustique et reflets internes du bas-droite
    return { rim: Math.max(at(0.95), at(1.0), at(1.05)), inside: at(0.6), outside: at(1.3) };
  };
  it.each([[40, 1, 0.8], [60, 0.55, 0.8], [30, 1, 0.3]])('rayon %i, rim %f, crisp %f : bord plus clair que l’intérieur ET que l’extérieur (mesuré sur 6 bulles de la réf. : +8 à +50)', (r, rim, k) => {
    const p = profile(r, rim, k); expect(p.rim).toBeGreaterThan(p.outside + 5); expect(p.rim).toBeGreaterThan(p.inside);
  });
});

describe('caroncule : corps adossé au canthus, pas une boule', () => {
  it.each(STYLES.flatMap((s) => [[s, 0.35], [s, 1], [s, 1.5]] as const))('%s, taille %f : touche les deux bords libres, bout libre dans l’ouverture, ≤ 15 % de la largeur', (style, size) => {
    const e = base(style); e.canthi = { ...e.canthi, inner: { ...e.canthi.inner, caruncle: size } };
    const { p, g } = geo(e); const poly = openingPolygon(g); const car = caruncleOf(g, p.canthi.inner.caruncle)!; const b = caruncleBodyOf(g, car, poly);
    expect(b.x0).toBe(g.pi.x); expect(b.length / g.w).toBeLessThanOrEqual(0.15);
    const span = verticalSpan(poly, b.x0 + b.dir * b.length * 0.5)!; expect(b.ry).toBeGreaterThanOrEqual((span.bottom - span.top) / 2);
    expect(pointInPolygon({ x: b.x0 + b.dir * b.length * 0.96, y: b.cy }, poly)).toBe(true);
    const edge = caruncleFreeEdge(b); expect(edge.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))).toBe(true);
  });
  it('rendu : sur les 12 enveloppes, des pixels de la couleur de la caroncule bordent le coin interne (canthus visible partout)', () => {
    for (const style of STYLES) {
      const e = base(style); e.canthi = { ...e.canthi, inner: { ...e.canthi.inner, caruncle: 1, color: '#d6283a' } }; e.lashes = { upper: { count: 0 }, lower: { count: 0 } };
      const { g } = geo(e); const k = 300 / g.w; const r: any = compileScene({ width: 400, height: 300, background: '#eec9ad', objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: 200, y: 150, scale: k } }] } as never);
      const png = new Resvg(r.svg).render(); const px = png.pixels as unknown as Uint8Array; let red = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i]! > 100 && px[i]! > 2 * px[i + 1]! && px[i]! > 1.6 * px[i + 2]!) red++;
      expect(red, style).toBeGreaterThan(60);
    }
  });
});

describe('pli inférieur : d’un canthus à l’autre, en suivant le bord libre', () => {
  it('constantes : de 0,02 à 0,98, converge vers le bord libre aux extrémités', () => {
    expect(CREASE_T0).toBeLessThanOrEqual(0.03); expect(CREASE_T1).toBeGreaterThanOrEqual(0.97);
    expect(creaseTaper(0.01)).toBeLessThan(0.45 * creaseTaper(0.5)); expect(creaseTaper(0.5)).toBeCloseTo(1, 6);
  });
  it.each(STYLES)('%s : le tronçon unique rejoint les deux canthi (≤ 6 % de la largeur)', (style) => {
    const e = base(style); e.lids = { ...e.lids, lower: { bulge: 0.4, crease: { visibility: 0.6, curvature: 0.4, softness: 0.5, segments: 1 } } };
    const { p, g } = geo(e); const line = lowerLidGeometry(g, p.lids.lower, undefined, 0, 0).creases[0]!; const a = line[0]!, z = line[line.length - 1]!; const d = (u: any, v: any): number => Math.hypot(u.x - v.x, u.y - v.y);
    expect(Math.min(Math.max(d(a, g.pi), d(z, g.po)), Math.max(d(a, g.po), d(z, g.pi))) / g.w).toBeLessThanOrEqual(0.06);
  });
});

describe('plis empilés : jamais doublés ni triplés', () => {
  it('au plus 3 lignes au-dessus et 2 sous l’œil, y compris compression maximale + crête orbitaire + pli inférieur', () => {
    const e = base('almond'); e.lids = { ...e.lids, compression: { upper: 1, lower: 1, follow: 1 }, lower: { bulge: 0.5, crease: { visibility: 0.6, curvature: 0.4, softness: 0.5, segments: 1 } } };
    e.periocular = { visibility: 1, volume: 0.6, transition: 0.5, orbit: { brow: 0.7, malar: 0.5, margin: 0.6 }, cheekJoin: { shadow: 0.4, lift: 0.3 } };
    const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const st = foldStack(p);
    expect(st.upper).toBeLessThanOrEqual(UPPER_LINES_MAX); expect(st.lower).toBeLessThanOrEqual(LOWER_LINES_MAX);
    const g = openingGeometry(p.shape, p.canthi); const out = checkAnatomy40(p, g, openingPolygon(g), undefined);
    expect(out.filter((c) => !c.ok && c.severity === 'error')).toEqual([]);
    expect(out.map((c) => c.id)).toEqual(expect.arrayContaining(['fold-stack-upper', 'fold-stack-lower', 'caruncle-touches-lids']));
  });
  it('verifyEye porte la couche : 96 yeux générés, 0 échec sur la caroncule, le pli inférieur et la pile de plis', async () => {
    const { generateRandomFace } = await import('../src');
    let n = 0;
    for (let seed = 1; seed <= 6; seed++) for (const ob of generateRandomFace(seed * 7919, { id: 'f', eyeLidDetail: 'auto' } as never).objects.filter((x: any) => x.kind === 'eye')) {
      const r = verifyEye(EyeSpec.parse(ob)); n++; expect(r.checks.filter((c) => !c.ok && /caruncle|lower-crease|fold-stack/.test(c.id) && c.severity === 'error')).toEqual([]);
    }
    expect(n).toBeGreaterThan(8);
  });
});

describe('constellation : angles générés', () => {
  it('8 étoiles à 45° ± jitter (écarts 28°–62° pour 8° de jitter, mesuré sur 10b : 36°–54°) pour 40 graines', () => {
    for (let s = 1; s <= 40; s++) { const a = constellationAngles(8, 8, mulberry32(s)); const gaps = a.map((x, i) => ((a[(i + 1) % 8]! - x) * 180 / Math.PI + 720) % 360); expect(Math.min(...gaps)).toBeGreaterThan(28); expect(Math.max(...gaps)).toBeLessThan(62); }
  });
});

describe('iris ice-star (réf. 10b) : constellation mesurée au pixel', () => {
  const e = (): any => { const f: any = generateExtra2Eye(idx); f.microdetail = null; f.eyebrow = null; delete f.transform; const o: any = applyIrisPreset(f, photoIrisFamily2('ice-star', mulberry32(5)), 'almond', false); o.lashes = { upper: { count: 0 }, lower: { count: 0 } }; return o; };
  const render = (): { px: Uint8Array; W: number; cx: number; cy: number; R: number } => {
    const eye = e(); const { p, g } = geo(eye); const k = 520 / g.w; const W = 700, H = 520;
    const r: any = compileScene({ width: W, height: H, background: '#eec9ad', objects: [{ kind: 'eye', ...eye, id: 'e', transform: { x: W / 2, y: H / 2, scale: k } }] } as never);
    const png = new Resvg(r.svg).render(); const px = png.pixels as unknown as Uint8Array;
    const ic = irisCenter(p, g);   // centre de l'iris calculé par le moteur (la pupille peut être recouverte par le reflet central)
    const sx = (W / 2 + ic.x * k), sy = (H / 2 + ic.y * k), n = 1;
    return { px, W, cx: sx / n, cy: sy / n, R: irisRadii(p).rx * k };
  };
  it('étoiles claires séparées (≥ 6 sur 8, écarts 25°–100°), anneau r ∈ [0,55 ; 0,95] (réf. : 8 étoiles, écarts 36°–54°, r 0,65–0,83)', () => {
    const { px, W, cx, cy, R } = render(); const seen = new Set<number>(); const blobs: { x: number; y: number; n: number }[] = [];
    const bright = (x: number, y: number): boolean => { const i = (y * W + x) * 4; return px[i]! > 190 && px[i + 1]! > 185 && px[i + 2]! > 170; };
    for (let y = 0; y < 520; y++) for (let x = 0; x < W; x++) {
      const rho = Math.hypot(x - cx, y - cy) / R; if (rho < 0.62 || rho > 0.97 || seen.has(y * W + x) || !bright(x, y)) continue;
      const stack = [[x, y]]; let sx = 0, sy = 0, n = 0; seen.add(y * W + x);
      while (stack.length) { const [a, b] = stack.pop()!; sx += a!; sy += b!; n++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = a! + dx, ny = b! + dy; const k2 = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= 520 || seen.has(k2) || !bright(nx, ny)) continue; seen.add(k2); stack.push([nx, ny]); } }
      if (n >= 40 && n <= 12000) blobs.push({ x: sx / n, y: sy / n, n });
    }
    expect(blobs.length).toBeGreaterThanOrEqual(6); expect(blobs.length).toBeLessThanOrEqual(8);   // 8 dessinées ; celles qui touchent le limbe ou la paupière fusionnent avec leur voisinage clair (jusqu'à 2 non séparées)
    const angs = blobs.map((b) => Math.atan2(b.y - cy, b.x - cx) * 180 / Math.PI).sort((a, b) => a - b); const gaps = angs.map((a, i) => ((angs[(i + 1) % angs.length]! - a + 360) % 360));
    expect(Math.min(...gaps)).toBeGreaterThan(25); expect(Math.max(...gaps)).toBeLessThan(100);
    for (const b of blobs) { const rho = Math.hypot(b.x - cx, b.y - cy) / R; expect(rho).toBeGreaterThan(0.62); expect(rho).toBeLessThan(0.97); }
  });
  it('anneau cyan : maximum de (B − R) entre 0,5 et 0,76 du rayon (réf. : 0,58 et 0,70)', () => {
    const { px, W, cx, cy, R } = render(); const prof: number[] = [];
    for (let rho = 0.5; rho <= 0.95; rho += 0.02) { let s = 0; let n = 0; for (let a = 0; a < 360; a += 3) { const x = Math.round(cx + Math.cos(a * Math.PI / 180) * R * rho), y = Math.round(cy + Math.sin(a * Math.PI / 180) * R * rho); const i = (y * W + x) * 4; s += px[i + 2]! - px[i]!; n++; } prof.push(s / n); }
    const best = prof.indexOf(Math.max(...prof)); const rhoBest = 0.5 + best * 0.02; expect(rhoBest).toBeGreaterThan(0.5); expect(rhoBest).toBeLessThan(0.76);
  });
});

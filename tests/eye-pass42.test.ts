import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { openingGeometry, openingSpanAt, microLod, scleraTexture } from '../src/geometry/eye';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { resolveEye } from '../src/render/eye/eye';
import { upperEdgeWidth } from '../src/render/eye/lid-edge-render';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { famEye } from '../scripts/eye-refs/calibrate-atoms-lib';
import { atomMetrics } from '../scripts/lib/eye-iris-atoms';
import { irisRadialLum } from '../scripts/lib/eye-iris-tone';
import { readFileSync } from 'node:fs';

const W = 1000, H = 700;
const raster = (input: Record<string, unknown>, k = 2.2): { px: Uint8ClampedArray; w: number; h: number; cx: number; cy: number; rx: number; ry: number } => {
  const eye = resolveEye(EyeSpec.parse({ ...input, eyebrow: null })); const g = openingGeometry(eye.shape, eye.canthi); const c = irisCenter(eye, g); const { rx, ry } = irisRadii(eye);
  const r: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: k }, ...input, eyebrow: null }] } as never);
  if (!r.ok) throw new Error(r.issues.join('\n'));
  const img = new Resvg(r.svg as string, { fitTo: { mode: 'width', value: W } }).render();
  return { px: img.pixels as unknown as Uint8ClampedArray, w: img.width, h: img.height, cx: W / 2 + c.x * k, cy: H / 2 + c.y * k, rx: rx * k, ry: ry * k };
};
const lum = (p: Uint8ClampedArray, i: number): number => 0.2126 * p[i * 4]! + 0.7152 * p[i * 4 + 1]! + 0.0722 * p[i * 4 + 2]!;
const base = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ kind: 'eye', id: 'e', seed: 7, shape: { style: 'almond' }, lashes: { upper: { count: 0 }, lower: { count: 0 } }, lids: { wing: 0, liner: null }, ...over });

describe('passe 42 : convergence des bords libres au canthus (lids.edge.upperTaper)', () => {
  it('profil : épaisseur pleine au milieu, ≤ 41 % de l’épaisseur à 0,7 aux canthi, symétrique, continu', () => {
    const ws = Array.from({ length: 21 }, (_, i) => upperEdgeWidth(1, 0.7, i / 20));
    expect(ws[10]).toBeCloseTo(1, 6); expect(ws[0]!).toBeLessThanOrEqual(0.41); expect(ws[0]!).toBeCloseTo(ws[20]!, 6);
    for (let i = 0; i < 10; i++) expect(ws[i + 1]!).toBeGreaterThanOrEqual(ws[i]! - 1e-9);
    expect(upperEdgeWidth(1, 0, 0)).toBe(1);   // 0 = trait historique
  });
  it('pixels : l’encre du bord supérieur est plus fine près des canthi avec upperTaper, identique au milieu', () => {
    const ink = (t: number, from: number, to: number): number => {
      const e = base({ lids: { wing: 0, liner: null, edge: { upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55, upperTaper: t } } }); const r = raster(e); const g = openingGeometry(resolveEye(EyeSpec.parse(e)).shape, resolveEye(EyeSpec.parse(e)).canthi);
      let n = 0; const x0 = W / 2 + (g.bbox.x + g.bbox.w * from) * 2.2; const x1 = W / 2 + (g.bbox.x + g.bbox.w * to) * 2.2;
      for (let y = 0; y < r.h; y++) for (let x = Math.round(x0); x < Math.round(x1); x++) if (lum(r.px, y * r.w + x) < 60) n++;
      return n;
    };
    const flatEnd = ink(0, 0.02, 0.12) + ink(0, 0.88, 0.98); const taperEnd = ink(0.7, 0.02, 0.12) + ink(0.7, 0.88, 0.98);
    expect(taperEnd).toBeLessThan(flatEnd * 0.85);
    expect(Math.abs(ink(0.7, 0.4, 0.6) - ink(0, 0.4, 0.6)) / ink(0, 0.4, 0.6)).toBeLessThan(0.03);
  });
  it('vérification : les contrôles de convergence passent à 0,7 ; paramètre orphelin signalé quand l’épaisseur est minuscule', () => {
    const ok = verifyEye(EyeSpec.parse(base({ lids: { wing: 0, liner: null, thickness: 0.06, edge: { upperSharpness: 1, lowerProfile: 0.5, lowerContrast: 0.55, upperTaper: 0.7 } }, transform: { scale: 4 } })));
    expect(ok.checks.filter((c) => !c.ok).map((c) => c.id)).not.toContain('upper-edge-converges'); expect(ok.checks.map((c) => c.id)).toContain('upper-edge-converges');
    const tiny = verifyEye(EyeSpec.parse(base({ lids: { wing: 0, liner: null, thickness: 0.01, edge: { upperSharpness: 1, lowerProfile: 0, lowerContrast: 0.55, upperTaper: 0.7 } }, transform: { scale: 0.3 } })));
    expect(tiny.warnings.map((c) => c.id)).toContain('upper-taper-visible');
  });
});

describe('passe 42 : texture de la sclère (microdetail.scleraTexture)', () => {
  const mk = (st: unknown, extra: Record<string, unknown> = {}): any => base({ microdetail: { vessels: null, chroma: null, tearFilm: null, occlusion: 0, imperfections: 0, scleraTexture: st, ...extra } });
  const ctx = (e: any) => { const eye = resolveEye(EyeSpec.parse(e)); const g = openingGeometry(eye.shape, eye.canthi); const c = irisCenter(eye, g); const { rx, ry } = irisRadii(eye); return { eye, g, c, rx, ry }; };
  it('null = rendu historique : le SVG est identique à l’absence du champ', () => {
    const a: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', ...mk(null) }] } as never); const b: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', ...base({ microdetail: { vessels: null, chroma: null, tearFilm: null, occlusion: 0, imperfections: 0 } }) }] } as never);
    expect(a.svg).toBe(b.svg);
  });
  it('géométrie : tous les grains et toutes les marbrures sont dans l’ouverture et hors de l’iris ; mêmes graines = mêmes marques', () => {
    const { eye, g, c, rx, ry } = ctx(mk({ grain: 0.7, mottling: 0.6 })); const p = eye.microdetail!.scleraTexture!;
    const t = scleraTexture(g, c, rx, ry, p, eye.seed, microLod(null)); const u = scleraTexture(g, c, rx, ry, p, eye.seed, microLod(null));
    expect(t.grain.length).toBeGreaterThan(100); expect(t.mottle.length).toBeGreaterThanOrEqual(4); expect(JSON.stringify(t)).toBe(JSON.stringify(u));
    for (const q of [...t.grain, ...t.mottle]) { const s = openingSpanAt(g, q.x)!; expect(s).not.toBeNull(); expect(q.y).toBeGreaterThan(s.top); expect(q.y).toBeLessThan(s.bottom); expect(Math.hypot((q.x - c.x) / rx, (q.y - c.y) / ry)).toBeGreaterThanOrEqual(1.08 - 1e-9); }
  });
  it('paramètres consommés : plus de grain → plus de points ; plus de marbrure → plus de taches ; LOD 60 px retire le grain et garde les marbrures', () => {
    const n = (grain: number, mottling: number, px: number | null) => { const { eye, g, c, rx, ry } = ctx(mk({ grain, mottling })); return scleraTexture(g, c, rx, ry, eye.microdetail!.scleraTexture!, eye.seed, microLod(px)); };
    expect(n(1, 0.5, null).grain.length).toBeGreaterThan(n(0.25, 0.5, null).grain.length * 2.5);
    expect(n(0.5, 1, null).mottle.length).toBeGreaterThan(n(0.5, 0.1, null).mottle.length);
    expect(n(0.5, 0.5, 60).grain.length).toBe(0); expect(n(0.5, 0.5, 60).mottle.length).toBeGreaterThan(0);
  });
  it('pixels : la texture ne modifie QUE la sclère (0 pixel changé dans l’iris), et en change des centaines', () => {
    const a = raster(mk(null), 3.2); const b = raster(mk({ grain: 0.8, mottling: 0.6 }), 3.2); let inIris = 0, outside = 0;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = y * a.w + x; const d = Math.abs(lum(a.px, i) - lum(b.px, i)); if (d < 0.5) continue; if (Math.hypot((x - a.cx) / a.rx, (y - a.cy) / a.ry) < 1) inIris++; else outside++; }
    expect(inIris).toBe(0); expect(outside).toBeGreaterThan(300);
  });
  it('vérification G/A/S : passe à 0,5 / 0,4 ; la sclère reste blanche (assombrissement ≤ 6 %)', () => {
    const r = verifyEye(EyeSpec.parse(mk({ grain: 0.5, mottling: 0.4 }))); const failed = r.checks.filter((c) => !c.ok).map((c) => c.id); const all = r.checks.map((c) => c.id);
    for (const id of ['sclera-texture-finite', 'sclera-texture-outside-iris', 'sclera-texture-inside-opening', 'sclera-stays-white', 'sclera-grain-visible']) { expect(all).toContain(id); expect(failed).not.toContain(id); }
  });
});

describe('passe 42 : recettes ice-star (10b) et fire-halo (10a) recalées sur les profils radiaux mesurés', () => {
  const A = JSON.parse(readFileSync('references/eyes/measures-iris-atoms.json', 'utf8')).eyes; const P = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes;
  const radial = (id: string): number[] => P.find((e: any) => e.id === id).radial.map((x: any) => x.lum);
  it('ice-star : part sombre des bandes 0,2–0,6 à ± 0,1 de la réf. (nébuleuse noire : 0,27/0,50 avant), centre ≤ 1,9 × la réf. (2,4 × avant : 233 pour 96), limbe ≥ 60 % de la réf. (36 pour 101 avant)', () => {
    const m = atomMetrics(famEye('ice-star')); const ref = A['10b'].darkByBand;
    expect(Math.abs(m.darkByBand[1]!.darkShare - ref[1].darkShare)).toBeLessThanOrEqual(0.1); expect(Math.abs(m.darkByBand[2]!.darkShare - ref[2].darkShare)).toBeLessThanOrEqual(0.1);
    const rl = irisRadialLum(famEye('ice-star') as never); const rr = radial('10b');
    expect(rl[0]!).toBeLessThanOrEqual(rr[0]! * 1.9); expect(rl[11]!).toBeGreaterThanOrEqual(rr[11]! * 0.6);
  }, 60000);
  it('fire-halo : anneau ANISOTROPE (bas / droite jaune-blanc, haut sombre) comme la réf. (p90 250 au bas, 98 en haut)', () => {
    const r = raster(famEye('fire-halo'), 3.2); const sec: number[][] = Array.from({ length: 8 }, () => []);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const nx = (x - r.cx) / r.rx, ny = (y - r.cy) / r.ry; const rho = Math.hypot(nx, ny); if (rho < 0.5 || rho > 0.7) continue; const a = ((Math.atan2(ny, nx) * 180) / Math.PI + 360) % 360; sec[Math.floor(a / 45)]!.push(lum(r.px, y * r.w + x)); }
    const med = (v: number[]): number => [...v].sort((p, q) => p - q)[Math.floor(v.length / 2)]!;
    expect(med(sec[1]!)).toBeGreaterThan(med(sec[6]!) * 2);   // bas (45–90°) contre haut (270–315°)
    expect(Math.max(...sec.map(med))).toBeGreaterThan(150);
  }, 60000);
  it('pupille : la taille effective règle le rayon de la pupille rendue (croissance), l’iris restant fixe', () => {
    const radius = (size: number): number => { const e = base({ pupil: { size } }); const r = raster(e, 3.2); let n = 0; const y = Math.round(r.cy); for (let x = Math.round(r.cx); x < r.w; x++) { if (lum(r.px, y * r.w + x) > 60) break; n++; } return n / r.rx; };
    const a = radius(0.2), b = radius(0.4);
    expect(b / a).toBeGreaterThan(1.7); expect(b / a).toBeLessThan(2.3); expect(a).toBeGreaterThan(0.12);
  });
});

import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { mulberry32 } from '../src/core/prng';
import { placeHighlights } from '../src/geometry/eye';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { PHOTO2_IRIS_FAMILIES, PHOTO2_IRIS_MEASURES, photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { HighlightItem } from '../src/schema/eye-highlights';
import { EyeSpec } from '../src/schema';
import { irisTone } from '../scripts/lib/eye-iris-tone';
import { IRIS_PEAK_SAT_MIN, verifyEyeRender } from '../scripts/lib/verify-eye-render';

/** Passe 11 : vibrance, arc-en-ciel (04), bulles nettes (07), étoiles à six pointes (10b) — chaque paramètre est PROUVÉ sur les pixels, pas seulement présent dans le schéma. */
const J = JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')); const arr: any[] = Array.isArray(J) ? J : (J.eyes ?? Object.values(J));
const ref = (id: string): any => (Array.isArray(J) ? J.find((x: any) => x.id === id) : J[id] ?? arr.find((x) => x.id === id));
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const eyeOf = (f: (typeof PHOTO2_IRIS_FAMILIES)[number], patch?: (e: any) => void): any => { const i = PHOTO2_IRIS_FAMILIES.indexOf(f); const e = applyIrisPreset(generateExtra2Eye(baseIdx) as never, photoIrisFamily2(f, mulberry32(7 + i)), 'almond', false) as any; patch?.(e); return e; };
const render = (e: any): { px: Uint8Array; svg: string } => { const r: any = compileScene({ width: 700, height: 460, background: '#ff00ff', objects: [{ kind: 'eye', id: 'e', transform: { x: 350, y: 230 }, ...e, eyebrow: null }] } as never); return { svg: r.svg as string, px: new Resvg(r.svg as string, { fitTo: { mode: 'width', value: 700 } }).render().pixels as unknown as Uint8Array }; };

describe('vibrance : saturation des pics d’iris (réfs 04 / 07 / 08 / 10)', () => {
  it('chaque famille photo 2 a une vibrance calibrée : pics saturés à ± 0,07 de la mesure (avant : 0,41–0,65 contre 0,72–0,79) ; sans vibrance ils sont plus bas', () => {
    for (const f of PHOTO2_IRIS_FAMILIES) {
      const want = ref(PHOTO2_IRIS_MEASURES[f].ref).tone.satPeaks as number; const got = irisTone(eyeOf(f)).satPeaks; const off = irisTone(eyeOf(f, (e) => { e.iris.vibrance = 0; })).satPeaks;
      expect(Math.abs(got - want), `${f} ${got} vs ${want}`).toBeLessThanOrEqual(0.07); expect(got - off, `${f} : effet`).toBeGreaterThanOrEqual(0.04);
    }
  }, 60000);
  it('vibrance = 0 : aucun filtre émis (rendu historique) ; > 0 : une matrice de saturation explicite (resvg borne type="saturate" à 1)', () => {
    expect(render(eyeOf('lime-cyan', (e) => { e.iris.vibrance = 0; e.iris.lift = 0; })).svg).not.toContain('-vib');   // passe 13 : le filtre `-vib` porte aussi `iris.lift` ; il disparaît quand les deux valent 0
    const s = render(eyeOf('lime-cyan', (e) => { e.iris.vibrance = 0.5; })).svg; expect(s).toContain('-vib'); expect(s).toMatch(/feColorMatrix type="matrix"/); expect(s).not.toMatch(/type="saturate"/);
  });
  it('règle pixel `iris-peak-saturation` : passe pour les 5 familles ; ÉCHOUE si on coupe la vibrance d’un iris qui en demande (contre-exemple : ice-star délavé ; fire-halo tire désormais sa saturation de l’anneau, passe 13)', () => {
    for (const f of PHOTO2_IRIS_FAMILIES) expect(verifyEyeRender(eyeOf(f)).filter((c) => !c.ok).map((c) => c.id), f).toEqual([]);
    const washed = eyeOf('ice-star', (e) => { e.iris.vibrance = 0.02; e.iris.detail.constellation.bloom = '#b0b0b0'; e.iris.detail.constellation.specks = 0; e.iris.detail.arcs.color = '#c8c8c8'; e.iris.layers = e.iris.layers.map((l: any) => ({ ...l, color: '#9a9a9a' })); }); const r = verifyEyeRender(washed).find((c) => c.id === 'iris-peak-saturation'); expect(r?.ok).toBe(false); expect(r!.value).toBeLessThan(IRIS_PEAK_SAT_MIN);
  }, 60000);
});

describe('detail.rainbow (réf. 04) : le spectre est CONSOMMÉ', () => {
  const hues = (px: Uint8Array): number => { const bins = new Array(6).fill(0); let n = 0; for (let y = 170; y < 300; y++) for (let x = 290; x < 410; x++) { const i = (y * 700 + x) * 4; const R = px[i]!, G = px[i + 1]!, B = px[i + 2]!; const mx = Math.max(R, G, B), mn = Math.min(R, G, B); if (mx < 90 || (mx - mn) / mx < 0.45) continue; let h = mx === R ? ((G - B) / (mx - mn)) % 6 : mx === G ? (B - R) / (mx - mn) + 2 : (R - G) / (mx - mn) + 4; h = (h + 6) % 6; bins[Math.floor(h)]++; n++; } return bins.filter((b) => b > Math.max(12, 0.03 * n)).length; };
  it('avec l’arc-en-ciel, ≥ 5 des 6 secteurs de teinte sont représentés dans l’iris ; sans, moins', () => {
    const on = hues(render(eyeOf('prism-star')).px); const off = hues(render(eyeOf('prism-star', (e) => { delete e.iris.detail.rainbow; })).px);
    expect(on).toBeGreaterThanOrEqual(5); expect(off).toBeLessThan(on);
  });
  it('la teinte suit l’angle : rouge→violet, `hueFrom` / `hueTo` inversés inversent l’ordre (le paramètre est lu)', () => {
    const a = render(eyeOf('prism-star')).svg; const b = render(eyeOf('prism-star', (e) => { const r = e.iris.detail.rainbow; e.iris.detail.rainbow = { ...r, hueFrom: r.hueTo, hueTo: r.hueFrom }; })).svg; expect(a).not.toBe(b);
  });
});

describe('bubbles.crisp (réf. 07) : contour sombre net, zone basse seulement', () => {
  it('crisp > 0 modifie les pixels de la moitié BASSE de l’iris et laisse la moitié haute identique ; crisp = 0 : bulles historiques', () => {
    const on = render(eyeOf('emerald-facets')).px; const off = render(eyeOf('emerald-facets', (e) => { e.iris.detail.bubbles.crisp = 0; })).px; let up = 0, low = 0;
    for (let y = 150; y < 310; y++) for (let x = 280; x < 420; x++) { const i = (y * 700 + x) * 4; const d = Math.abs(on[i]! - off[i]!) + Math.abs(on[i + 1]! - off[i + 1]!) + Math.abs(on[i + 2]! - off[i + 2]!); if (y < 215) up += d; else low += d; }
    expect(low).toBeGreaterThan(5000); expect(up).toBeLessThan(low * 0.15);
  });
  it('passe 40 — le contour n’est PLUS sombre (mesuré sur 6 bulles de la réf. 07 : bord plus clair que l’intérieur et l’extérieur) : pas plus de pixels sombres avec crisp, davantage de pixels clairs', () => {
    const count = (px: Uint8Array, dark: boolean): number => { let n = 0; for (let y = 225; y < 300; y++) for (let x = 290; x < 410; x++) { const i = (y * 700 + x) * 4; const L = 0.2126 * px[i]! + 0.7152 * px[i + 1]! + 0.0722 * px[i + 2]!; if (dark ? L < 85 : L > 200) n++; } return n; };
    const on = render(eyeOf('emerald-facets')).px; const off = render(eyeOf('emerald-facets', (e) => { e.iris.detail.bubbles.crisp = 0; })).px;
    expect(count(on, true)).toBeLessThanOrEqual(count(off, true)); expect(count(on, false)).toBeGreaterThan(count(off, false));
  });
});

describe('points (reflets star / sparkle) et étoile à six pointes (réf. 10b)', () => {
  const ctx = { c: { x: 0, y: 0 }, irisRx: 100, irisRy: 100, half: { x: 0, y: 0 }, bbox: { x: -200, y: -200, w: 400, h: 400 } };
  it('le contour a 2 × points sommets ; sans `points` : formes historiques (sparkle 4 pointes = 8 sommets, star 5 = chaikin)', () => {
    const n = (shape: 'sparkle' | 'star', points?: number): number => placeHighlights([HighlightItem.parse({ shape, anchor: 'iris', ...(points ? { points } : {}) })], ctx)[0]!.outline.length;
    expect(n('sparkle')).toBe(8); expect(n('sparkle', 6)).toBe(12); expect(n('sparkle', 3)).toBe(6); expect(n('star')).toBeGreaterThan(0);
    expect(() => HighlightItem.parse({ points: 2 })).toThrow(); expect(() => HighlightItem.parse({ points: 13 })).toThrow();
  });
  it('passe 40 — ice-star : la constellation remplace les six reflets blancs : 8 étoiles sur l’anneau 0,74 (mesuré 0,65–0,83), et chaque composante est visible (la retirer change les pixels)', () => {
    const e = eyeOf('ice-star'); const c = e.iris.detail.constellation; expect(c.count).toBe(8); expect(c.ringRho).toBeGreaterThan(0.65); expect(c.ringRho).toBeLessThan(0.83);
    expect(e.highlights.list.filter((h: any) => h.points === 6)).toHaveLength(0);
    const on = render(e).px; const dif = (b: Uint8Array): number => { let d = 0; for (let y = 150; y < 310; y++) for (let x = 280; x < 420; x++) { const i = (y * 700 + x) * 4; d += Math.abs(on[i]! - b[i]!) + Math.abs(on[i + 1]! - b[i + 1]!) + Math.abs(on[i + 2]! - b[i + 2]!); } return d; };
    for (const k of ['petals', 'spokes', 'specks'] as const) expect(dif(render(eyeOf('ice-star', (x) => { x.iris.detail.constellation[k] = 0; })).px), k).toBeGreaterThan(300);
    expect(dif(render(eyeOf('ice-star', (x) => { x.iris.detail.constellation.centre = 0.3; })).px), 'centre').toBeGreaterThan(300);
    expect(dif(render(eyeOf('ice-star', (x) => { x.iris.detail.constellation.count = 7; })).px), 'count').toBeGreaterThan(500);
  });
  it('la liste de reflets accepte jusqu’à 12 entrées (6 avant)', () => { const item = { shape: 'sparkle', anchor: 'iris' }; expect(() => EyeSpec.parse({ kind: 'eye', id: 'e', highlights: { list: Array(12).fill(item) } })).not.toThrow(); expect(() => EyeSpec.parse({ kind: 'eye', id: 'e', highlights: { list: Array(13).fill(item) } })).toThrow(); });
});

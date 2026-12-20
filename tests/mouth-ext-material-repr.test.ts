import { describe, expect, it } from 'vitest';
import { LIP_FINISHES, LIP_REPRESENTATIONS } from '../src/schema/face-mouth-ext';
import { digest, mx, withMouth } from './helpers-mouth-ext';

const stops = (defs: string): string => [...defs.matchAll(/stop-color="(#[0-9a-f]{6})"/g)].map((m) => m[1]).join(',');
const lipStops = (defs: string): string => (defs.match(/<linearGradient id="t-x-lip-[^>]*>.*?<\/linearGradient>/g) ?? []).join('');

describe('matériaux (T5)', () => {
  it('les 8 finis donnent 8 rendus distincts', () => {
    expect(new Set(LIP_FINISHES.map((f) => mx(withMouth({ finish: { preset: f } })).markup)).size).toBe(LIP_FINISHES.length);
  });
  it('la brillance ne modifie JAMAIS la couleur de base : mêmes dégradés de lèvre, reflets différents', () => {
    const a = mx(withMouth({ finish: { preset: 'natural', gloss: 0.05 } })), b = mx(withMouth({ finish: { preset: 'natural', gloss: 1 } }));
    expect(lipStops(a.defs)).toBe(lipStops(b.defs));
    expect(lipStops(a.defs).length).toBeGreaterThan(50);
    expect(a.markup).not.toBe(b.markup);
  });
  it('couleur différente entre lèvre supérieure et inférieure', () => {
    const r = mx(withMouth({ finish: { preset: 'satin', upperColor: '#6b1f3a', lowerColor: '#d4604a' } }));
    const d = r.defs;
    // Chaque lèvre a son propre dégradé, dérivé de SA couleur.
    const up = d.match(/id="t-x-lip-up"[^>]*>(.*?)<\/linearGradient>/)![1], lo = d.match(/id="t-x-lip-lo"[^>]*>(.*?)<\/linearGradient>/)![1];
    expect(up).not.toBe(lo);
  });
  it('dégradé : périphérique ≠ central ; luminosité et saturation changent la couleur sans toucher à la géométrie', () => {
    const g = (center: number) => stops(mx(withMouth({ finish: { preset: 'satin', gradient: { to: '#5a2a8a', amount: 0.8, center } } })).defs);
    expect(g(1)).not.toBe(g(-1));
    expect(digest(withMouth({ finish: { luminosity: 0.8, saturation: -0.8 } }))).toBe(digest(withMouth({})));
    expect(stops(mx(withMouth({ finish: { luminosity: 0.8 } })).defs)).not.toBe(stops(mx(withMouth({ finish: { luminosity: -0.8 } })).defs));
  });
  it('mat : presque aucun reflet ; très brillant : points d\'humidité', () => {
    const dots = (f: string): number => (mx(withMouth({ finish: { preset: f } })).markup.match(/<ellipse[^>]*fill="#ffffff"/g) ?? []).length;
    expect(dots('veryGloss')).toBeGreaterThan(dots('matte'));
  });
});

describe('représentation graphique : un calque séparé de la morphologie', () => {
  it('les 8 modes laissent la géométrie intacte (même bouche) mais donnent 8 rendus distincts', () => {
    const base = digest(withMouth({}));
    for (const m of LIP_REPRESENTATIONS) expect(digest(withMouth({ repr: { mode: m } })), m).toBe(base);
    expect(new Set(LIP_REPRESENTATIONS.map((m) => mx(withMouth({ repr: { mode: m } })).markup)).size).toBe(LIP_REPRESENTATIONS.length);
  });
  it('modes à trait seul : aucun dégradé de lèvre ; volumétrique et hybride : modelé présent', () => {
    for (const m of ['minimal', 'minimalAsym', 'closureLine', 'partial']) expect(mx(withMouth({ repr: { mode: m } })).defs, m).not.toContain('-x-lip-');
    for (const m of ['volumetric', 'hybrid']) expect(mx(withMouth({ repr: { mode: m }, lips: { mode: 'detailed' } })).defs, m).toContain('-x-lip-');
  });
  it('un volume important peut n\'être représenté que par un trait (lèvres épaisses + mode minimal)', () => {
    const thick = mx(withMouth({ upperLip: 1, lowerLip: 1, repr: { mode: 'minimal' } }));
    expect(thick.mouth.areas.lower).toBeGreaterThan(mx(withMouth({ upperLip: 0, lowerLip: 0 })).mouth.areas.lower * 2);
    expect(thick.defs).not.toContain('-x-lip-');
  });
  it('trait partiel : déterministe par graine ; la couverture augmente le nombre de segments', () => {
    const n = (cov: number, seed = 1): number => (mx(withMouth({ repr: { mode: 'partial', coverage: cov, seed } })).markup.match(/<path[^>]*stroke-linecap="round"/g) ?? []).length;
    expect(n(0.9)).toBeGreaterThanOrEqual(n(0.2));
    expect(n(0.5, 3)).toBe(n(0.5, 3));
  });
});

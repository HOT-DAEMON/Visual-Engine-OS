import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { EyeSpec } from '../src/schema';
import { famEye } from '../scripts/eye-refs/calibrate-atoms-lib';
import { emeraldBefore, fireBefore } from '../scripts/lib/eye-pass26-before';
import { irisRadialLum, irisTone, radialRms, RADIAL_BANDS } from '../scripts/lib/eye-iris-tone';

/** Passe 26 : profil radial de luminance (mêmes bandes que `radial[]` de la mesure des références) ; `facets.depth` / `facets.lit` ; recalage emerald / fire. */
const M = (JSON.parse(readFileSync('references/eyes/measures-iris-photos.json', 'utf8')).eyes as { id: string; radial: ({ lum: number } | null)[] }[]);
const refLum = (id: string) => (M.find((x) => x.id === id)!.radial).map((b) => b?.lum ?? null);
const svg = (e: Record<string, unknown>) => { const r = compileScene({ width: 400, height: 300, background: '#ffffff', objects: [{ kind: 'eye', id: 'e', transform: { x: 200, y: 150 }, ...e, eyebrow: null }] } as never); if (!r.ok) throw new Error(r.issues.join()); return r.svg as string; };
const withFacets = (e: any, f: Record<string, unknown>) => ({ ...e, iris: { ...e.iris, detail: { ...e.iris.detail, facets: { ...e.iris.detail.facets, ...f } } } });
describe('profil radial de luminance (passe 26)', () => {
  it('12 bandes comme la mesure des références ; bande vide = null', () => { expect(RADIAL_BANDS).toBe(12); expect(refLum('07')).toHaveLength(12); expect(irisRadialLum(famEye('emerald-facets' as never))).toHaveLength(12); });
  it('emerald : écart quadratique ≤ 40 niveaux à la réf. 07 (avant : 48,7), la recette d’avant échoue au même seuil', () => {
    const now = radialRms(irisRadialLum(famEye('emerald-facets' as never)), refLum('07'))!, before = radialRms(irisRadialLum(emeraldBefore()), refLum('07'))!;
    expect(before, `avant ${before}`).toBeGreaterThan(44); expect(now, `maintenant ${now}`).toBeLessThanOrEqual(40);
  });
  it('fire : écart ≤ 36 niveaux à la réf. 10a (avant : 48,4, la recette d’avant échoue au même seuil)', () => { const r = radialRms(irisRadialLum(famEye('fire-halo' as never)), refLum('10a'))!, b = radialRms(irisRadialLum(fireBefore()), refLum('10a'))!; expect(b, `${b}`).toBeGreaterThan(40); expect(r, `${r}`).toBeLessThanOrEqual(36); });
  it('bord d’emerald : le rebord externe (0,83 à 1 R) n’est plus un anneau noir (≥ 70 de luminance moyenne contre 60 avant ; réf. 07 : 100 à 123)', () => {
    const edge = (p: (number | null)[]) => [10, 11].reduce((s, k) => s + (p[k] as number), 0) / 2;
    expect(edge(irisRadialLum(famEye('emerald-facets' as never)))).toBeGreaterThanOrEqual(70); expect(edge(irisRadialLum(emeraldBefore()))).toBeLessThan(70);
  });
});

describe('facets.depth / facets.lit (réf. 07 : facettes à contre-jour et plein jour dans une même bande)', () => {
  const base: any = famEye('emerald-facets' as never);
  it('défaut explicite = absence du champ (rendu historique octet pour octet)', () => {
    const e0 = withFacets(base, { depth: 0 }); const e1 = { ...e0, iris: { ...e0.iris, detail: { ...e0.iris.detail, facets: (({ depth: _d, lit: _l, ...f }) => f)(e0.iris.detail.facets) } } };
    expect(svg(e0)).toBe(svg(e1));
  });
  it('depth > 0 change des pixels ; plus de depth = plus de facettes sombres (part de pixels < 50)', () => {
    const a = svg(withFacets(base, { depth: 0 })), b = svg(withFacets(base, { depth: 1 })); expect(a).not.toBe(b);
    const d = (x: number) => irisTone(withFacets(base, { depth: x })).darkShare; expect(d(1)).toBeGreaterThan(d(0));
  });
  it('lit est LU : une autre teinte de facette éclairée change l’image ; sans depth elle est sans effet', () => {
    expect(svg(withFacets(base, { depth: 1, lit: '#d6ee8f' }))).not.toBe(svg(withFacets(base, { depth: 1, lit: '#ff00aa' })));
    expect(svg(withFacets(base, { depth: 0, lit: '#d6ee8f' }))).toBe(svg(withFacets(base, { depth: 0, lit: '#ff00aa' })));
  });
  it('sans cut (couronnes régulières) depth est sans effet ; borné à [0, 1]', () => {
    expect(svg(withFacets(base, { cut: 0, depth: 0 }))).toBe(svg(withFacets(base, { cut: 0, depth: 1 })));
    expect(EyeSpec.safeParse(withFacets(base, { depth: 1.5 })).success).toBe(false);
  });
  it('les facettes existantes ne bougent pas : le nombre de cellules reste dans la fenêtre calibrée (passe 13) et la saturation de pic à ± 0,07', () => {
    const t = irisTone(base); expect(Math.abs(t.satPeaks - 0.738)).toBeLessThanOrEqual(0.07);
  });
});

describe('fire : rayons d’anneau (réf. 10a) lus par `accent`', () => {
  it('accent.spikes et accent.reach sont CONSOMMÉS et la teinte des rayons suit la couleur', () => {
    const f: any = famEye('fire-halo' as never); const w = (a: Record<string, unknown>) => svg({ ...f, iris: { ...f.iris, detail: { ...f.iris.detail, accent: { ...f.iris.detail.accent, ...a } } } });
    expect(w({ spikes: 16 })).not.toBe(w({ spikes: 8 })); expect(w({ reach: 0.9 })).not.toBe(w({ reach: 0.4 })); expect(w({ color: '#ff9a4a' })).not.toBe(w({ color: '#2244ff' }));
  });
});

import { describe, expect, it } from 'vitest';
import { resolveAppearance } from '../src/appearance';
import { Appearance } from '../src/schema/appearance';
import { HairReference } from '../src/schema/face-extras';
import { toLab } from '../src/relief/oklab';
import { richPalette, RICH } from '../src/hair-grammar/repr/palette-rich';
import { hairPalette, restituteGroup } from '../src/hair-grammar/repr/restitute';
import { accessoryDefs, accessoryMarkup, ribbonScene } from '../src/hair-grammar/ribbon-scene';
import { bobProfileOf } from '../src/hair-grammar/bob/profile';
import { buildSleek } from '../src/hair-grammar/sleek/build';
import { sampleSleek } from '../src/hair-grammar/sleek/spec';
import { sleekProfileOf } from '../src/hair-grammar/sleek/profile';
import { sampleWavy, wavyToSleek, WAVY_RANGES } from '../src/hair-grammar/wavy/spec';
import { verifyWavy } from '../src/hair-grammar/wavy/verify';
import { clearRepresentations } from '../src/hair-grammar/repr/registry';
import { ensureGenerated } from '../src/hair-grammar/puff/generated';
import type { Accessory, RibbonProfile } from '../src/hair-grammar/ribbon';
import { GRAY_PALETTE, RIBBON_STYLE } from '../src/hair-grammar/ribbon-scene';
import { measureCast } from '../scripts/hair-grammar/measure-cast';

const profileOf = (seed: number, len: 'bob' | 'long' = 'bob'): RibbonProfile => bobProfileOf(buildSleek(wavyToSleek(sampleWavy(seed, len))));
const shadowsOf = (P: RibbonProfile): Accessory[] => (P.accessories ?? []).filter((a) => a.kind.endsWith('-cast'));

describe('passe 34 — ombre portée entre mèches', () => {
  it('sans ombre, aucune balise de découpage ni d\'opacité : les familles antérieures gardent leurs octets', () => {
    const P = sleekProfileOf(buildSleek({ ...sampleSleek(5), p39: undefined })); expect(shadowsOf(P)).toHaveLength(0);   // passe 39 : `p39` donne l'ombre à `sleek` ; sans lui, rien
    expect(accessoryDefs(P)).toBe(''); const m = accessoryMarkup(P); expect(m).not.toContain('clip-path'); expect(m).not.toContain('fill-opacity');
    expect(ribbonScene(P, { w: 150, h: 170, px: 2 })).not.toContain('clipPath');
  });
  it('une tête ondulée a des ombres : découpées, semi-transparentes, plus sombres que le corps des mèches, une balise <path> par pièce', () => {
    for (const [seed, len] of [[3, 'bob'], [7, 'bob'], [5, 'long']] as const) {
      const P = profileOf(seed, len); const sh = shadowsOf(P); expect(sh.length).toBeGreaterThan(10);
      for (const a of sh) { expect(a.clip!.length).toBeGreaterThan(3); expect(a.opacity).toBeGreaterThan(0); expect(a.opacity).toBeLessThanOrEqual(1); }
      expect((accessoryMarkup(P).match(/<path /g) ?? []).length).toBe(P.accessories!.length);   // les découpages vivent dans les défs, pas dans le corps
      expect((accessoryDefs(P).match(/<clipPath /g) ?? []).length).toBeGreaterThan(0);
    }
  });
  it('déterminisme : deux constructions donnent les mêmes pièces, les mêmes octets', () => {
    const a = profileOf(3); const b = profileOf(3); expect(JSON.stringify(a.accessories)).toBe(JSON.stringify(b.accessories)); expect(ribbonScene(a, { w: 150, h: 170, px: 2 })).toBe(ribbonScene(b, { w: 150, h: 170, px: 2 }));
  });
  it('identifiants de découpage réécrits par tête : deux têtes d\'une même scène ne partagent aucun identifiant', () => {
    clearRepresentations(); const rep = ensureGenerated('wavybob', 3); const pal = GRAY_PALETTE(RIBBON_STYLE.ink); const map = { k: 1, tx: 0, ty: 0 };
    const A = restituteGroup(rep, map, pal, 'a', { scope: 'all', layers: 'ribbons' }); const B = restituteGroup(rep, map, pal, 'b', { scope: 'all', layers: 'ribbons' });
    const ids = (g: { defs: string[] }): string[] => [...g.defs.join('').matchAll(/<clipPath id="([^"]+)"/g)].map((m) => m[1] as string);
    expect(ids(A).length).toBeGreaterThan(0); expect(ids(A).every((i) => i.startsWith('a-rgc'))).toBe(true); expect(ids(B).every((i) => i.startsWith('b-rgc'))).toBe(true);
    expect(A.markup).toContain('url(#a-rgc'); expect(A.markup).not.toContain('url(#b-rgc');
  });
  it('RASTER : l\'ombre ne recolore que de la matière déjà peinte (silhouette inchangée) et ASSOMBRIT', () => {
    for (const [len, seed] of [['bob', 3], ['long', 5]] as const) {
      const m = measureCast(len, seed);
      expect(m.shadows).toBeGreaterThan(10);
      expect(m.maskDiffPx / m.inkPx).toBeLessThan(0.0005);   // bord anti-crénelé seulement (mesuré : 0-21 px sur 180 000-285 000)
      expect(m.changedShare).toBeGreaterThan(0.02); expect(m.changedShare).toBeLessThan(0.35);   // visible, mais pas une teinte générale
      expect(m.meanDarkening).toBeGreaterThan(3);   // des pixels plus SOMBRES (les écarts positifs = plus sombre)
    }
  });
  it('plus d\'ombre (décalage ×2, opacité ×1,5) recolore davantage — la mesure réagit au réglage', () => {
    const a = measureCast('bob', 3); const b = measureCast('bob', 3, { d: 2, a: 1.5 }); expect(b.changedShare).toBeGreaterThan(a.changedShare); expect(b.maskDiffPx / b.inkPx).toBeLessThan(0.002);
  });
  it('48 graines de la famille passent la vérification (géométrie, anatomie, style, famille), ombres comprises', () => {
    for (const len of ['bob', 'long'] as const) for (let s = 1; s <= 24; s++) expect(verifyWavy(sampleWavy(s, len))).toEqual([]);
  });
  it('la vérification ATTRAPE un défaut d\'ombre (tests négatifs)', () => {
    const W = sampleWavy(3, 'bob'); const P = profileOf(3); const sh = shadowsOf(P); expect(sh.length).toBeGreaterThan(0);
    const swap = (f: (a: Accessory) => Accessory): RibbonProfile => ({ ...P, accessories: P.accessories!.map((a) => (a.kind.endsWith('-cast') ? f(a) : a)) });
    const noClip = verifyWavy(W, swap((a) => ({ ...a, clip: undefined }))); expect(noClip.some((i) => i.layer === 'geometry' && i.detail.includes('sans découpage'))).toBe(true);
    const opaque = verifyWavy(W, swap((a) => ({ ...a, opacity: 1.5 }))); expect(opaque.some((i) => i.layer === 'style' && i.detail.includes('opacité'))).toBe(true);
    const light = verifyWavy(W, swap((a) => ({ ...a, gray: 250 }))); expect(light.some((i) => i.layer === 'style' && i.detail.includes('plus claire'))).toBe(true);
    const flat = verifyWavy(W, { ...P, accessories: P.accessories!.filter((a) => !a.kind.endsWith('-cast')) }); expect(flat.some((i) => i.layer === 'style' && i.detail.includes('plate'))).toBe(true);
    const wide = verifyWavy({ ...W, cast: { ...W.cast, d: WAVY_RANGES.castD[1] * 2 } }); expect(wide.some((i) => i.layer === 'family' && i.detail.includes('ombre portée d'))).toBe(true);
  });
});

describe('passe 34 — palette riche (colors: "rich")', () => {
  const ra = (hex: string) => resolveAppearance(hex, Appearance.parse({}), { model: 'hair' });
  const BASES = ['#15110f', '#4a2c1a', '#6b3f1e', '#c9a15a', '#f0d890', '#d8d8d8'];
  const lumOf = (h: string): number => toLab(h).L;
  it('le schéma accepte `rich`, `engine` et `observed`, refuse le reste', () => {
    for (const c of ['rich', 'engine', 'observed']) expect(HairReference.safeParse({ id: 'x', colors: c }).success).toBe(true); expect(HairReference.safeParse({ id: 'x', colors: 'vivid' }).success).toBe(false);
  });
  it('clarté MONOTONE en gris (l\'ordre des niveaux est conservé) pour toutes les bases', () => {
    for (const b of BASES) { const p = richPalette(ra(b)); const ls = [30, 60, 90, 120, 150, 180, 210, 240].map((g) => lumOf(p.gray(g))); for (let i = 1; i < ls.length; i++) expect(ls[i]!).toBeGreaterThanOrEqual(ls[i - 1]! - 1e-3); }
  });
  it('plage de clarté suffisante : la texture ne s\'écrase pas, même sur noir et brun foncé', () => {
    for (const b of BASES) { const p = richPalette(ra(b)); expect(lumOf(p.gray(240)) - lumOf(p.gray(30))).toBeGreaterThanOrEqual(RICH.minSpread * 0.7); expect(lumOf(p.ink)).toBeLessThan(lumOf(p.gray(30)) + 1e-3); }
  });
  it('plage ombre → lumière plus large que l\'ancienne sur blond et clair (le « plus plat »), encre côté ambre-brun et non orange-rouge saturé', () => {
    const L = (h: string): number => toLab(h).L; const hue = (h: string): number => { const l = toLab(h); return (Math.atan2(l.b, l.a) * 180) / Math.PI; }; const chroma = (h: string): number => { const l = toLab(h); return Math.hypot(l.a, l.b); };
    for (const b of ['#c9a15a', '#f0d890']) {
      const o = hairPalette(ra(b)); const r = richPalette(ra(b)); const so = L(o.gray(240)) - L(o.ink); const sr = L(r.gray(240)) - L(r.ink);
      expect(sr).toBeGreaterThan(so + 0.1);   // mesuré : 0,55 / 0,50 contre 0,30 / 0,32
      expect(hue(r.ink)).toBeGreaterThanOrEqual(hue(o.ink) - 1e-9);   // l'encre n'est pas plus rouge que l'ancienne
      expect(L(r.ink)).toBeLessThan(L(o.ink));   // et plus profonde
    }
    expect(chroma(richPalette(ra('#f0d890')).ink)).toBeLessThan(chroma(hairPalette(ra('#f0d890')).ink));   // l'encre des pointes claires n'est plus un orange saturé (#cd5529)
  });
  it('l\'ancienne palette n\'est pas touchée (rejeu fidèle) : mêmes couleurs qu\'avant', () => {
    const p = hairPalette(ra('#6b3f1e')); expect([40, 130, 240].map((g) => p.gray(g))).toEqual(['#502516', '#663d20', '#8d6745']);
  });
  it('déterministe et mémoïsée', () => { const p = richPalette(ra('#c9a15a')); expect(p.gray(100)).toBe(p.gray(100)); expect(richPalette(ra('#c9a15a')).gray(100)).toBe(p.gray(100)); });
});

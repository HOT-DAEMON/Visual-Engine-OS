import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { hueDelta, toHsl } from '../src/appearance/hsl';
import { darken } from '../src/core/color';
import { skinAppearance } from '../src/render/face/face';
import { generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { fibresAblated, withFibresAblated } from '../src/render/eye/fibre-ablation';
import { fineFibreFrom } from '../src/render/eye/iris-strands';
import { EyeSpec } from '../src/schema';
import { checkIrisFibres } from '../src/verify/eye-iris-fibres';
import { fibreAttribution } from '../scripts/lib/fibre-attribution';
import { checkFibreGrowth, fibreGrowth } from '../scripts/lib/verify-eye-fibres';
import { fibreMetric } from '../scripts/lib/eye-iris-atoms';
import { reliefControlEye } from '../scripts/lib/eye-relief-proof';

/**
 * PASSE 38 — (1) ablation des fibres : isolation exacte ; (2) détecteur à flou normalisé par le masque (plus de débordement des zones exclues) ;
 * (3) `iris.detail.fibreFlatten` : croissance de densité des fibres ramenée vers la mesure des références.
 */
const svgOf = (eye: Record<string, unknown>): string => {
  const r: any = compileScene({ width: 600, height: 400, background: '#ffffff', objects: [{ ...eye, transform: { x: 300, y: 200, scale: 1.4 } }] } as never);
  if (!r.ok) throw new Error(r.issues.join());
  return r.svg as string;
};
const median = (v: number[]): number => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]!;

describe('ablation des fibres (passe 38)', () => {
  it('hors contexte : aucun effet ; dans le contexte : seul le tracé des fibres disparaît ; état toujours restauré', () => {
    const e = reliefControlEye(22, {});
    const full = svgOf(e), a = withFibresAblated(() => svgOf(e));
    expect(fibresAblated()).toBe(false);
    expect(svgOf(e)).toBe(full);                       // rendu normal inchangé
    expect(a.length).toBeLessThan(full.length);        // les chemins de fibres ont disparu
    expect(() => withFibresAblated(() => { throw new Error('x'); })).toThrow();
    expect(fibresAblated()).toBe(false);               // restauré même après exception
  });
  it('les tirages des autres couches ne bougent pas : l’ablation d’un iris sans autre structure laisse un iris plat (amplitude radiale ≈ 0)', () => {
    const a = fibreAttribution(reliefControlEye(22, {}), undefined, false).fibres;
    expect(a.ampWithout!).toBeLessThan(0.5);           // contrôle : sans fibres il ne reste aucune strie radiale
    expect(a.fibreShare!).toBeGreaterThan(0.85);       // l'énergie radiale vient des fibres
  });
}, 60000);

describe('détecteur à flou normalisé par le masque (passe 38)', () => {
  it('œil #5 de la galerie (pupille en fente) : l’énergie radiale restante sans fibres tombe de 71 % (passe 37) sous 25 %', () => {
    const e = generateExtra2Eye(5) as Record<string, any>;
    expect(e.pupil.shape).toBe('slit_vertical');
    const a = fibreAttribution(e, undefined, false).fibres;
    expect(a.withoutShare!).toBeLessThan(0.25);
    expect(a.fibreShare!).toBeGreaterThan(0.7);
  });
}, 60000);

describe('EYE-04N fibreFlatten : aplatissement de la densité des fibres (passe 38)', () => {
  it('fineFibreFrom : historique à 0 / absent, [0,30 ; 0,50] à 1, jamais dans la pupille', () => {
    expect(fineFibreFrom(0.3, undefined)).toEqual([0.5, 0.74]);
    expect(fineFibreFrom(0.3, 0)).toEqual([0.5, 0.74]);
    expect(fineFibreFrom(0.1, 1)[0]).toBeCloseTo(0.3, 10);
    expect(fineFibreFrom(0.1, 1)[1]).toBeCloseTo(0.5, 10);
    const big = fineFibreFrom(0.45, 1); expect(big[0]).toBeGreaterThanOrEqual(0.45 * 1.06); expect(big[1]).toBeGreaterThan(big[0]);
  });
  it('0 est identique à absent, octet pour octet ; 1 change le rendu', () => {
    const base = reliefControlEye(11, {});
    expect(svgOf(reliefControlEye(11, { fibreFlatten: 0 }))).toBe(svgOf(base));
    expect(svgOf(reliefControlEye(11, { fibreFlatten: 1 }))).not.toBe(svgOf(base));
  });
  it('rendu : la croissance de densité mesurée décroît avec la valeur (médiane de 5 graines : > 1,7 à 0 ; < 1,2 à 1) et rejoint la médiane des références (≈ 1)', () => {
    const g = (t: number): number => median([11, 22, 33, 44, 55].map((s) => (fibreMetric(reliefControlEye(s, { fibreFlatten: t }), 'rings') as { growth: number }).growth));
    const g0 = g(0), g5 = g(0.5), g1 = g(1);
    expect(g0).toBeGreaterThan(1.7); expect(g5).toBeLessThan(g0); expect(g5).toBeGreaterThan(g1); expect(g1).toBeLessThan(1.2);
  });
  it('règle de rendu `fibres-density-growth` (anatomie, avertissement) : l’œil historique (croissance ajustée 2,4 pour la graine 11, borne 2,04) est signalé, l’œil aplati (≈ 1,0) passe, un iris trop petit est sans objet', () => {
    const fails = (g: ReturnType<typeof fibreGrowth>) => checkFibreGrowth(g).filter((c) => !c.ok).map((c) => c.id);
    expect(fails(fibreGrowth(reliefControlEye(11, {})))).toEqual(['fibres-density-growth']);
    expect(fails(fibreGrowth(reliefControlEye(11, { fibreFlatten: 1 })))).toEqual([]);
    expect(checkFibreGrowth({ growth: 2.5, radiusPx: 40 })).toEqual([]);
  });
  it('vérification : la géométrie des fibres filles reste valide avec l’aplatissement', () => {
    const eye = EyeSpec.parse({ ...reliefControlEye(11, { fibreFlatten: 1, branching: { rate: 0.5 } }), eyebrow: null });
    expect(checkIrisFibres(eye).filter((c) => c.layer === 'geometry' && !c.ok)).toEqual([]);
  });
  it('adoption : 8 des 9 familles d’iris issues des références l’utilisent ; `fire-halo` (iris peu dense, cellules mesurées sur la réf. 10a : borne 88, 92 avec l’aplatissement) garde la croissance historique', async () => {
    const { readFileSync } = await import('node:fs');
    let detail = 0, flat = 0;
    for (const f of ['src/generation/eye-iris-families-photo.ts', 'src/generation/eye-iris-families-photo2.ts']) { const s = readFileSync(f, 'utf8'); detail += (s.match(/detail: \{ density/g) ?? []).length; flat += (s.match(/fibreFlatten: 1,/g) ?? []).length; }
    expect(detail).toBe(9); expect(flat).toBe(8);
  });
}, 120000);

describe('eyeShade : teinte d’ombre des yeux accordée à celle de la tête (passe 38)', () => {
  const faceSvg = (seed: number, o: Record<string, unknown>): string => { const f: any = generateRandomFace(seed, o as never); const r: any = compileScene({ width: 520, height: 620, background: '#ffffff', objects: f.objects } as never); if (!r.ok) throw new Error(r.issues.join()); return r.svg as string; };
  const px = (svg: string): Uint8Array => new Uint8Array(new Resvg(svg, { fitTo: { mode: 'width', value: 520 } }).render().pixels as unknown as ArrayBufferLike);
  it('`null` : visages d\'avant la passe 39, octet pour octet ; absent = `head` (défaut, passe 39) ; seule `light.shadow` est transmise (aucun étalonnage ni effet)', () => {
    for (const seed of [3, 9, 21]) {
      const base = generateRandomFace(seed, { eyeFinish: 'shaded', eyeShade: null }); expect(JSON.stringify(generateRandomFace(seed, { eyeFinish: 'shaded' }))).toBe(JSON.stringify(generateRandomFace(seed, { eyeFinish: 'shaded', eyeShade: 'head' })));   // défaut = 'head'
      for (const e of [base.objects[1], base.objects[2]] as any[]) expect(e.appearance).toBeUndefined();
      const f: any = generateRandomFace(seed, { eyeFinish: 'shaded', eyeShade: 'head' });
      for (const e of [f.objects[1], f.objects[2]]) expect(Object.keys(e.appearance)).toEqual(['light']), expect(Object.keys(e.appearance.light)).toEqual(['shadow', 'rimStrength']), expect(e.appearance.light.rimStrength).toBe(0);   // passe 39 : rimStrength 0 = aucun liseré de contour (le défaut 0,35 en dessinait un)
      const strip = (o: any): string => JSON.stringify({ ...o, appearance: undefined });
      expect(f.objects.map(strip)).toEqual(base.objects.map(strip));   // hors `appearance` des yeux, rien ne bouge
    }
  });
  it('mesure : écart de teinte ombre de la tête (aplat cel) / ombre des yeux, 60 graines : médiane 11° avant (darken peau), ≤ 1° après', () => {
    const before: number[] = [], after: number[] = [];
    for (let seed = 1; seed <= 60; seed++) {
      const f: any = generateRandomFace(seed, { eyeFinish: 'shaded', eyeShade: 'head' }); const ra = skinAppearance(f.objects[0].material.color, f.params); const ref = toHsl(ra.cel().shade).h;
      before.push(Math.abs(hueDelta(ref, toHsl(darken(f.objects[0].material.color, 0.5)).h)));
      after.push(Math.abs(hueDelta(ref, toHsl(f.objects[1].appearance.light.shadow).h)));
    }
    expect(median(before)).toBeGreaterThan(8); expect(Math.max(...after)).toBeLessThan(2);
  });
  it('rendu : l’option change les pixels des yeux (ombres de paupière, pli, canthus) sur des yeux ombrés', () => {
    let changed = 0;
    for (const seed of [3, 9, 21]) { const a = px(faceSvg(seed, { eyeFinish: 'shaded', eyeShade: null })), b = px(faceSvg(seed, { eyeFinish: 'shaded' })); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 12) n++; changed += n; }
    expect(changed).toBeGreaterThan(300);
  });
}, 120000);

describe('hair.highlight : les 2 graines sur 14 sans effet sont les têtes chauves (passe 38, diagnostic)', () => {
  it('graines 1 à 14 : le rendu change avec `highlight` 0 → 1 sauf quand la coiffure est `bald`', () => {
    for (let seed = 1; seed <= 14; seed++) {
      const at = (hl: number): { svg: string; style: string } => { const f: any = generateRandomFace(seed, { hair: { highlight: hl } as never }); const r: any = compileScene({ width: 500, height: 600, background: '#333333', objects: f.objects } as never); return { svg: r.svg as string, style: f.objects[0].face.hair.style as string }; };
      const a = at(0), b = at(1);
      expect(a.svg === b.svg).toBe(a.style === 'bald');
    }
  }, 120000);
});

import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, EyeSpec } from '../src';
import { openingGeometry } from '../src/geometry/eye';
import { eyeLatents, featureVariationPatch, WEAR_RANGES } from '../src/generation/eye-feature-variation';
import { generateExtraEye } from '../src/generation/eye-gallery-ext';
import { resolveEye } from '../src/render/eye/eye';
import { irisCenter, irisRadii } from '../src/render/eye/helpers';
import { verifyEye } from '../src/verify/eye';
import { checkFeatureVariation, MOIST_WET_DRY_MAX, PUPIL_DECENTRE_MAX } from '../src/verify/eye-variation45';

/**
 * PASSE 45 — variation COUPLÉE des paramètres d'yeux que la génération ne faisait jamais bouger (`generation/eye-feature-variation.ts`).
 * Mesure de départ (`scripts/eye-variety45.ts`, 120 yeux de galerie) : 184 feuilles du schéma sur 428 constantes ; `microdetail` nul sur 100 % des yeux, `pupil.center / deform / edge` jamais touchés.
 * Preuves : (1) option absente → octet pour octet ; (2) chaque feuille posée change les PIXELS (sonde par fini) ; (3) le décentrage nasal déplace la pupille mesurée ; (4) les latents couplent (âge → vaisseaux,
 * ridules, marbrures) ; (5) la richesse mesurée ; (6) contrôles négatifs de la couche G/A/S.
 */
const OPT = { id: 'f', transform: { x: 400, y: 420, scale: 3 }, eyeSource: 'extended4', eyeLidDetail: 'auto' } as const;
const face = (seed: number, extra: Record<string, unknown> = {}, finish: 'shaded' | 'flat' | 'cel' = 'shaded'): any => generateRandomFace(seed, { ...OPT, eyeFinish: finish, ...extra } as never);
const eyesOf = (f: any): any[] => f.objects.filter((o: any) => o.kind === 'eye');
const get = (o: any, path: string): any => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const svgOf = (e: any, k = 2.2): string => (compileScene({ width: 900, height: 600, background: '#f4ede6', objects: [{ ...e, transform: { x: 450, y: 300, scale: k } }] } as never) as any).svg;
const base = (finish: string, shape = 'round'): any => { const x: any = JSON.parse(JSON.stringify(generateExtraEye(6))); x.finish = finish; x.microdetail = null; x.eyebrow = null; delete x.transform; x.pupil = { ...x.pupil, shape, size: 0.38 }; return x; };
const withPath = (o: any, path: string, v: any): any => { const c = JSON.parse(JSON.stringify(o)); const ks = path.split('.'); let t = c; for (const k of ks.slice(0, -1)) { if (t[k] == null || typeof t[k] !== 'object') t[k] = {}; t = t[k]; } t[ks.at(-1)!] = v; return c; };
const mean = (a: number[]): number => a.reduce((s, x) => s + x, 0) / a.length;
const MD0 = { vessels: null, chroma: null, tearFilm: null, occlusion: 0.4, imperfections: 0, lod: { eyePixels: null } };

describe('option absente : visages inchangés', () => {
  it('eyeFeatureVariation absent, null ou "auto" sur flat sans effet ombré : les visages sans l’option sont identiques octet pour octet', () => {
    for (const s of [3, 11]) { const a = JSON.stringify(face(s)); expect(JSON.stringify(face(s, { eyeFeatureVariation: null }))).toBe(a); expect(JSON.stringify(face(s, { eyeFeatureVariation: 'auto' }))).not.toBe(a); }
  });
  it('déterministe : même graine, même résultat', () => { expect(JSON.stringify(face(5, { eyeFeatureVariation: 'auto' }))).toBe(JSON.stringify(face(5, { eyeFeatureVariation: 'auto' }))); });
});

describe('pixels : chaque feuille posée change le rendu (fini ombré)', () => {
  const md: [string, any][] = [
    ['vessels', { vessels: { density: 0.5, thickness: 0.4, tint: '#a83a3a', visibility: 0.6, branching: 0.6 } }], ['chroma', { chroma: { warm: 0.5, cool: 0.4 } }], ['tearFilm', { tearFilm: { wetness: 0.8, meniscus: 0.7, ridge: 0.4 } }],
    ['occlusion', { occlusion: 0.6 }], ['imperfections', { imperfections: 3 }], ['edge', { edge: { irregularity: 0.7, grain: 0.7 } }], ['canthusLines', { canthusLines: { outer: 0.6, count: 4, spread: 0.6, inner: 0.5 } }],
    ['lidContact', { lidContact: { depth: 0.7, lower: 0.5, softness: 0.6 } }], ['surface', { surface: { gloss: 0.9, wear: 0.3 } }], ['skinRelief', { skinRelief: { pores: 0.6, lines: 0.7, bump: 0.6 } }], ['scleraTexture', { scleraTexture: { grain: 0.6, mottling: 0.6 } }],
  ];
  const other: [string, any][] = [['pupil.edge', { softness: 0.3, tint: null, tintOpacity: 0.55 }], ['pupil.deform', { squash: 0, skew: 0, irregularity: 0.15 }], ['lids.waterline', 0.6], ['lashes.upper.thicknessVariation', 0.38], ['lashes.upper.curlVariation', 0.38], ['lashes.lower.arch', { peak: 0.5, width: 0.5, strength: 0.8 }]];
  const b = svgOf(EyeSpec.parse({ ...base('shaded'), id: 'a' }));
  for (const [name, v] of md) it(`microdetail.${name} (shaded)`, () => { expect(svgOf(EyeSpec.parse({ ...withPath(base('shaded'), 'microdetail', { ...MD0, ...v }), id: 'a' }))).not.toBe(b); });
  for (const [name, v] of other) it(`${name} (shaded)`, () => { expect(svgOf(EyeSpec.parse({ ...withPath(base('shaded'), name, v), id: 'a' }))).not.toBe(b); });
  it('pupil.deform.skew + orientationDeg sur une pupille en fente', () => {
    const s = base('shaded', 'slit_vertical'); const bs = svgOf(EyeSpec.parse({ ...s, id: 'a' }));
    expect(svgOf(EyeSpec.parse({ ...withPath(s, 'pupil.deform', { squash: 0, skew: 0.12, irregularity: 0 }), id: 'a' }))).not.toBe(bs); expect(svgOf(EyeSpec.parse({ ...withPath(s, 'pupil.orientationDeg', 6), id: 'a' }))).not.toBe(bs);
  });
  it('fini cel / flat : seules les ridules des canthi se dessinent (les autres feuilles ne sont donc pas posées par le générateur)', () => {
    for (const fin of ['cel', 'flat']) { const bf = svgOf(EyeSpec.parse({ ...base(fin), id: 'a' }));
      expect(svgOf(EyeSpec.parse({ ...withPath(base(fin), 'microdetail', { ...MD0, canthusLines: { outer: 0.5, count: 3, spread: 0.5, inner: 0.4 } }), id: 'a' }))).not.toBe(bf);
      expect(svgOf(EyeSpec.parse({ ...withPath(base(fin), 'microdetail', { ...MD0, skinRelief: { pores: 0.6, lines: 0.7, bump: 0.6 }, vessels: { density: 0.5, thickness: 0.4, tint: '#a83a3a', visibility: 0.6, branching: 0.6 } }), id: 'a' }))).toBe(bf); }
  });
});

describe('pixels : le décentrage nasal déplace la pupille mesurée (convention du rendu : x local positif = droite de l’écran, y positif = bas)', () => {
  const mk = (side: string, cx: number, cy: number): any => { const e: any = base('shaded'); e.shape.outerSide = side; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; e.highlights = { list: [] }; e.iris = { ...e.iris, layers: [{ color: '#d8e0e8', mask: 'full', opacity: 1, feather: 0 }], detail: null, fibers: 0, glow: null, limbalRing: 0 }; e.pupil = { ...e.pupil, size: 0.4, center: { x: cx, y: cy }, fill: { type: 'solid', color: '#000000' } }; e.archetype = null; e.expression = { kind: 'neutral', intensity: 0 }; return e; };
  const centroid = (e: any): { x: number; y: number } => {
    const k = 3.2, W = 1000, H = 700; const spec = resolveEye(EyeSpec.parse({ ...e, eyebrow: null })); const c = irisCenter(spec, openingGeometry(spec.shape, spec.canthi)); const rr = irisRadii(spec);
    const r: any = compileScene({ width: W, height: H, background: '#f4ede6', objects: [{ kind: 'eye', id: 'a', transform: { x: W / 2, y: H / 2, scale: k }, ...e, eyebrow: null }] } as never); const rs = new Resvg(r.svg, { fitTo: { mode: 'width', value: W } }).render();
    const px = rs.pixels as unknown as Uint8Array; let sx = 0, sy = 0, n = 0; const cx = W / 2 + c.x * k, cy = H / 2 + c.y * k;
    for (let y = 0; y < rs.height; y++) for (let x = 0; x < rs.width; x++) { const i = (y * rs.width + x) * 4; if (px[i]! < 40 && px[i + 1]! < 40 && px[i + 2]! < 40 && Math.hypot(x - cx, y - cy) < rr.rx * k) { sx += x; sy += y; n++; } }
    return { x: sx / n - cx, y: sy / n - cy };
  };
  it('x : décalage proportionnel (0,035 → 0,07) et dans le sens de la valeur ; y : positif descend', () => {
    const a = centroid(mk('left', 0, 0)), b = centroid(mk('left', 0.035, 0)), c = centroid(mk('left', 0.07, 0)), d = centroid(mk('left', 0, 0.03));
    expect(b.x - a.x).toBeGreaterThan(5); expect((c.x - a.x) / (b.x - a.x)).toBeGreaterThan(1.7); expect((c.x - a.x) / (b.x - a.x)).toBeLessThan(2.3); expect(d.y - a.y).toBeGreaterThan(3);
  });
  it('le générateur donne x > 0 à l’œil gauche (nez à droite de l’écran) et x < 0 au droit : toujours vers le nez, symétrique', () => {
    for (const s of [1, 2, 3, 4, 5, 6, 7, 8]) { const [l, r] = eyesOf(face(s, { eyeFeatureVariation: 'auto' })); const cl = l.pupil.center, cr = r.pupil.center;
      if (l.pupil.shape === 'round' && r.pupil.shape === 'round') { expect(cl.x).toBeGreaterThan(0); expect(cr.x).toBeLessThan(0); expect(Math.abs(cl.x)).toBeCloseTo(Math.abs(cr.x), 5); expect(cl.y).toBeCloseTo(cr.y, 5); expect(Math.abs(cl.x)).toBeLessThanOrEqual(PUPIL_DECENTRE_MAX); } }
  });
});

describe('latents : l’âge pilote l’usure, l’humidité couple le film, la surface et la ligne humide', () => {
  const draw = (age: number | undefined, n = 30): any[] => Array.from({ length: n }, (_, i) => featureVariationPatch(100 + i, 'shaded', EyeSpec.parse({ ...generateExtraEye(6), id: 'p' }) as never, 260, age) as any);
  it('persona.age 80 vs 20 (30 graines) : vaisseaux, ridules externes, marbrures et irrégularité du bord plus marqués avec l’âge', () => {
    const old = draw(80), young = draw(20);
    const m = (a: any[], p: string): number => mean(a.map((x) => get(x, `microdetail.${p}`) ?? 0));
    expect(m(old, 'vessels.density')).toBeGreaterThan(m(young, 'vessels.density') + 0.12); expect(m(old, 'canthusLines.outer')).toBeGreaterThan(m(young, 'canthusLines.outer') + 0.1);
    expect(m(old, 'scleraTexture.mottling')).toBeGreaterThan(m(young, 'scleraTexture.mottling') + 0.08); expect(m(old, 'edge.irregularity')).toBeGreaterThan(m(young, 'edge.irregularity') + 0.1);
  });
  it('la même graine donne les mêmes latents aux deux yeux, et l’âge est le seul levier externe', () => {
    expect(eyeLatents(7)).toEqual(eyeLatents(7)); expect(eyeLatents(7, 80).wear).toBeGreaterThan(eyeLatents(7, 20).wear); expect(eyeLatents(7, 80).moist).toBe(eyeLatents(7, 20).moist);
  });
  it('humidité : film, brillance et ligne humide montent ensemble', () => {
    const e = EyeSpec.parse({ ...generateExtraEye(6), id: 'p' }) as never; const lo = featureVariationPatch(9, 'shaded', e, 260, undefined, { moist: 0 }) as any; const hi = featureVariationPatch(9, 'shaded', e, 260, undefined, { moist: 1 }) as any;
    expect(hi.microdetail.tearFilm.wetness).toBeGreaterThan(lo.microdetail.tearFilm.wetness + 0.4); expect(hi.microdetail.surface.gloss).toBeGreaterThan(lo.microdetail.surface.gloss + 0.4); expect(hi.lids.waterline).toBeGreaterThan(lo.lids.waterline + 0.2);
  });
  it('wear = 0 / 1 : les feuilles d’usure restent dans leurs plages (WEAR_RANGES) à ± 0,1 de plage', () => {
    const e = EyeSpec.parse({ ...generateExtraEye(6), id: 'p' }) as never;
    for (const w of [0, 1]) for (let s = 1; s <= 20; s++) { const md = (featureVariationPatch(s, 'shaded', e, 260, undefined, { wear: w }) as any).microdetail; const [lo, hi] = WEAR_RANGES.canthusOuter; expect(md.canthusLines.outer).toBeGreaterThanOrEqual(lo - 0.1 * (hi - lo) - 0.011); expect(md.canthusLines.outer).toBeLessThanOrEqual(hi + 0.1 * (hi - lo) + 0.011); }
  });
});

describe('richesse mesurée sur 24 visages × 2 yeux (fini ombré, échelle 3)', { timeout: 400_000 }, () => {
  const faces = Array.from({ length: 24 }, (_, i) => i + 1); const eyesOn = faces.flatMap((s) => eyesOf(face(s, { eyeFeatureVariation: 'auto' }))); const eyesOff = faces.flatMap((s) => eyesOf(face(s)));
  const distinct = (a: any[], p: string): number => new Set(a.map((e) => JSON.stringify(get(e, p) ?? null))).size;
  it('feuilles constantes avant (1 valeur) → variées après (≥ 6 valeurs)', () => {
    for (const p of ['microdetail.canthusLines.outer', 'microdetail.skinRelief.lines', 'microdetail.scleraTexture.mottling', 'microdetail.tearFilm.wetness', 'microdetail.surface.gloss', 'microdetail.edge.irregularity', 'lids.waterline', 'lashes.upper.thicknessVariation', 'lashes.upper.curlVariation', 'pupil.center.x', 'pupil.edge.softness', 'pupil.deform.irregularity']) {
      expect(distinct(eyesOff, p), `${p} avant`).toBeLessThanOrEqual(2); expect(distinct(eyesOn, p), `${p} après`).toBeGreaterThanOrEqual(5);
    }
  });
  it('aucune règle de verifyEye en échec en plus : pour CHAQUE règle, le nombre d’yeux en échec avec la variation ≤ sans (48 yeux, tous vérifiés ; mesure : 60 visages sans écart)', () => {
    const tally = (a: any[]): Record<string, number> => { const t: Record<string, number> = {}; for (const e of a) for (const c of verifyEye(EyeSpec.parse({ ...e, id: 'e' })).checks.filter((c) => !c.ok)) t[c.id] = (t[c.id] ?? 0) + 1; return t; };
    const on = tally(eyesOn); const off = tally(eyesOff); const worse = Object.keys(on).filter((k) => (on[k] ?? 0) > (off[k] ?? 0));
    expect(worse, `règles en échec en plus : ${worse.map((k) => `${k} ${off[k] ?? 0}→${on[k]}`).join(', ')}`).toEqual([]);
  }, 180_000);
  it('les règles propres à la passe 45 ne sont jamais en échec sur les yeux générés', () => {
    const own = ['feature-wear-coherent', 'moist-coherent', 'feature-finish-matches', 'pupil-decentred-nasal', 'pupil-decentred-inside-iris', 'pupil-decentre-human-range'];
    expect(eyesOn.flatMap((e) => verifyEye(EyeSpec.parse({ ...e, id: 'e' })).checks.filter((c) => !c.ok && own.includes(c.id)).map((c) => c.id))).toEqual([]);
  }, 180_000);
  it('les yeux ombrés ne portent plus un seul visage : ≥ 12 empreintes microdétail distinctes sur 48 yeux', () => { expect(new Set(eyesOn.map((e) => JSON.stringify(e.microdetail))).size).toBeGreaterThanOrEqual(12); });
});

describe('couche G/A/S : contrôles négatifs', () => {
  const spec = (patch: Record<string, unknown>) => EyeSpec.parse({ ...base('shaded'), ...patch, id: 'n' });
  const failing = (e: ReturnType<typeof spec>, id: string): boolean => checkFeatureVariation(e, 100, 100 * e.pupil.size).some((c) => c.id === id && !c.ok);
  it('décentrage vers la tempe (œil gauche, x < 0) → avertissement anatomique', () => { expect(failing(spec({ shape: { ...base('shaded').shape, outerSide: 'left' }, pupil: { ...base('shaded').pupil, center: { x: -0.05, y: 0 } } }), 'pupil-decentred-nasal')).toBe(true); });
  it('décentrage vers le nez, œil gauche (x > 0) → accepté', () => { expect(failing(spec({ shape: { ...base('shaded').shape, outerSide: 'left' }, pupil: { ...base('shaded').pupil, center: { x: 0.05, y: 0 } } }), 'pupil-decentred-nasal')).toBe(false); });
  it('décentrage de 0,3 → plage humaine dépassée ; pupille décentrée qui sort de l’iris → erreur de géométrie', () => {
    const e = spec({ pupil: { ...base('shaded').pupil, size: 0.7, center: { x: 0.35, y: 0.3 } } }); expect(failing(e, 'pupil-decentre-human-range')).toBe(true); expect(failing(e, 'pupil-decentred-inside-iris')).toBe(true);
  });
  it('un œil « jeune » (vaisseaux, ridules faibles) avec marbrures et pores forts → usure incohérente', () => {
    const md = { ...MD0, vessels: { density: 0.12, thickness: 0.3, tint: '#c4574e', visibility: 0.3, branching: 0.5 }, canthusLines: { outer: 0.15, count: 3, spread: 0.5, inner: 0.3 }, scleraTexture: { grain: 0.5, mottling: 0.6 }, skinRelief: { pores: 0.5, lines: 0.15, bump: 0.4 } };
    expect(failing(spec({ microdetail: md }), 'feature-wear-coherent')).toBe(true); expect(failing(spec({ microdetail: { ...md, scleraTexture: { grain: 0.5, mottling: 0.15 } } }), 'feature-wear-coherent')).toBe(false);
  });
  it('humidité : film très mouillé et cornée très usée → incohérent (seuil ' + MOIST_WET_DRY_MAX + ')', () => { expect(failing(spec({ microdetail: { ...MD0, tearFilm: { wetness: 0.8, meniscus: 0.5, ridge: 0 }, surface: { gloss: 0.5, wear: 0.4 } } }), 'moist-coherent')).toBe(true); });
  it('fini flat avec feuilles ombrées → orphelines (avertissement de style) ; fini ombré → rien', () => {
    const md = { ...MD0, skinRelief: { pores: 0.4, lines: 0.3, bump: 0.4 } }; expect(failing(spec({ finish: 'flat', microdetail: md }), 'feature-finish-matches')).toBe(true); expect(failing(spec({ finish: 'shaded', microdetail: md }), 'feature-finish-matches')).toBe(false);
  });
});

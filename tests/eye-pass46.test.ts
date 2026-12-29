import { describe, expect, it } from 'vitest';
import { Resvg } from '@resvg/resvg-js';
import { compileScene, generateRandomFace } from '../src';
import { eyeLatents, featureVariationPatch } from '../src/generation/eye-feature-variation';
import { moistWetDryBoundRich, RICH_SALT, richFeaturePatch } from '../src/generation/eye-feature-variation-rich';
import { pruneLidDetail, STAGED } from '../src/generation/eye-lid-prune';
import { generateExtraEye } from '../src/generation/eye-gallery-ext';
import { WEAR_JITTER, WEAR_RANGES, WEAR_RANGES_RICH } from '../src/generation/eye-wear-ranges';
import { EyeSpec } from '../src/schema';
import { verifyEye } from '../src/verify/eye';
import { MOIST_WET_DRY_MAX, WEAR_SPREAD_MAX } from '../src/verify/eye-variation45';
import { checkRichVariation } from '../src/verify/eye-variation46';

type Obj = Record<string, any>;
const rp = (...a: Parameters<typeof richFeaturePatch>): any => richFeaturePatch(...a);
const OPT = { eyeSource: 'extended4', eyeLidDetail: 'auto' } as const;
const face = (seed: number, extra: Obj = {}, finish: 'shaded' | 'flat' | 'cel' = 'shaded', scale = 3): any => generateRandomFace(seed, { id: 'f', transform: { x: 400, y: 420, scale }, ...OPT, eyeFinish: finish, ...extra } as never);
const eyesOf = (f: any): any[] => f.objects.filter((o: any) => o.kind === 'eye');
const base = (): any => EyeSpec.parse({ ...generateExtraEye(6), id: 'p' });
const rich = (seed: number, lat: Obj, finish: 'shaded' | 'flat' | 'cel' = 'shaded', e: any = base()): any => featureVariationPatch(seed, finish, e, 260, undefined, lat, 'rich');
const auto = (seed: number, lat: Obj, e: any = base()): any => featureVariationPatch(seed, 'shaded', e, 260, undefined, lat, 'auto');
const get = (o: Obj, p: string): any => p.split('.').reduce((a: any, k) => (a == null ? a : a[k]), o);

describe('passe 46 — le mode rich est un ajout : auto garde ses valeurs', () => {
  it('auto : aucun levier de la passe 46 (ni apparence, ni liner, ni réponse pupillaire)', () => {
    for (let s = 1; s <= 30; s++) { const p = auto(s, {}); expect(p.appearance ?? null, `graine ${s}`).toBeNull(); expect(p.lids?.liner ?? null).toBeNull(); expect(p.pupil?.response ?? null).toBeNull(); }
  });
  it('rich recale les feuilles de auto (même graine, mêmes latents) : classement conservé, plage élargie', () => {
    for (const leaf of ['microdetail.vessels.density', 'microdetail.skinRelief.lines', 'microdetail.canthusLines.outer']) {
      const a = [0, 0.25, 0.5, 0.75, 1].map((w) => get(auto(11, { wear: w }), leaf)); const r = [0, 0.25, 0.5, 0.75, 1].map((w) => get(rich(11, { wear: w }), leaf));
      expect(r[4]! - r[0]!, leaf).toBeGreaterThan(a[4]! - a[0]!);   // plage plus large
      for (let i = 1; i < 5; i++) expect(r[i]! >= r[i - 1]! - 0.03, `${leaf} reste croissant avec l’usure`).toBe(true);
    }
  });
  it('wear = 0 / 1 : les feuilles restent dans WEAR_RANGES_RICH à ± 0,1 de plage', () => {
    const R = WEAR_RANGES_RICH;
    for (const w of [0, 1]) for (let s = 1; s <= 20; s++) { const md = rich(s, { wear: w }).microdetail; const [lo, hi] = R.canthusOuter; const o = md.canthusLines?.outer; if (o) { expect(o).toBeGreaterThanOrEqual(lo - 0.1 * (hi - lo) - 0.011); expect(o).toBeLessThanOrEqual(hi + 0.1 * (hi - lo) + 0.011); } const [vl, vh] = R.vesselDensity; expect(md.vessels?.density ?? 0).toBeLessThanOrEqual(vh + 0.1 * (vh - vl) + 0.011); }
  });
  it('flat / cel : trait d’encre des ridules plafonné à 0,5, ombre de paupière non posée en flat', () => {
    for (let s = 1; s <= 20; s++) { for (const f of ['flat', 'cel'] as const) { const p = rich(s, { wear: 1 }, f); if (p.microdetail?.canthusLines) expect(p.microdetail.canthusLines.outer).toBeLessThanOrEqual(0.5); } expect(rich(s, { wear: 1, moist: 1 }, 'flat').appearance?.shading?.castShadow ?? 0).toBe(0); }
  });
});

describe('passe 46 — couplages (une graine, deux latents)', () => {
  it('humidité : reflets plus forts et plus grands, bande de lumière seulement quand mouillé', () => {
    for (let s = 1; s <= 15; s++) { const dry = rich(s, { moist: 0 }).appearance, wet = rich(s, { moist: 1 }).appearance; expect(wet.reflection.intensity).toBeGreaterThan(dry.reflection.intensity + 0.25); expect(wet.reflection.size).toBeGreaterThan(dry.reflection.size + 0.2); expect(dry.shading.highlightBand).toBe(0); }
  });
  it('usure : ombre de paupière plus creusée (fini ombré)', () => { for (let s = 1; s <= 15; s++) expect(rich(s, { wear: 1 }).appearance.shading.castShadow).toBeGreaterThan(rich(s, { wear: 0 }).appearance.shading.castShadow + 0.5); });
  it('usure : le limbe de l’iris perd de la force (arc sénile) quand l’iris en a un', () => {
    const e = base(); const lim = get(e, 'iris.detail.limbal.strength'); if (typeof lim !== 'number') return;
    let drop = 0; for (let s = 1; s <= 15; s++) drop += get(rich(s, { wear: 0 }), 'iris.detail.limbal.strength') - get(rich(s, { wear: 1 }), 'iris.detail.limbal.strength'); expect(drop / 15).toBeGreaterThan(0.05);
  });
  it('réponse pupillaire : circulaire sur pupille ronde, à fente sur fente, lumière 0,36–0,64, même tirage pour les deux yeux', () => {
    let n = 0;
    for (let s = 1; s <= 40; s++) { const e = base(); for (const shape of ['round', 'slit_vertical', 'slit_horizontal'])   /* passe 54 : 40 graines (30 avant) — plus de familles à pupille invisible dans rich, même minimum d’yeux comptés */  { const p = rp(s, 'shaded', { ...e, pupil: { ...e.pupil, shape } } as never, 260, eyeLatents(s), {}); const r = p.pupil?.response; if (!r || r.model === 'fixed') continue;   /* 'fixed' = défaut du schéma, rien n'a été tiré (l'œil échangé recopie le défaut) */  if (p.pupil?.shape !== undefined && p.pupil.shape !== shape) continue;   /* passe 50 : une famille à pupille INVISIBLE (lune, roue, soleil) n'a pas de réponse pupillaire à tirer ('fixed') */ if (p.pupil?.visible === false) continue;   /* passe 47 : une silhouette organique tirée ensuite (lentille, goutte…) a sa propre réponse */ n++; expect(r.model).toBe(shape === 'round' ? 'circular' : shape === 'slit_vertical' ? 'vertical_slit' : 'horizontal_slit'); expect(r.light).toBeGreaterThanOrEqual(0.36); expect(r.light).toBeLessThanOrEqual(0.64); } }
    expect(n).toBeGreaterThan(40);
    for (const s of [3, 8]) { const [l, r] = eyesOf(face(s, { eyeFeatureVariation: 'rich' })); expect(l.pupil.response ?? null).toEqual(r.pupil.response ?? null); }
  }, 150_000);
  it('cils du bas plus courts et plus fins que ceux du haut ; dispersion qui monte avec l’usure', () => {
    const e = base(); const withLower = { ...e, lashes: { ...e.lashes, lower: { ...e.lashes.lower, count: 5, length: 0.07, thickness: 0.3 } } };
    for (let s = 1; s <= 20; s++) { const p = rp(s, 'shaded', withLower as never, 260, eyeLatents(s), {}); const lo = p.lashes.lower; expect(lo.length).toBeLessThanOrEqual(e.lashes.upper.length * 0.85 + 0.011); expect(lo.thickness).toBeLessThanOrEqual(e.lashes.upper.thickness * 0.9 + 0.011); }
    const disp = (w: number): number => [1, 2, 3, 4, 5, 6, 7, 8].reduce((a, s) => a + rp(s, 'shaded', withLower as never, 260, { wear: w, moist: 0.5 }, {}).lashes.lower.positionDispersion, 0) / 8; expect(disp(1)).toBeGreaterThan(disp(0) + 0.1);
  });
  it('liner : environ 18 % des yeux, jamais sur un œil qui en a déjà un', () => {
    const e = base(); let k = 0; for (let s = 1; s <= 400; s++) if (rp(s, 'shaded', e as never, 260, eyeLatents(s), {}).lids?.liner) k++; expect(k / 400).toBeGreaterThan(0.12); expect(k / 400).toBeLessThan(0.25);
    const withLiner = { ...e, lids: { ...e.lids, liner: { thickness: 1 } } }; for (let s = 1; s <= 50; s++) expect(rp(s, 'shaded', withLiner as never, 260, eyeLatents(s), {}).lids?.liner?.thickness ?? 1).toBe(1);
  });
  it('flux de tirage second : changer le sel change les leviers ajoutés mais pas ceux de auto', () => { expect(RICH_SALT).toBeGreaterThan(0); expect(auto(5, {}).microdetail).toEqual(featureVariationPatch(5, 'shaded', base(), 260, undefined, {}).microdetail); });
});

describe('passe 46 — seuils dérivés, plus interprétés', () => {
  it('WEAR_SPREAD_MAX = 2 × jitter + 0,05 ; écart observé ≤ seuil sur 200 graines × 3 usures', () => {
    expect(WEAR_SPREAD_MAX).toBeCloseTo(2 * WEAR_JITTER + 0.05, 10); const R = WEAR_RANGES_RICH; let worst = 0;
    for (let s = 1; s <= 200; s++) for (const wear of [0, 0.5, 1]) { const md = rich(s, { wear }).microdetail; const n = (v: number, r: readonly [number, number]): number => (v - r[0]) / (r[1] - r[0]); const w = [md.vessels?.density && n(md.vessels.density, R.vesselDensity), md.canthusLines?.outer && n(md.canthusLines.outer, R.canthusOuter), md.skinRelief?.lines && n(md.skinRelief.lines, R.skinLines), md.scleraTexture?.mottling && n(md.scleraTexture.mottling, R.mottling)].filter((v) => typeof v === 'number') as number[]; if (w.length >= 3) worst = Math.max(worst, Math.max(...w) - Math.min(...w)); }
    expect(worst).toBeLessThanOrEqual(WEAR_SPREAD_MAX);
  });
  it('MOIST_WET_DRY_MAX = maximum exact de humidité × usure de surface du générateur riche', () => {
    expect(MOIST_WET_DRY_MAX).toBe(moistWetDryBoundRich()); let worst = 0;
    for (let s = 1; s <= 100; s++) for (const wear of [0, 1]) for (let m = 0; m <= 10; m++) { const md = rich(s, { wear, moist: m / 10 }).microdetail; worst = Math.max(worst, md.tearFilm.wetness * md.surface.wear); }
    expect(worst).toBeLessThanOrEqual(MOIST_WET_DRY_MAX); expect(WEAR_RANGES_RICH.vesselDensity[1]).toBeGreaterThan(WEAR_RANGES.vesselDensity[1]);
  });
});

describe('passe 46 — vérification G/A/S des leviers ajoutés', () => {
  const warns = (e: any): string[] => { const s = EyeSpec.parse({ ...e, id: 'v' }); return checkRichVariation(s, 0.3).filter((c) => !c.ok).map((c) => c.id); };
  it('modèle de réponse incohérent avec la forme de pupille', () => { const e = base(); expect(warns({ ...e, pupil: { ...e.pupil, shape: 'slit_vertical', response: { model: 'circular', light: 0.5, follow: 0 } } })).toContain('pupil-response-matches-shape'); expect(warns({ ...e, pupil: { ...e.pupil, shape: 'round', response: { model: 'circular', light: 0.5, follow: 0 } } })).not.toContain('pupil-response-matches-shape'); });
  it('cils du bas plus longs ou plus épais que ceux du haut', () => { const e = base(); const bad = { ...e, lashes: { ...e.lashes, upper: { ...e.lashes.upper, count: 10, length: 0.2, thickness: 0.5 }, lower: { ...e.lashes.lower, count: 4, length: 0.4, thickness: 0.9 } } }; expect(warns(bad)).toEqual(expect.arrayContaining(['lashes-lower-shorter-than-upper', 'lashes-lower-finer-than-upper'])); });
  it('ombre de paupière posée en fini flat = orphelin signalé', () => { const e = base(); expect(warns({ ...e, finish: 'flat', appearance: { shading: { castShadow: 0.6 } } })).toContain('cast-shadow-inert-flat'); expect(warns({ ...e, finish: 'shaded', appearance: { shading: { castShadow: 0.6 } } })).not.toContain('cast-shadow-inert-flat'); });
});

describe('passe 46 — élagage en échelle des ridules de canthi', () => {
  it('STAGED : l’arc interne part d’abord, l’éventail externe est gardé (graine 4, œil gauche, taille réelle)', () => {
    expect(STAGED.has('canthus-lines-outside-opening')).toBe(true);
    const f = face(4, { eyeFeatureVariation: null }); const o = eyesOf(f).find((x) => x.id.endsWith('eye-left'))!; const px = o.shape.width * o.transform.scale * 3;
    const un = { ...o, ...featureVariationPatch(4, 'shaded', o, px, undefined, undefined, 'rich') }; const { eye, pruned } = pruneLidDetail(un as never, { transform: { ...o.transform, scale: o.transform.scale * 3 } }) as any;
    expect(pruned).toContain('canthus-lines-outside-opening'); expect(eye.microdetail.canthusLines.inner).toBe(0); expect(eye.microdetail.canthusLines.outer).toBeGreaterThan(0);
    const r = verifyEye(EyeSpec.parse({ ...eye, transform: { ...o.transform, scale: o.transform.scale * 3 }, id: 'x' })); expect([...r.failures, ...r.warnings].filter((c) => c.id.startsWith('canthus-lines-outside') || c.id === 'canthus-side')).toEqual([]);
  }, 120_000);
});

describe('passe 46 — mesures sur visages complets (fini ombré, échelle 3)', { timeout: 400_000 }, () => {
  const seeds = [2, 5, 9, 14, 21, 30];
  it('rich est plus visible que auto : ≥ 15 % des pixels de l’œil diffèrent (médiane), auto→rich', () => {
    const raw = (o: any): Uint8Array => { const e = JSON.parse(JSON.stringify(o)); delete e.transform; delete e.place; const r: any = compileScene({ width: 700, height: 500, background: '#f4ede6', objects: [{ ...e, id: 'a', transform: { x: 350, y: 250, scale: 3 } }] } as never); return new Resvg(r.svg, { fitTo: { mode: 'width', value: 700 } }).render().pixels; };
    const share = (a: Uint8Array, b: Uint8Array): number => { let n = 0, m = 0; for (let i = 0; i < a.length; i += 4) { if (a[i] !== 244 || a[i + 1] !== 237 || a[i + 2] !== 230) m++; if (Math.max(Math.abs(a[i]! - b[i]!), Math.abs(a[i + 1]! - b[i + 1]!), Math.abs(a[i + 2]! - b[i + 2]!)) > 12) n++; } return m ? n / m : 0; };
    const d = seeds.map((s) => share(raw(eyesOf(face(s, { eyeFeatureVariation: 'auto' }))[0]), raw(eyesOf(face(s, { eyeFeatureVariation: 'rich' }))[0]))).sort((x, y) => x - y);
    expect((d[2]! + d[3]!) / 2).toBeGreaterThan(0.15);
  });
  it('aucune règle de verifyEye en échec en plus avec rich (ombré : 6 visages × 2 yeux ; flat : 4 visages)', () => {
    const tally = (a: any[]): Record<string, number> => { const t: Record<string, number> = {}; for (const e of a) for (const c of verifyEye(EyeSpec.parse({ ...e, id: 'e' })).checks.filter((c) => !c.ok)) t[c.id] = (t[c.id] ?? 0) + 1; return t; };
    for (const [fin, ss] of [['shaded', seeds], ['flat', seeds.slice(0, 4)]] as const) {
      const on = tally(ss.flatMap((s) => eyesOf(face(s, { eyeFeatureVariation: 'rich' }, fin)))); const off = tally(ss.flatMap((s) => eyesOf(face(s, {}, fin))));
      const worse = Object.keys(on).filter((k) => (on[k] ?? 0) > (off[k] ?? 0)); expect(worse, `${fin} : ${worse.map((k) => `${k} ${off[k] ?? 0}→${on[k]}`).join(', ')}`).toEqual([]);
    }
  });
  it('les leviers ajoutés sont posés sur les yeux du visage (réponse pupillaire, apparence, cils du bas)', () => {
    const es = [2, 5, 9, 14, 21, 30, 33, 40].flatMap((s) => eyesOf(face(s, { eyeFeatureVariation: 'rich' })));
    expect(es.filter((e) => e.pupil?.response && e.pupil.response.model !== 'fixed').length).toBeGreaterThan(3); expect(es.filter((e) => e.appearance?.reflection).length).toBeGreaterThan(8);
    expect(es.filter((e) => e.appearance?.light).length, 'la teinte d’ombre de la tête (eyeShade) est conservée à côté de l’apparence variée').toBeGreaterThan(8);
  });
});

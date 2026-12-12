import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { describe, expect, it } from 'vitest';
import { compileScene } from '../src';
import { lightenKeepHue } from '../src/core/color';
import { caruncleRadiusX, caruncleSizeForRx, openingGeometry, openingPolygon } from '../src/geometry/eye';
import { applyIrisPreset, extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { applyCanthusMeasure } from '../src/generation/eye-canthus-fit';
import { PHOTO2_IRIS_MEASURES, photoIrisFamily2 } from '../src/generation/eye-iris-families-photo2';
import { mulberry32 } from '../src/core/prng';
import { SKIN_LIGHT_CHROMA_CAP, SOFT_STOPS, softEdgeStepRatio, softFalloff, softStops } from '../src/render/eye/soft-falloff';
import { EyeSpec } from '../src/schema';
import { CARUNCLE_MAX } from '../src/schema/eye-canthi-fold';
import { verifyEye } from '../src/verify/eye';
import { checkOrbitTone, EDGE_STEP_MAX, HUE_KEEP_MIN } from '../src/verify/eye-orbit-tone';

/** Passe 33 : « tache claire à bords nets » (orbite malar + soulèvement de joue : dégradé sans coude, ton qui garde la teinte), caroncule d'ice non plafonnée (CARUNCLE_MAX), couche de vérification dédiée. */
const W = 300; const H = 220;
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const SKINS: Record<string, string> = { claire: '#eec9ad', mate: '#b07a52', foncee: '#6e4429' };
const plain = (malar: number, lift: number): any => {
  const e: any = generateExtra2Eye(baseIdx); e.microdetail = null; e.eyebrow = null; e.lashes = { upper: { count: 0 }, lower: { count: 0 } }; delete e.transform;
  e.lids = { ...(e.lids ?? {}), crease: { height: 0.25, depth: 0.7 }, thickness: 0.07, lower: { bulge: 0.3, crease: null } };
  e.periocular = { visibility: 1, volume: 0.7, transition: 0.5, orbit: { brow: 0, malar }, cheekJoin: { shadow: 0, lift } }; return e;
};
const px = (e: any, skin: string): { d: Uint8Array } => {
  const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const k = 140 / openingGeometry(p.shape, p.canthi).w;
  const r: any = compileScene({ width: W, height: H, background: skin, objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: 150, y: 90, scale: k } }] } as never);
  return { d: new Resvg(r.svg, { fitTo: { mode: 'zoom', value: 2 } }).render().pixels as Uint8Array };
};
const lum = (d: Uint8Array, i: number): number => 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
const sat = (d: Uint8Array, i: number): number => { const M = Math.max(d[i]!, d[i + 1]!, d[i + 2]!), m = Math.min(d[i]!, d[i + 1]!, d[i + 2]!); return M ? (M - m) / M : 0; };
/** Contribution d'UNE zone claire (avec − sans), sous l'œil : pic, palier au bord (dernier pas / pas max le long de la colonne du pic) et saturation conservée au pic. */
const zone = (skin: string, malar: number, lift: number): { peak: number; edgeStep: number; satRatio: number } => {
  const a = px(plain(malar, lift), skin).d, b = px(plain(0, 0), skin).d; const Wp = W * 2; const Hp = H * 2; const y0 = 262;
  let mx = 0, kx = 0; const diff = (x: number, y: number): number => lum(a, (y * Wp + x) * 4) - lum(b, (y * Wp + x) * 4);
  for (let y = y0; y < Hp; y++) for (let x = 0; x < Wp; x++) { const v = diff(x, y); if (v > mx) { mx = v; kx = x; } }
  const col: number[] = []; for (let y = y0; y < Hp; y++) col.push(diff(kx, y));
  const on = col.map((v, i) => (v > 0.03 * mx ? i : -1)).filter((i) => i >= 0); const sl = col.slice(on[0], on[on.length - 1]! + 1).map((v, i, c) => (i ? Math.abs(v - c[i - 1]!) : 0));
  let sa = 0, sb = 0, n = 0; for (let y = y0; y < Hp; y++) for (let x = 0; x < Wp; x++) if (diff(x, y) > 0.6 * mx) { const i = (y * Wp + x) * 4; sa += sat(a, i); sb += sat(b, i); n++; }
  return { peak: mx, edgeStep: sl[sl.length - 1]! / Math.max(...sl), satRatio: sa / sb };
};

describe('profil de dégradé doux (soft-falloff.ts)', () => {
  it('se ferme (1 au centre, 0 au bord), décroît sans à-coup, et son dernier pas est ≤ 0,3 du pas maximal (le dégradé linéaire historique : 1)', () => {
    expect(softFalloff(0)).toBe(1); expect(softFalloff(1)).toBeCloseTo(0, 12);
    for (let i = 1; i <= 40; i++) expect(softFalloff(i / 40)).toBeLessThanOrEqual(softFalloff((i - 1) / 40) + 1e-12);
    expect(softEdgeStepRatio()).toBeLessThanOrEqual(EDGE_STEP_MAX); expect(softEdgeStepRatio()).toBeLessThan(0.3);
    const linear = Array.from({ length: SOFT_STOPS }, () => 1 / SOFT_STOPS); expect(linear[SOFT_STOPS - 1]! / Math.max(...linear)).toBe(1);
  });
  it('softStops : SOFT_STOPS + 1 arrêts, opacité = alpha au centre, 0 au bord', () => {
    const s = softStops('#aabbcc', 0.6); expect(s).toHaveLength(SOFT_STOPS + 1); expect(s[0]).toContain('0.6'); expect(s[s.length - 1]).toMatch(/stop-opacity="0"/);
  });
});

describe('tache claire : orbite malar et soulèvement de joue, PIXELS (3 peaux)', () => {
  for (const [name, skin] of Object.entries(SKINS)) {
    it(`${name} : pas de palier au bord (≤ ${EDGE_STEP_MAX}) et teinte conservée au pic (≥ 0,45 de la saturation de la peau ; l'ancien mélange vers le blanc : 0,31 à 0,51)`, () => {
      for (const [m, l] of [[0, 1], [1, 0]] as const) { const z = zone(skin, m, l); expect(z.peak, `${name} ${m}/${l} : le pic existe`).toBeGreaterThan(8); expect(z.edgeStep, `${name} ${m}/${l} palier`).toBeLessThanOrEqual(EDGE_STEP_MAX); expect(z.satRatio, `${name} ${m}/${l} teinte`).toBeGreaterThanOrEqual(0.45); }
    }, 60000);
  }
});

describe('ton des zones claires : lightenKeepHue avec plafond de chroma', () => {
  const chroma = (h: string): number => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
  it('sans plafond : comportement historique (octet pour octet) ; avec le plafond, la chroma ne dépasse JAMAIS celle de la peau et reste ≥ HUE_KEEP_MIN', () => {
    for (const s of ['#eec9ad', '#b07a52', '#6e4429', '#8d5524', '#f4d9c6', '#e6e2d8']) for (const t of [0.6, 0.85]) {
      expect(lightenKeepHue(s, t)).toBe(lightenKeepHue(s, t, Infinity));
      const c = chroma(lightenKeepHue(s, t, SKIN_LIGHT_CHROMA_CAP)); expect(c).toBeLessThanOrEqual(chroma(s) * SKIN_LIGHT_CHROMA_CAP + 1); expect(c / chroma(s)).toBeGreaterThanOrEqual(HUE_KEEP_MIN);
    }
  });
  it('le plafond ne change que les peaux dont l\'éclat serait plus saturé que la peau (foncée : oui ; claire : non, déjà sous le plafond)', () => {
    expect(lightenKeepHue('#eec9ad', 0.85, 1)).toBe(lightenKeepHue('#eec9ad', 0.85)); expect(lightenKeepHue('#6e4429', 0.85, 1)).not.toBe(lightenKeepHue('#6e4429', 0.85));
  });
});

describe('caroncule d\'ice (10b) : le plafond de 1 est levé', () => {
  const cj = JSON.parse(readFileSync('references/eyes/measures-canthi.json', 'utf8')).refs;
  const ice = (): any => { const e: any = generateExtra2Eye(baseIdx); delete e.transform; return applyIrisPreset(e, photoIrisFamily2('ice-star', mulberry32(5)), 'almond', false); };
  it('schéma : 1,5 accepté, au-delà refusé ; la plage 0–1 est prolongée LINÉAIREMENT (rayon continu en 1)', () => {
    const E = (c: number): any => EyeSpec.safeParse({ kind: 'eye', id: 'e', canthi: { inner: { caruncle: c } } });
    expect(E(CARUNCLE_MAX).success).toBe(true); expect(E(CARUNCLE_MAX + 0.01).success).toBe(false); expect(E(-0.01).success).toBe(false);
    expect(caruncleRadiusX(100, 1.2) - caruncleRadiusX(100, 1)).toBeCloseTo(caruncleRadiusX(100, 1) - caruncleRadiusX(100, 0.8), 10);
    expect(caruncleSizeForRx(100, caruncleRadiusX(100, 1.3))).toBeCloseTo(1.3, 10); expect(caruncleSizeForRx(100, 1e6)).toBe(CARUNCLE_MAX);
  });
  const drawnRx = (e: any): { rx: number; R: number; w: number } => {
    const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' });
    const r: any = compileScene({ width: W, height: H, background: '#eec9ad', objects: [{ kind: 'eye', ...e, id: 'e', transform: { x: 150, y: 90, scale: 1 } }] } as never);
    const m = (r.svg as string).match(/<ellipse id="e-caruncle"[^>]*\brx="([\d.]+)"/);   // passe 40 : demi-ellipse centrée sur le canthus, `rx` = longueur visible = largeur mesurée expect(m).not.toBeNull();
    return { rx: Number(m![1]), R: p.iris.radius * p.shape.height, w: p.shape.width };
  };
  it('œil à iris standard : la taille posée dépasse 1 et la largeur DESSINÉE (ellipse du SVG) est la largeur mesurée 0,365 R à ± 3 % (avant : plafonnée à 0,08 w)', () => {
    const e: any = applyCanthusMeasure({ kind: 'eye', id: 'x' } as never, PHOTO2_IRIS_MEASURES['ice-star'].canthus) as any;
    expect(e.canthi.inner.caruncle).toBeGreaterThan(1.2); expect(e.canthi.inner.caruncle).toBeLessThan(CARUNCLE_MAX);
    const d = drawnRx(e); expect(Math.abs(d.rx / d.R / cj['10b'].inner.caruncle.widthR - 1)).toBeLessThan(0.03); expect(d.rx / d.w).toBeGreaterThan(0.08);
  });
  it('œil de galerie à très grand iris (R = 0,375 w) : la taille demandée (≈ 2,1) dépasse la plage humaine, le plafond CARUNCLE_MAX est tenu (0,106 w, soit 77 % de la mesure au lieu de 58 %)', () => {
    const e = ice(); expect(e.canthi.inner.caruncle).toBe(CARUNCLE_MAX);
    const d = drawnRx(e); expect(d.rx / d.w).toBeCloseTo(2 * caruncleRadiusX(1, CARUNCLE_MAX), 3); expect(d.rx / d.R / cj['10b'].inner.caruncle.widthR).toBeGreaterThan(0.7);
  });
  it('les yeux de 0 à 1 sont inchangés : le rayon de caroncule 0,5 est celui d\'avant (0,04 w × 0,675)', () => { expect(caruncleRadiusX(100, 0.5)).toBeCloseTo(100 * 0.04 * 0.675, 12); expect(caruncleRadiusX(100, 1)).toBeCloseTo(4, 12); });
});

describe('couche de vérification (eye-orbit-tone.ts)', () => {
  const withOrbit = (): any => { const e = plain(0.6, 0.5); const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); return p; };
  it('œil avec orbite + soulèvement : les cinq règles de ton / bord / caroncule sont présentes et passent', () => {
    const p = withOrbit(); const g = openingGeometry(p.shape, p.canthi); const ids = checkOrbitTone(p, g, openingPolygon(g)).map((c) => c.id);
    for (const id of ['orbit-falloff-closed', 'orbit-edge-soft', 'orbit-light-keeps-hue', 'orbit-light-not-enriched', 'caruncle-inside-opening', 'caruncle-width-human', 'caruncle-within-schema']) expect(ids).toContain(id);
    expect(checkOrbitTone(p, g, openingPolygon(g)).filter((c) => !c.ok)).toEqual([]);
    const v = verifyEye(p); expect(v.ok, JSON.stringify(v.checks?.filter((c: any) => !c.ok && c.severity !== 'warn'))).toBe(true); expect(v.checks?.some((c: any) => c.id === 'orbit-edge-soft')).toBe(true);
  });
  it('sans périoculaire : aucune règle de ton (inerte) ; la caroncule reste vérifiée', () => {
    const e: any = generateExtra2Eye(baseIdx); delete e.transform; e.periocular = null; const p: any = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const g = openingGeometry(p.shape, p.canthi);
    const ids = checkOrbitTone(p, g, openingPolygon(g)).map((c) => c.id); expect(ids.some((i) => i.startsWith('orbit-'))).toBe(false); expect(ids).toContain('caruncle-width-human');
  });
  it('contrôles négatifs : une caroncule hors plage humaine (2,0) et une hors ouverture sont REFUSÉES', () => {
    const p = withOrbit(); const g = openingGeometry(p.shape, p.canthi); const big = { ...p, canthi: { ...p.canthi, inner: { ...p.canthi.inner, caruncle: 2 } } };
    const bad = checkOrbitTone(big, g, openingPolygon(g)).filter((c) => !c.ok).map((c) => c.id); expect(bad).toContain('caruncle-width-human'); expect(bad).toContain('caruncle-within-schema');
    expect(checkOrbitTone(p, g, [{ x: 1e6, y: 1e6 }, { x: 1e6 + 1, y: 1e6 }, { x: 1e6, y: 1e6 + 1 }]).filter((c) => !c.ok).map((c) => c.id)).toContain('caruncle-inside-opening');
  });
});

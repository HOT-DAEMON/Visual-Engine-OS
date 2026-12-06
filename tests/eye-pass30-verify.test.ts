import { describe, expect, it } from 'vitest';
import { openingGeometry } from '../src/geometry/eye';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { EyeSpec } from '../src/schema';
import { checkCompression, checkInnerVisibility, checkOrbit } from '../src/verify/eye-compression-orbit';
import { verifyEye } from '../src/verify/eye';

/** Couche de vérification de la passe 30 : chaque règle se déclenche sur un cas fautif et se tait sur un cas sain (géométrie / anatomie / style). */
const idx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const mk = (patch?: (e: any) => void): EyeSpec => { const e: any = generateExtra2Eye(idx); e.microdetail = null; e.lids = { ...(e.lids ?? {}), crease: { height: 0.3, depth: 0.7 }, lower: { bulge: 0.5, crease: null } }; e.transform = { x: 0, y: 0, scale: 1 }; patch?.(e); return EyeSpec.parse({ kind: 'eye', ...e, id: 'v' }); };
const ring = (g: any, r: number) => Array.from({ length: 24 }, (_, i) => ({ x: g.bbox.x + g.bbox.w / 2 + r * Math.cos((i / 24) * Math.PI * 2), y: g.bbox.y + g.bbox.h / 2 + r * Math.sin((i / 24) * Math.PI * 2) }));
const gOf = (e: EyeSpec) => openingGeometry(e.shape, e.canthi);
const ids = (cs: { id: string; ok: boolean }[]) => cs.filter((c) => !c.ok).map((c) => c.id);
const PERI = { visibility: 1, volume: 0.6, transition: 0.5, cheekJoin: { shadow: 0.5, lift: 0.3 } };

describe('vérification : compression des paupières', () => {
  const comp = (c: any, p?: (e: any) => void) => mk((e) => { e.lids.compression = c; e.periocular = PERI; p?.(e); });
  it('sain : aucun contrôle en échec, G/A/S présents', () => {
    const e = comp({ upper: 0.6, lower: 0.6, follow: 0 }); const cs = checkCompression(e, gOf(e), ring(gOf(e), 0.01), undefined, null, 1);
    expect(ids(cs)).toEqual([]); expect(new Set(cs.map((c) => c.layer))).toEqual(new Set(['geometry', 'anatomy', 'style']));
    expect(verifyEye(e).failures).toEqual([]);
  });
  it('géométrie : un pli du raccord qui entre dans l’ouverture est une ERREUR', () => {
    const e = comp({ upper: 0, lower: 1, follow: 0 }); const g = gOf(e);
    const bad = checkCompression(e, g, ring(g, 400), undefined, null, 1);   // « ouverture » énorme : les plis y sont
    expect(bad.find((c) => c.id === 'compression-lower-outside-opening')!.ok).toBe(false); expect(bad.find((c) => c.id === 'compression-lower-outside-opening')!.severity).toBe('error');
  });
  it('anatomie : compression trop forte, plis hors de la bande de raccord', () => {
    const e = comp({ upper: 1, lower: 1, follow: 0 }); const w = checkCompression(e, gOf(e), ring(gOf(e), 0.01), undefined, null, 1);
    expect(ids(w)).toContain('compression-human-range'); expect(w.find((c) => c.id === 'compression-human-range')!.severity).toBe('warn');
    const tight = comp({ upper: 0, lower: 1, follow: 0 }, (x) => { x.periocular = { ...PERI, transition: 0, cheekJoin: { shadow: 0.5, lift: 0.3 } }; });
    expect(checkCompression(tight, gOf(tight), ring(gOf(tight), 0.01), undefined, null, 1).some((c) => c.id === 'compression-folds-in-cheek-band')).toBe(true);
  });
  it('style : sans paupière inférieure, sans pli, `follow` sur un œil ouvert, trait sous un demi-pixel = orphelins (avertissements)', () => {
    const noLower = comp({ upper: 0, lower: 0.5, follow: 0 }, (e) => { e.lids.lower = null; }); expect(ids(checkCompression(noLower, gOf(noLower), [], undefined, null, 1))).toContain('compression-lower-has-lid');
    const noCrease = comp({ upper: 0.5, lower: 0, follow: 0 }, (e) => { e.lids.crease = { height: 0, depth: 0 }; }); expect(ids(checkCompression(noCrease, gOf(noCrease), [], undefined, null, 1))).toContain('compression-upper-has-crease');
    const follow = comp({ upper: 0, lower: 0, follow: 1 }); expect(ids(checkCompression(follow, gOf(follow), [], undefined, null, 1))).toContain('compression-follow-has-squeeze');
    const tiny = comp({ upper: 0.6, lower: 0.6, follow: 0 }); expect(ids(checkCompression(tiny, gOf(tiny), [], undefined, null, 0.05))).toContain('compression-separated');
    expect(checkCompression(mk(), gOf(mk()), [], undefined, null, 1)).toEqual([]);   // feuille éteinte : aucun contrôle
  });
});

describe('vérification : orbite anatomique', () => {
  const orb = (o: any, p?: (e: any) => void) => mk((e) => { e.periocular = { ...PERI, volume: 0.7, orbit: o }; p?.(e); });
  it('sain : aucun échec, G/A/S présents ; éteint : aucun contrôle', () => {
    const e = orb({ brow: 0.6, malar: 0.6 }); const cs = checkOrbit(e, gOf(e), ring(gOf(e), 0.01), false);
    expect(ids(cs)).toEqual([]); expect(new Set(cs.map((c) => c.layer))).toEqual(new Set(['geometry', 'anatomy', 'style']));
    expect(checkOrbit(mk((x) => { x.periocular = PERI; }), gOf(e), [], false)).toEqual([]);
  });
  it('géométrie : une zone dont le centre est dans l’ouverture est une ERREUR', () => {
    const e = orb({ brow: 0.6, malar: 0.6 }); const bad = checkOrbit(e, gOf(e), ring(gOf(e), 600), false);
    expect(bad.find((c) => c.id === 'orbit-centers-outside-opening')).toMatchObject({ ok: false, severity: 'error' });
  });
  it('style : volume nul, fini plat, poids trop faible = orphelins ; anatomie : poids de caricature', () => {
    const noVol = orb({ brow: 0.6, malar: 0.6 }, (x) => { x.periocular.volume = 0; }); expect(ids(checkOrbit(noVol, gOf(noVol), ring(gOf(noVol), 0.01), false))).toContain('orbit-has-volume');
    const e = orb({ brow: 0.6, malar: 0.6 }); expect(ids(checkOrbit(e, gOf(e), ring(gOf(e), 0.01), true))).toContain('orbit-flat-inert');
    const faint = orb({ brow: 0.01, malar: 0.01 }); expect(ids(checkOrbit(faint, gOf(faint), ring(gOf(faint), 0.01), false))).toEqual(expect.arrayContaining(['orbit-brow-visible', 'orbit-malar-visible']));
    const huge = orb({ brow: 1, malar: 1 }); expect(ids(checkOrbit(huge, gOf(huge), ring(gOf(huge), 0.01), false))).toContain('orbit-human-range');
  });
});

describe('vérification : visibilité du canthus interne', () => {
  const vis = (v: number | null, car = 0.8, fold = 0) => mk((e) => { e.canthi.inner = { ...e.canthi.inner, caruncle: car, plica: null, visibility: v }; e.epicanthicFold = { amount: fold, reach: 0.6 }; });
  it('sain / éteint / orphelin', () => {
    expect(ids(checkInnerVisibility(vis(0.8)))).toEqual([]); expect(checkInnerVisibility(vis(null))).toEqual([]);
    expect(ids(checkInnerVisibility(vis(0.8, 0)))).toContain('inner-visibility-has-target');
    expect(ids(checkInnerVisibility(vis(0.08, 0.8, 1)))).toContain('inner-visibility-visible');   // 0,08 × (1 − 0,5) = 0,04 < 0,05 → à peine visible
    expect(new Set(checkInnerVisibility(vis(0.8, 0.8, 0.5)).map((c) => c.layer))).toEqual(new Set(['geometry', 'anatomy', 'style']));
  });
});

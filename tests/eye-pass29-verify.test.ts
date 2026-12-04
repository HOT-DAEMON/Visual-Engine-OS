import { describe, expect, it } from 'vitest';
import { verifyEye } from '../src/verify/eye';
import { checkLidTension } from '../src/verify/eye-lids-canthi';
import { openingGeometry } from '../src/geometry/eye';
import { EyeSpec } from '../src/schema';

/** Passe 29 : couche de vérification « paupières, pli, périoculaire, canthi » — chaque règle a un cas qui la tient ET un cas qui l'échoue. */
const base = (patch: (e: any) => void = () => {}): any => { const e: any = { kind: 'eye', id: 'v', shape: { width: 240, height: 120 }, lids: { crease: { height: 0.3, depth: 0.6 }, thickness: 0.07 }, epicanthicFold: {}, canthi: { inner: { caruncle: 0.6 }, outer: {} } }; patch(e); return e; };
const res = (e: any, id: string) => verifyEye(e).checks.filter((c) => c.id === id);
const one = (e: any, id: string) => { const r = res(e, id); expect(r, id).toHaveLength(1); return r[0]!; };

describe('couche 29 — tension', () => {
  const ten = (t: any, extra?: (e: any) => void) => base((e) => { e.lids.upper = {}; e.lids.lower = { bulge: 0.7, crease: {} }; e.lids.tension = t; extra?.(e); });
  it('tenue : tension modérée, surfaces hors ouverture, cibles présentes', () => {
    const e = ten({ upper: 0.5, lower: -0.5 });
    for (const id of ['tension-finite', 'tension-outside-opening', 'tension-human-range', 'tension-upper-has-target', 'tension-lower-has-lid', 'tension-upper-visible', 'tension-lower-visible']) expect(one(e, id).ok, id).toBe(true);
  });
  it('échoue : tension extrême (avertissement), tension inférieure sans paupière inférieure, supérieure sans pli ni surface', () => {
    const extreme = one(ten({ upper: 1, lower: 0 }), 'tension-human-range'); expect(extreme.ok).toBe(false); expect(extreme.severity).toBe('warn');
    expect(one(base((e) => { e.lids.tension = { upper: 0, lower: 0.6 }; }), 'tension-lower-has-lid').ok).toBe(false);
    expect(one(base((e) => { e.lids.crease = { height: 0, depth: 0.5 }; e.lids.tension = { upper: 0.6, lower: 0 }; }), 'tension-upper-has-target').ok).toBe(false);
  });
  it('géométrie : un contour qui englobe tout fait échouer `tension-outside-opening`', () => {
    const p = EyeSpec.parse(ten({ upper: 0.5, lower: 0.5 })); const g = openingGeometry(p.shape, p.canthi); const big = [{ x: -1e4, y: -1e4 }, { x: 1e4, y: -1e4 }, { x: 1e4, y: 1e4 }, { x: -1e4, y: 1e4 }];
    expect(checkLidTension(p, g, big, undefined, 1).find((c) => c.id === 'tension-outside-opening')!.ok).toBe(false);
  });
});

describe('couche 29 — pli partiel et bords libres', () => {
  it('pli partiel tenu : ancré au canthus externe, jamais sous l’épicanthus, longueur lisible', () => {
    const e = base((x) => { x.lids.crease = { height: 0.3, depth: 0.6, span: 0.9, continuity: 0.4 }; x.epicanthicFold = { amount: 0.9, reach: 0.8 }; });
    for (const id of ['crease-pieces-finite', 'crease-pieces-in-span', 'crease-anchored-outer', 'crease-clear-of-fold', 'crease-drawn-visible']) expect(one(e, id).ok, id).toBe(true);
  });
  it('pli partiel trop petit pour la taille : orphelin signalé', () => {
    const e = base((x) => { x.microdetail = { lod: { eyePixels: 10 } }; x.lids.crease = { height: 0.3, depth: 0.6, span: 0.2, continuity: 1 }; });
    expect(one(e, 'crease-drawn-visible').ok).toBe(false);
  });
  it('netteté et contraste sont inertes en fini plat ; le halo est lisible sinon', () => {
    const e = (finish: string) => base((x) => { x.finish = finish; x.lids.edge = { upperSharpness: 0.2, lowerProfile: 0, lowerContrast: 0.9 }; });
    expect(one(e('flat'), 'upper-edge-flat-inert').ok).toBe(false); expect(one(e('flat'), 'lower-contrast-flat-inert').ok).toBe(false);
    expect(one(e('shaded'), 'upper-edge-flat-inert').ok).toBe(true); expect(one(e('shaded'), 'upper-edge-halo-visible').ok).toBe(true);
  });
  it('anatomie : le bord inférieur ne dépasse pas l’épaisseur du supérieur', () => {
    const e = (p: number) => base((x) => { x.lids.edge = { upperSharpness: 1, lowerProfile: p, lowerContrast: 0.55 }; });
    expect(one(e(0.3), 'lower-edge-not-thicker-than-upper').ok).toBe(true); expect(one(e(1), 'lower-edge-not-thicker-than-upper').ok).toBe(false);
  });
});

describe('couche 29 — périoculaire, canthi, épicanthus', () => {
  const peri = (p: any, extra?: (e: any) => void) => base((e) => { e.periocular = { visibility: 1, volume: 0.6, transition: 0.5, cheekJoin: { shadow: 0.6, lift: 0.4 }, ...p }; extra?.(e); });
  it('tenue : anneau qui enveloppe l’ouverture, raccord hors ouverture, entre les canthi, joue côté externe', () => {
    const e = peri({}); for (const id of ['periocular-finite', 'periocular-ring-envelops-opening', 'cheek-join-finite', 'cheek-join-outside-opening', 'cheek-join-between-canthi', 'cheek-lift-outer-side', 'cheek-shadow-visible', 'periocular-volume-visible']) expect(one(e, id).ok, id).toBe(true);
  });
  it('échoue : fini plat (anneau et bombement inertes), volume nul sans raccord, ombre trop faible', () => {
    expect(one(peri({}, (e) => { e.finish = 'flat'; }), 'periocular-flat-inert').ok).toBe(false);
    expect(one(peri({}, (e) => { e.finish = 'flat'; }), 'cheek-lift-flat-inert').ok).toBe(false);
    expect(one(peri({ volume: 0, cheekJoin: null }), 'periocular-transition-has-target').ok).toBe(false);
    expect(one(peri({ cheekJoin: { shadow: 0.05, lift: 0 } }), 'cheek-shadow-visible').ok).toBe(false);
  });
  const can = (inner: any, outer: any, extra?: (e: any) => void) => base((e) => { e.canthi = { inner: { caruncle: 0.6, ...inner }, outer: { roundness: 0.5, ...outer } }; extra?.(e); });
  it('canthi tenus : ancrage près du coin, lac et commissure dans l’ouverture, tension visible', () => {
    const e = can({ position: 0.5, depth: 0.8 }, { visibility: 0.8, tension: 0.6 });
    for (const id of ['inner-anchor-near-corner', 'inner-lake-inside-opening', 'inner-lake-visible', 'outer-corner-inside-opening', 'outer-corner-visible', 'outer-tension-visible', 'outer-tension-human-range']) expect(one(e, id).ok, id).toBe(true);
  });
  it('canthi échoués : fini plat, tension sur un coin déjà net, tension extrême', () => {
    expect(one(can({ depth: 0.8 }, { visibility: 0.8 }, (e) => { e.finish = 'flat'; }), 'inner-lake-flat-inert').ok).toBe(false);
    expect(one(can({}, { visibility: 0.8 }, (e) => { e.finish = 'flat'; }), 'outer-corner-flat-inert').ok).toBe(false);
    expect(one(can({}, { roundness: 0, tension: 0.6 }), 'outer-tension-visible').ok).toBe(false);
    expect(one(can({}, { tension: 0.95 }), 'outer-tension-human-range').ok).toBe(false);
  });
  it('épicanthus : la courbure sans pli est orphelin, avec pli elle se lit', () => {
    expect(one(base((e) => { e.epicanthicFold = { amount: 0, curvature: 1 }; }), 'epicanthus-curvature-has-fold').ok).toBe(false);
    const e = base((x) => { x.epicanthicFold = { amount: 0.9, reach: 0.8, curvature: 1 }; });
    expect(one(e, 'epicanthus-curvature-has-fold').ok).toBe(true); expect(one(e, 'epicanthus-curvature-visible').ok).toBe(true);
  });
  it('un œil avec TOUTES les feuilles allumées reste valide (aucune erreur, seulement des avertissements éventuels)', () => {
    const e = base((x) => { x.lids = { crease: { height: 0.3, depth: 0.6, span: 0.8, continuity: 0.5 }, thickness: 0.07, upper: {}, lower: { bulge: 0.5, crease: {} }, tension: { upper: 0.3, lower: -0.3 }, edge: { upperSharpness: 0.5, lowerProfile: 0.3, lowerContrast: 0.7 } }; x.periocular = { volume: 0.6, transition: 0.5, cheekJoin: { shadow: 0.5, lift: 0.4 } }; x.canthi = { inner: { caruncle: 0.6, position: 0.3, depth: 0.5 }, outer: { roundness: 0.4, visibility: 0.5, tension: 0.4 } }; x.epicanthicFold = { amount: 0.5, reach: 0.6, curvature: 0.8 }; });
    const r = verifyEye(e); expect(r.checks.filter((c) => !c.ok && c.severity !== 'warn').map((c) => c.id)).toEqual([]);
  });
});

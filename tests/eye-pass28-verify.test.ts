import { describe, expect, it } from 'vitest';
import { openingGeometry, openingPolygon } from '../src/geometry/eye';
import { extra2Recipes, generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { irisRadii } from '../src/render/eye/helpers';
import { EyeSpec } from '../src/schema';
import { checkEyeSkinSurface } from '../src/verify/eye-skin';
import { verifyEye } from '../src/verify/eye';

/** Passe 28 : la couche de vérification « surface & peau » (limbe 03C, cornée 03E, contact 03H, microrelief 07D) passe sur un œil correct ET échoue quand on la met en défaut. */
const baseIdx = extra2Recipes().findIndex((r) => r.style === 'almond' && r.irisFamily === null);
const eyeOf = (patch?: (e: any) => void): any => { const e: any = generateExtra2Eye(baseIdx); e.microdetail = { ...(e.microdetail ?? {}) }; patch?.(e); return e; };
const full = (e: any): void => { e.microdetail.skinRelief = { pores: 1, lines: 1, bump: 1 }; e.microdetail.lidContact = { depth: 1, lower: 1, softness: 0.5 }; e.microdetail.surface = { gloss: 1, wear: 0.3 }; e.iris = { ...(e.iris ?? {}), detail: { ...((e.iris ?? {}).detail ?? {}), limbal: { width: 0.3, strength: 0.8, sharpness: 0.8 } } }; };
const ctx = (e: any) => { const p = EyeSpec.parse({ kind: 'eye', ...e, id: 'e' }); const g = openingGeometry(p.shape, p.canthi); const { rx, ry } = irisRadii(p); return { p, g, contour: openingPolygon(g, 48), rx, ry }; };
const run = (e: any, o: { contour?: { x: number; y: number }[]; ppu?: number; half?: { x: number; y: number } } = {}) => { const k = ctx(e); return checkEyeSkinSurface(k.p, k.g, o.contour ?? k.contour, { x: 0, y: 0 }, k.rx, k.ry, o.half ?? { x: -0.4, y: -0.5 }, o.ppu ?? 1); };
const byId = (cs: ReturnType<typeof run>, id: string) => cs.find((c) => c.id === id);

describe('vérification « surface & peau » (passe 28)', () => {
  it('œil sans feuille 28 : aucun contrôle ajouté (rapport historique inchangé)', () => { expect(run(eyeOf())).toHaveLength(0); });
  it('œil correct, toutes feuilles allumées : tous les contrôles error passent, et les trois familles sont présentes', () => {
    const cs = run(eyeOf(full)); expect(cs.filter((c) => c.severity === 'error' && !c.ok).map((c) => c.id)).toEqual([]);
    expect(new Set(cs.map((c) => c.layer))).toEqual(new Set(['geometry', 'anatomy', 'style']));
    for (const id of ['skin-relief-outside-opening', 'skin-relief-upper-reach', 'skin-line-parallel-to-lid', 'lid-contact-below-midline', 'gloss-arc-on-light-side', 'wear-veil-bounded', 'limbal-sharpness-visible']) expect(byId(cs, id), id).toBeDefined();
  });
  it('geometry : un contour qui englobe les marques fait échouer « microrelief hors ouverture » (la règle sait échouer)', () => {
    const big = [{ x: -9999, y: -9999 }, { x: 9999, y: -9999 }, { x: 9999, y: 9999 }, { x: -9999, y: 9999 }];
    expect(byId(run(eyeOf(full), { contour: big }), 'skin-relief-outside-opening')!.ok).toBe(false);
    expect(byId(run(eyeOf(full)), 'skin-relief-outside-opening')!.ok).toBe(true);
  });
  it('geometry : œil mi-clos → l’arc spéculaire est coupé par la paupière (avertissement) ; œil ouvert → visible', () => {
    const closed = eyeOf((e) => { full(e); e.shape = { ...e.shape, openness: 0.25 }; }); const open = eyeOf(full);
    expect(byId(run(closed, { half: { x: 0, y: -0.9 } }), 'gloss-arc-visible')!.value).toBeLessThanOrEqual(byId(run(open, { half: { x: 0, y: -0.9 } }), 'gloss-arc-visible')!.value);
  });
  it('anatomy : l’arc est du côté de la source, quelle que soit la direction ; cornée sèche (wear 1) = brillance éteinte', () => {
    for (const half of [{ x: -0.7, y: -0.3 }, { x: 0.6, y: 0.2 }, { x: 0, y: 0 }]) expect(byId(run(eyeOf(full), { half }), 'gloss-arc-on-light-side')!.ok).toBe(true);
    const dry = eyeOf((e) => { e.microdetail.surface = { gloss: 1, wear: 1 }; }); expect(byId(run(dry), 'dry-cornea-no-sharp-gloss')!.ok).toBe(true);
  });
  it('style : à très petite taille (ppu 0,05) les pores et l’arc sont signalés orphelins ; à pleine taille non', () => {
    const tiny = run(eyeOf(full), { ppu: 0.05 }); expect(byId(tiny, 'skin-pore-visible')!.ok).toBe(false); expect(byId(tiny, 'gloss-arc-visible-px')!.ok).toBe(false);
    const norm = run(eyeOf(full), { ppu: 1 }); expect(byId(norm, 'skin-pore-visible')!.ok).toBe(true); expect(byId(norm, 'gloss-arc-visible-px')!.ok).toBe(true);
  });
  it('style : un limbe net SANS contraste est signalé (paramètre orphelin)', () => {
    const weak = eyeOf((e) => { e.iris = { ...(e.iris ?? {}), detail: { ...((e.iris ?? {}).detail ?? {}), limbal: { width: 0.3, strength: 0.04, sharpness: 0.5 } } }; });
    expect(byId(run(weak), 'limbal-sharpness-visible')!.ok).toBe(false);
  });
  it('LOD : sous 70 px d’œil, plus de microrelief ni de surface : aucun contrôle correspondant', () => {
    const tiny = eyeOf((e) => { full(e); e.microdetail.lod = { eyePixels: 40 }; }); const ids = run(tiny).map((c) => c.id);
    expect(ids.some((i) => i.startsWith('skin-') || i.startsWith('lid-contact') || i.startsWith('gloss') || i.startsWith('wear'))).toBe(false);
  });
  it('intégré à verifyEye : un œil complet reste valide et le rapport contient les contrôles de la passe 28', () => {
    const r = verifyEye({ kind: 'eye', ...eyeOf(full), id: 'e' }) as any; const ids: string[] = r.checks.map((c: any) => c.id);
    expect(ids).toContain('skin-relief-outside-opening'); expect(ids).toContain('gloss-arc-on-light-side'); expect(ids).toContain('lid-contact-below-midline');
    expect(r.failures.filter((f: any) => ['skin-relief-outside-opening', 'gloss-arc-on-light-side', 'lid-contact-below-midline', 'skin-relief-upper-reach', 'skin-relief-lower-reach'].includes(f.id))).toEqual([]);
  });

  it('01B / 02C / 02G : un œil correct passe ; chaque règle sait échouer', () => {
    const e = eyeOf((x) => { full(x); x.lids = { ...(x.lids ?? {}), upper: { bulge: 0.8, visibility: 0.8 } }; x.canthi = { ...(x.canthi ?? {}), inner: { ...((x.canthi ?? {}).inner ?? {}), caruncle: 0.7, relief: 0.8 } }; x.microdetail.tearFilm = { wetness: 0.5, meniscus: 0.5, ridge: 0.8 }; });
    const cs = run(e); expect(cs.filter((c) => c.severity === 'error' && !c.ok).map((c) => c.id)).toEqual([]);
    for (const id of ['lid-surface-above-edge', 'lid-surface-reach', 'caruncle-relief-needs-caruncle', 'tear-ridge-inside-opening', 'tear-ridge-inner-third']) expect(byId(cs, id), id).toBeDefined();
    const big = [{ x: -9999, y: -9999 }, { x: 9999, y: -9999 }, { x: 9999, y: 9999 }, { x: -9999, y: 9999 }];   // un « trou » qui englobe tout : la surface de paupière et le liseré se retrouvent dedans / dehors
    expect(byId(run(e, { contour: big }), 'lid-surface-above-edge')!.ok).toBe(false);
    expect(byId(run(e, { contour: [{ x: 9000, y: 9000 }, { x: 9001, y: 9000 }, { x: 9001, y: 9001 }] }), 'tear-ridge-inside-opening')!.ok).toBe(false);
    expect(byId(run(e), 'tear-ridge-inside-opening')!.value).toBeLessThan(0.2);
    const noCar = eyeOf((x) => { x.canthi = { ...(x.canthi ?? {}), inner: { ...((x.canthi ?? {}).inner ?? {}), caruncle: 0, relief: 1 } }; });
    expect(byId(run(noCar), 'caruncle-relief-needs-caruncle')!.ok).toBe(false);
    const dead = eyeOf((x) => { x.lids = { ...(x.lids ?? {}), upper: { bulge: 0.01, visibility: 0.01 } }; }); expect(byId(run(dead), 'lid-surface-visible')!.ok).toBe(false);
  });
});

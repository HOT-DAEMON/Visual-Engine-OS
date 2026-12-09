import { describe, expect, it } from 'vitest';
import { checkColor, colorFamily, colorOf, COLOR_IDS, deltaOf, planLook, samplePlan, shiftColor } from '../src/hair-grammar/descriptors/color';
import { COLOR_MEASURE } from '../src/hair-grammar/descriptors/color-data';
import { ensureGenerated } from '../src/hair-grammar/puff/generated';
import { generateRandomFace } from '../src';
import { resolveAppearance } from '../src/appearance';
import { FaceParams } from '../src/schema';
import { hairAppearance } from '../src/render/face/hair-look';
import { ribbonInner } from '../src/hair-grammar/ribbon-scene';
import { gradientPalette, skullFieldOf, tintInk } from '../src/hair-grammar/repr/restitute';
import type { RibbonProfile } from '../src/hair-grammar/ribbon';

describe('mesure de couleur des références (passe 26)', () => {
  it('cinq références mesurées, chaque état étiqueté ; coiffure attachée et tête renversée → racine → pointe inconnu', () => {
    expect([...COLOR_IDS].sort()).toEqual(['04', '07', '16', '18', '38']);
    expect(colorOf('04')!.rootTip.state).toBe('unknown'); expect(colorOf('38')!.rootTip.state).toBe('unknown');
    for (const id of ['16', '07', '18']) { const d = colorOf(id)!; expect(d.rootTip.state).toBe('derived'); expect(d.rootTip.value!.bins).toBe(5); expect(d.rootTip.value!.d98).toBeGreaterThan(0.3); }
  });
  it('sens du dégradé mesuré : 07 et 18 plus clairs vers la pointe (≈ +0,23), 16 uniforme (≈ 0)', () => {
    expect(colorOf('07')!.rootTip.value!.dL).toBeGreaterThan(0.2); expect(colorOf('18')!.rootTip.value!.dL).toBeGreaterThan(0.2); expect(Math.abs(colorOf('16')!.rootTip.value!.dL)).toBeLessThan(0.02);
    expect(colorOf('18')!.rootTip.value!.dHue).toBeLessThan(-15); expect(colorOf('07')!.rootTip.value!.dHue).toBeGreaterThan(10);
  });
  it('reflets : 18 sans reflet net (absence OBSERVÉE), les autres 1-5 % de la surface', () => {
    expect(colorOf('18')!.highlights.value!.absent).toBe(true);
    for (const id of ['04', '16', '07', '38']) { const h = colorOf(id)!.highlights.value!; expect(h.absent).toBe(false); expect(h.share).toBeGreaterThan(0.01); expect(h.share).toBeLessThan(0.06); expect(h.hardness).toBeGreaterThan(0.5); }
  });
  it('les données générées portent le repère de lecture (hypothèse écrite) pour chaque dégradé dérivé', () => {
    for (const id of ['16', '07', '18']) expect((COLOR_MEASURE as never as Record<string, { rootTip: { hypothesis: string } }>)[id]!.rootTip.hypothesis).toContain('SKULL');
  });
});

describe('famille de dégradés et plan de couleur', () => {
  const fam = colorFamily();
  it('trois membres ; chaque dégradé mesuré est DANS les plages de la famille ; plancher d’erreur respecté', () => {
    expect([...fam.ids].sort()).toEqual(['07', '16', '18']);
    for (const id of fam.ids) { const v = colorOf(id)!.rootTip.value!; for (const k of ['dL', 'dC', 'dHue'] as const) { expect(v[k]).toBeGreaterThanOrEqual(fam.ranges[k].lo); expect(v[k]).toBeLessThanOrEqual(fam.ranges[k].hi); } }
    expect(fam.ranges.dL.hi - fam.ranges.dL.lo).toBeGreaterThan(0.25);
  });
  it('une seule référence : plage = valeur ± plancher (aucune étendue devinée) ; aucune : no-data', () => {
    const one = colorFamily(['07']); expect(one.ranges.dL.n).toBe(1); expect(one.ranges.dL.hi - one.ranges.dL.lo).toBeCloseTo(0.1, 6);
    expect(checkColor('#5a2e1c', '#e0a24a', colorFamily(['04'])).checks.every((c) => c.verdict === 'no-data')).toBe(true);
  });
  it('plans échantillonnés (graines 1-40, racines chromatiques) : dans la famille, déterministes, champs du schéma existants', () => {
    for (const root of ['#5a2e1c', '#7a4a2a', '#2f5a6a', '#b0793a']) for (let s = 1; s <= 40; s++) {
      const p = samplePlan(s, root, fam); expect(samplePlan(s, root, fam)).toEqual(p);
      const ck = checkColor(root, p.tip, fam); expect(ck.checks.filter((c) => c.axis !== 'dC' && c.verdict === 'out')).toEqual([]);
      expect(planLook(p).tipColor).toBe(p.tip); expect(planLook(p).tipReach).toBeGreaterThanOrEqual(0.6); expect(planLook(p).tipReach).toBeLessThanOrEqual(0.95);
    }
  });
  it('un dégradé imposé hors famille (ΔL = 0,6) est signalé « out » sur dL', () => {
    const p = samplePlan(3, '#5a2e1c', fam, { dL: 0.6 }); const ck = checkColor('#5a2e1c', p.tip, fam); expect(ck.out.map((c) => c.axis)).toContain('dL');
  });
  it('shiftColor / deltaOf : aller-retour dans le gamut, clarté et teinte lues comme demandées', () => {
    const t = shiftColor('#5a2e1c', 0.2, -0.02, 15); const d = deltaOf('#5a2e1c', t); expect(d.dL).toBeCloseTo(0.2, 1); expect(d.dHue).toBeCloseTo(15, 0); expect(shiftColor('#808080', 0, 0, 0)).toBe('#808080');
    expect(shiftColor('#ffffff', 0.5, 0.2, 0)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('champ de crâne (position le long de la mèche)', () => {
  const P = ensureGenerated('puff', 4).faithful as RibbonProfile;
  it('ρ ∈ [0, 1], nul sur le crâne, croissant vers l’extérieur ; d98 fini', () => {
    const F = skullFieldOf(P)!; expect(F.d98).toBeGreaterThan(0.2); expect(F.rho(F.cu, F.cv)).toBe(0);
    const a = F.rho(F.cu + F.ru * 1.1, F.cv); const b = F.rho(F.cu + F.ru * 1.6, F.cv); const c = F.rho(F.cu + F.ru * 9, F.cv); expect(a).toBeGreaterThanOrEqual(0); expect(b).toBeGreaterThan(a); expect(c).toBe(1);
  });
});

describe('palette à dégradé : chaque url(#…) du corps a sa définition (régression : encre invisible sur la tresse)', () => {
  for (const fam of ['puff', 'braid'] as const) it(`${fam} : défs ⊇ références`, () => {
    const P = ensureGenerated(fam, 3).faithful as RibbonProfile;
    const face = generateRandomFace(321, { id: 'h', hair: { style: 'bald', color: '#2a1d18', seed: 4 } } as never).objects[0] as unknown as { face: Record<string, unknown>; width: number; height: number };
    const hair = FaceParams.parse({ ...face.face, hair: { ...(face.face.hair as object), look: { tipColor: '#e0a24a', tipReach: 0.9 } } }).hair;
    const ra = hairAppearance(hair); const pal = gradientPalette(P, ra, (b) => resolveAppearance(b, { ...ra.spec, gradient: [] }, { model: 'hair' }))!;
    const inner = ribbonInner(P, undefined, pal, new Set(['hair']), 'ribbons'); const used = [...inner.body.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(used.some((u) => u!.startsWith('rgfink'))).toBe(true);
    for (const id of new Set(used)) expect(inner.defs, id).toContain(`id="${id}"`);
  });
});

describe('encre teintée par la rampe (dégradé seulement)', () => {
  it('garde la clarté de l\u2019encre, prend la teinte de la base ; un gris reste gris ; hex valide', () => {
    const ink = '#2a0c0c'; const t = tintInk(ink, '#e0a24a'); const a = deltaOf(ink, t);
    expect(t).toMatch(/^#[0-9a-f]{6}$/); expect(Math.abs(a.dL)).toBeLessThan(0.03);
    const base = deltaOf('#e0a24a', '#e0a24a'); expect(base.dHue).toBe(0);
    expect(Math.abs(deltaOf('#e0a24a', t).dHue)).toBeLessThan(0.5 * Math.abs(deltaOf('#e0a24a', ink).dHue));   // nettement plus proche de la teinte de la base que le rouge de l'encre historique (la quantification à faible clarté interdit mieux)
    expect(tintInk('#101010', '#808080')).toBe('#101010');
  });
});

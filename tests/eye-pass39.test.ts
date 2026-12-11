import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { generateExtra2Eye } from '../src/generation/eye-gallery-ext2';
import { RELIEF_STRENGTH_NATURAL_MAX } from '../src/verify/eye-iris-fibres';
import { fibreMetric } from '../scripts/lib/eye-iris-atoms';
import { fibreAttribution } from '../scripts/lib/fibre-attribution';
import { reliefLitEye } from '../scripts/lib/eye-relief-proof';
import { checkEyeShade, eyeShadeEvidence, EYE_SHADE_HUE_TOL_DEG } from '../scripts/lib/verify-eye-shade';

/**
 * PASSE 39 — (1) teinte d'ombre des yeux adoptée par défaut + prise en compte par le fini `cel` ; (2) croissance de densité des fibres AJUSTÉE (#23, #71) ;
 * (3) attribution par RÉSIDU (#14, #31 : les facettes) ; (4) relief 04K mesuré sur les références. Voir docs/EYES-PASS-39.md.
 */
const T = 180_000;
const fails = (cs: { ok: boolean; id: string }[]): string[] => cs.filter((c) => !c.ok).map((c) => c.id);
const LIT = { azimuthDeg: 130, elevationDeg: 55 };

describe('eyeShade : défaut `head`, fini cel, fini flat', () => {
  it('contrôles négatifs de la vérification (preuves fabriquées)', () => {
    const base = '<svg><path fill="#aabbcc"/><path fill="#224466"/></svg>';
    expect(fails(checkEyeShade({ base, shaded: '<svg><path fill="#aabbcc"/><path fill="#552211"/></svg>', expectedHue: 20 }))).toEqual([]);
    expect(fails(checkEyeShade({ base, shaded: '<svg><path fill="#aabbcc"/><path fill="#552211"/><path d="M0"/></svg>', expectedHue: 20 }))).toEqual(['eye-shade-structure-kept']);
    expect(fails(checkEyeShade({ base, shaded: '<svg><linearGradient/><path fill="#aabbcc"/><path fill="#552211"/></svg>', expectedHue: 20 }))).toContain('eye-shade-flat-kept');
    expect(fails(checkEyeShade({ base, shaded: base, expectedHue: 20 }))).toEqual(['eye-shade-consumed']);
    expect(fails(checkEyeShade({ base, shaded: '<svg><path fill="#aabbcc"/><path fill="#112255"/></svg>', expectedHue: 20 }))).toEqual(['eye-shade-hue-matches']);
  });

  it('shaded et cel : structure intacte, aplat franc, teinte lue et conforme à la tête (≤ tolérance), plusieurs graines', () => {
    for (const fin of ['shaded', 'cel'] as const) for (const seed of [1, 3, 5]) {
      const ev = eyeShadeEvidence(seed, fin); expect(fails(checkEyeShade(ev)), `${fin} ${seed}`).toEqual([]);
    }
    expect(EYE_SHADE_HUE_TOL_DEG).toBe(8);
  }, T);

  it('cel : AVANT la passe 39 la teinte n’avait aucun effet (flattenEye vidait l’apparence) ; maintenant elle est lue', () => {
    const ev = eyeShadeEvidence(2, 'cel'); expect(ev.base).not.toBe(ev.shaded);
  }, T);

  it('flat : l’encre de la paupière est conservée (octet pour octet) ; références au trait : encre neutre', () => {
    const ev = eyeShadeEvidence(2, 'flat'); expect(ev.shaded).toBe(ev.base);
    const ink = JSON.parse(readFileSync('references/eyes/measures-ink.json', 'utf8')) as { refs: Record<string, { ink: string }> };
    for (const k of ['12', '13']) { const h = ink.refs[k]!.ink; expect(Math.max(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))).toBeLessThanOrEqual(2); }
  }, T);

  it('défaut = `head` explicite ; `null` = aucun œil n’a d’apparence ; la teinte seule est transmise (rimStrength 0, aucun liseré)', () => {
    const d = generateRandomFace(4, { eyeFinish: 'shaded' }), h = generateRandomFace(4, { eyeFinish: 'shaded', eyeShade: 'head' }), n = generateRandomFace(4, { eyeFinish: 'shaded', eyeShade: null });
    expect(JSON.stringify(d.objects)).toBe(JSON.stringify(h.objects));
    for (const o of n.objects.slice(1) as { appearance?: unknown }[]) expect(o.appearance).toBeUndefined();
    for (const o of d.objects.slice(1) as { appearance?: { light: { rimStrength: number; rim: unknown } } }[]) { expect(o.appearance!.light.rimStrength).toBe(0); expect(o.appearance!.light.rim ?? null).toBeNull(); }
  });
});

describe('croissance de densité des fibres : estimateur ajusté (#23) et famille teal-gem (#71)', () => {
  it('#23 : l’aplatissement ABAISSE la croissance ajustée (il paraissait l’aggraver avec le rapport de deux anneaux)', () => {
    const e = generateExtra2Eye(23) as unknown as { iris: { detail: Record<string, unknown> } };
    const g = (f: number): { growth: number; growthEnds: number } => fibreMetric({ ...e, iris: { ...e.iris, detail: { ...e.iris.detail, fibreFlatten: f } } }, 'rings');
    const sans = g(0), avec = g(1);
    expect(avec.growth).toBeLessThan(sans.growth); expect(avec.growth).toBeLessThanOrEqual(2.04);
    expect(avec.growthEnds).toBeGreaterThan(sans.growthEnds);   // le rapport des extrémités, lui, se trompait de sens
  }, T);

  it('#71 (teal-gem) : fibreFlatten adopté, croissance sous la borne mesurée', () => {
    const e = generateExtra2Eye(71) as unknown as { iris: { detail: { fibreFlatten?: number } } };
    expect(e.iris.detail.fibreFlatten).toBe(1);
    expect(fibreMetric<{ growth: number }>(e as never, 'rings').growth).toBeLessThanOrEqual(2.04);
  }, T);
});

describe('#14 / #31 : l’énergie radiale hors fibres est celle des FACETTES (résidu après retrait)', () => {
  it('retirer les facettes ramène la part hors fibres sous la moitié ; les autres composants ne la font pas', () => {
    for (const i of [14, 31]) {
      const a = fibreAttribution(generateExtra2Eye(i) as never, undefined, true, true);
      expect(a.explique?.nom).toBe('facets'); expect(a.explique!.apres).toBeLessThan(0.5 * a.explique!.avant);
      for (const k of ['layers', 'bubbles']) expect(a.residuel![k]!).toBeGreaterThan(0.5 * a.explique!.avant);
    }
  }, T);
});

describe('relief 04K : signature mesurée (relief_coherence)', () => {
  const refs = JSON.parse(readFileSync('references/eyes/measures-iris-relief.json', 'utf8')) as { summary: { n: number; detected: number; r2Max: number } };
  it('aucune référence mesurable ne porte la signature d’un biseau éclairé', () => {
    expect(refs.summary.n).toBeGreaterThanOrEqual(7); expect(refs.summary.detected).toBe(0); expect(refs.summary.r2Max).toBeLessThan(0.2);
  });
  it('moteur : sans relief non détecté, avec relief 0,5 détecté (même détecteur, même lumière) ; plafond naturel = 0,2', () => {
    const m = (s: number): { detected: boolean | null } => fibreMetric(reliefLitEye(22, s), 'relief', LIT);
    expect(m(0).detected).toBe(false); expect(m(0.5).detected).toBe(true);
    expect(RELIEF_STRENGTH_NATURAL_MAX).toBe(0.2);
  }, T);
});

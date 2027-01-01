import { describe, expect, it } from 'vitest';
import { generateRandomFace } from '../src';
import { FACE_TYPES, FACE_TYPE_RANGES, FEATURE_ODDS, drawFeatures, hasChinDetail, type FaceFeatures } from '../src/generation/face-diversity';
import { verifyFace } from '../src/verify';

const CTX = { callerMorphology: false, structured: false } as const;
const CHIN_TRAITS = ['cleftChin', 'chinDimple', 'chinGroove', 'doubleChin', 'chinDeviation', 'prognathicChin', 'recedingChin', 'deepMentolabial', 'fleshyChin', 'jowls'] as const;
const draws = Array.from({ length: 1500 }, (_, i) => drawFeatures(i + 1, CTX));
const share = (p: (f: FaceFeatures) => boolean): number => draws.filter(p).length / draws.length;

describe('tirage des présences', () => {
  it('est déterministe et forcer un trait ne déplace aucun autre', () => {
    expect(drawFeatures(7, CTX)).toEqual(drawFeatures(7, CTX));
    const forced = drawFeatures(7, CTX, { fantasyEars: true });
    expect({ ...forced, fantasyEars: drawFeatures(7, CTX).fantasyEars }).toEqual(drawFeatures(7, CTX));
  });
  it('le menton sculpté apparaît sur une partie des visages, pas sur tous', () => {
    expect(share((f) => f.sculptedChin)).toBeGreaterThan(FEATURE_ODDS.sculptedChin - 0.05);
    expect(share((f) => f.sculptedChin)).toBeLessThan(FEATURE_ODDS.sculptedChin + 0.05);
  });
  it.each(CHIN_TRAITS)('%s : présent sur certains visages, absent de la plupart, jamais sans menton sculpté', (trait) => {
    expect(share((f) => f[trait])).toBeGreaterThan(0.01);
    expect(share((f) => f[trait])).toBeLessThan(0.3);
    expect(draws.some((f) => f[trait] && !f.sculptedChin)).toBe(false);
  });
  it('les cinq types de visage sont tous tirés', () => {
    for (const t of FACE_TYPES) expect(share((f) => f.faceType === t), t).toBeGreaterThan(0.08);
  });
  it('un persona féminin n’annonce aucun trait que son canon écraserait ; les âges tirés sont adultes', () => {
    for (const f of draws) {
      if (f.persona?.sex === 'female') expect(f.cleftChin || f.prognathicChin || f.recedingChin).toBe(false);
      if (f.persona) expect(f.persona.age).toBeGreaterThanOrEqual(18);
    }
  });
});

describe('visages générés', () => {
  it('`diversity: null` : aucune présence, menton `veil`', () => {
    const f = generateRandomFace(3, { diversity: null });
    expect(f.features).toBeNull();
    expect(f.params.chin.finish).toBe('veil');
  });
  it('un trait présent reçoit une intensité franche, un trait absent vaut zéro', () => {
    const on = generateRandomFace(11, { diversity: { sculptedChin: true, chinDimple: true, doubleChin: true } });
    expect(on.params.chin.finish).toBe('sculpted');
    expect(on.params.chin.dimple).toBeGreaterThanOrEqual(0.6);
    expect(on.params.jaw.submental).toBeGreaterThanOrEqual(0.6);
    const off = generateRandomFace(11, { diversity: { sculptedChin: true, chinDimple: false, doubleChin: false } });
    expect(off.params.chin.dimple).toBe(0);
    expect(off.params.jaw.submental).toBeLessThanOrEqual(0.18);
  });
  it('les choix explicites de l’appelant priment sur le tirage', () => {
    const f = generateRandomFace(11, { anatomy: { chin: { finish: 'veil' } }, diversity: { sculptedChin: true } });
    expect(f.params.chin.finish).toBe('veil');
  });
  // Sous la grande variété, les yeux et la bouche se réajustent à la taille du nez (moteur existant) : on fige ce qui ne doit pas bouger.
  it('`noseFamily` ne change ni le moteur, ni les traits tirés, ni la silhouette', () => {
    for (const seed of [2, 8, 13]) {
      const base = generateRandomFace(seed), only = generateRandomFace(seed, { noseFamily: 'aquilin' });
      expect(only.features, `graine ${seed}`).toEqual(base.features);
      expect([only.params.anatomyEngine, only.params.jawWidth, only.params.chinWidth, only.height]).toEqual([base.params.anatomyEngine, base.params.jawWidth, base.params.chinWidth, base.height]);
    }
  });
  it('un persona féminin affine la mâchoire même sous un type carré', () => {
    const at = (sex: 'female' | 'male') => generateRandomFace(5, { persona: { sex, age: 30 }, diversity: { faceType: 'square' } }).params.jawWidth;
    expect(at('female')).toBeLessThan(at('male'));
  });
  it('les familles d’iris tirées (passe 53) ne sont pas étouffées par la galerie d’yeux', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const eyes = (o: object) => JSON.stringify(generateRandomFace(seed, o).objects.slice(1));
      const carries = eyes({ diversity: null }) !== eyes({ diversity: null, eyeIris: null });
      // Passe 54 : `eyeIris: null` retire AUSSI la famille que le mode `rich` échangerait ; un visage aux yeux riches peut donc différer sans famille de base.
      const differs = eyes({}) !== eyes({ eyeIris: null });
      if (carries) expect(differs, `graine ${seed}`).toBe(true);
      else if (!generateRandomFace(seed).features?.richEyes) expect(differs, `graine ${seed}`).toBe(false);
    }
  }, 120_000);
  it('un détail du menton retire la barbe qui le couvrirait', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const f = generateRandomFace(seed);
      if (hasChinDetail(f.features!)) expect(['none', 'stubble'], `graine ${seed}`).toContain(f.params.facialHair.beard);
    }
  }, 200_000);
  it('les oreilles fantaisie ne sont tirées que sous une coiffure qui les montre', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const f = generateRandomFace(seed);
      if (f.features!.fantasyEars) expect(['bald', 'buzz', 'short', 'ponytail', 'bun', 'braids', 'spiky'], `graine ${seed}`).toContain(f.params.hair.style);
    }
  }, 250_000);
  it('les types donnent des silhouettes distinctes', () => {
    const of = (faceType: (typeof FACE_TYPES)[number]) => generateRandomFace(5, { diversity: { faceType } });
    expect(of('long').height / of('long').width).toBeGreaterThan(of('round').height / of('round').width + 0.3);
    expect(of('square').params.jawWidth).toBeGreaterThan(of('heart').params.jawWidth + 0.2);
    for (const t of FACE_TYPES) {
      const [lo, hi] = FACE_TYPE_RANGES[t].jawWidth;
      expect(of(t).params.jawWidth).toBeGreaterThanOrEqual(lo);
      expect(of(t).params.jawWidth).toBeLessThanOrEqual(hi);
    }
  });
  it('au plus un visage en erreur de vérification sur seize tirés', () => {
    const bad = Array.from({ length: 16 }, (_, i) => i + 1).filter((s) => verifyFace(generateRandomFace(s)).checks.some((c) => !c.ok && c.severity === 'error'));
    expect(bad.length, `graines ${bad.join(', ')}`).toBeLessThanOrEqual(1);
  }, 240_000);
});

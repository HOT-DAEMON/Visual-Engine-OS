import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { compileScene, generateRandomFace, verifyProfile, type RandomFaceOptions } from '../src';
import { FaceParams } from '../src/schema';
import { checkNoseLit, verifyFace } from '../src/verify';
import { faceLandmarks } from '../src/face';
import { faceZones } from '../src/face/zones';
import { coverageOf, numericAxes, sampleFaces } from '../scripts/diversity/coverage-lib';

/** Même construction de scène que celle qui a produit les empreintes ci-dessous (état du dépôt AVANT la grammaire et `variety`). */
const hash = (seed: number, options: RandomFaceOptions): string => {
  // Passe 39 : `eyeShade` est adopté par défaut ; ces empreintes datent d'AVANT (`eyeShade: null`) et prouvent que `variety` / la grammaire ne changent rien aux visages existants : on isole donc cette option.
  // Passe 52 : même règle pour les formes d'œil tracées, actives par défaut (`eyeShapes: null` = rendu antérieur, à l'octet près : ces empreintes inchangées le prouvent).
  // Passe 53 : même règle pour les familles d'iris (`eyeIris: null`).
  // Diversité du visage (docs/FACE-DIVERSITY.md), active par défaut : `diversity: null` = visages d'avant, à l'octet près (ces empreintes le prouvent).
  const F = generateRandomFace(seed, { id: 'f', transform: { x: 200, y: 270 }, eyeShade: null, eyeShapes: null, eyeIris: null, diversity: null, ...options });
  const objects: unknown[] = [...F.objects];
  if (seed % 10 === 0) objects.push({ kind: 'head_3d', id: 'h3', host: 'f', yaw: 45, resolution: 1, transform: { x: 200, y: 20 } });
  const r = compileScene({ width: 400, height: 520, background: '#ffffff', objects } as never);
  if (!r.ok) throw new Error(r.issues.join());
  return createHash('sha256').update(r.svg).digest('hex').slice(0, 16);
};

// Passe 54 : 5 empreintes AVEC tête tournée (graines multiples de 10) recalées : cils, liner et caroncule des yeux ouverts sont enfin peints en rotation (0 pixel avant). Preuve : SVG identiques
// à l'octet près une fois les images intégrées retirées ; seules les images de `head_3d` changent.
// Passe 44 : empreintes recalées après `applyEyeAxes` (pigment des cils partagé haut / bas). Diff structurel base / modifié, 8 visages : seules les couleurs hex des cils du BAS changent (24 remplacements, géométrie identique) ; seed 1 inchangée.
// Passe 52 : empreintes recalées après le correctif des favoris (`sideburnPolys` : la bande à bout carré traversait l'oreille). Diff structurel base / modifié, graines 1, 10, 20 et 20 structurée : hors des sous-arbres `sideburn`, SVG identique.
describe('NON-RÉGRESSION : sans option, les visages existants sont identiques octet pour octet', () => {
  it.each([
    [1, {}, 'd1a6e7272d4b7d68'], [7, {}, '2cec8eff31e4f7d7'], [20, {}, 'ef0920e214a61d14'], [10, {}, '9b6c4bcf648f6b9a'],
    [3, { structure: true }, 'd22b0bea295b3260'], [30, { structure: true }, '68d839b461d7784a'], [20, { structure: true }, '90a3ceb40cb4ef8c'],
    [5, { noseArchetype: 'random' }, '748e91323cbb26fb'], [40, { noseArchetype: 'random' }, '4d097dce2d7e75c5'],
  ] as const)('graine %i, options %j', (seed, options, expected) => {
    expect(hash(seed, options as RandomFaceOptions)).toBe(expected);
  });
  it('`variety: undefined` équivaut à l\'absence d\'option', () => {
    expect(generateRandomFace(4, { variety: undefined }).params).toEqual(generateRandomFace(4).params);
  });
});

describe('variety : les visages restent valides', () => {
  it.each(['natural', 'wide', 'extreme'] as const)('%s : 40 visages compilent et respectent le schéma', (amp) => {
    for (let s = 1; s <= 40; s++) {
      const F = generateRandomFace(s, { variety: amp, id: 'f' });
      expect(FaceParams.safeParse(F.params).success, `${amp} ${s}`).toBe(true);
      expect(compileScene({ width: 400, height: 520, background: '#ffffff', objects: F.objects } as never).ok, `${amp} ${s}`).toBe(true);
    }
  });
  it('est déterministe', () => { expect(generateRandomFace(12, { variety: 'wide' }).params).toEqual(generateRandomFace(12, { variety: 'wide' }).params); });
  it('active le moteur structuré, les proportions libres et le fini sculpté', () => {
    const p = generateRandomFace(2, { variety: 'wide' }).params;
    expect([p.anatomyEngine, p.proportions, p.nose.finish]).toEqual(['structured', 'free', 'sculpted']);
  });
  it('la bouche reste sous le nez et au-dessus du menton, le nez sous la ligne des yeux', () => {
    for (let s = 1; s <= 300; s++) {
      const p = generateRandomFace(s, { variety: 'extreme' }).params;
      const noseBase = p.eyeLine + p.nose.length;
      expect(p.mouth.y, `graine ${s}`).toBeGreaterThan(noseBase);
      expect(p.mouth.y).toBeLessThan(1 - p.chin.height * 0.6);
    }
  });
});

describe('variety : couverture des plages (campagne NOSE-RND-02/03 étendue à tout le visage)', () => {
  // Les extensions de la bouche (docs/MOUTH-ENGINE.md) ont leur PROPRE générateur opt-in (`mouthExtDraw`, flux dérivé) et leur propre test de couverture
  // (tests/mouth-ext-variety.test.ts, tests/mouth-form.test.ts) : elles ne sont volontairement pas tirées par la variété de base, donc exclues de CETTE mesure.
  const axes = numericAxes().filter((a) => /^(mouth|chin|jaw|cheek|mandible|softTissue)\./.test(a.path) && !/^mouth\.(lips|aperture|commissure|dentition|oral|finish|repr|shape|cheek|cavityLight|saliva|muscles)\./.test(a.path));
  const legacy = coverageOf(sampleFaces(300), axes), wide = coverageOf(sampleFaces(300, { variety: 'wide' }), axes);
  const frozen = (rows: typeof legacy, prefix: string): number => rows.filter((r) => r.path.startsWith(prefix) && r.share === 0).length;
  it.each([['mouth.', 3], ['chin.', 3], ['cheek.', 3], ['mandible.', 2], ['softTissue.', 2], ['jaw.', 0]] as const)('%s : au plus %i axes figés (axes mesurés invisibles exclus)', (prefix, max) => {
    expect(frozen(wide, prefix)).toBeLessThanOrEqual(max);
    expect(frozen(legacy, prefix)).toBeGreaterThan(frozen(wide, prefix) - 1);
  });
  it('ne restent figés que des axes mesurés invisibles ou non tirés volontairement (docs/FACE-VARIETY.md)', () => {
    const left = wide.filter((r) => r.share === 0).map((r) => r.path).sort();
    expect(left).toEqual(['cheek.elasticity', 'cheek.masseterBlend', 'cheek.perioralFold', 'chin.form', 'chin.symphysisDepth', 'chin.symphysisWidth', 'mandible.depth', 'mandible.preauricular', 'mouth.fit', 'mouth.gums', 'mouth.tongue', 'softTissue.masseter.relief', 'softTissue.perioral'].filter((p) => left.includes(p)));
  });
  it('les axes que la variété tire couvrent au moins 40 % de leur plage (médiane)', () => {
    const drawn = wide.filter((r) => r.share > 0).map((r) => r.share).sort((a, b) => a - b);
    expect(drawn[Math.floor(drawn.length / 2)]).toBeGreaterThan(0.4);
  });
});

describe('priorités : grammaire < persona < surcharges de l\'appelant', () => {
  it('une persona féminine s\'applique par-dessus la variété', () => {
    // `diversity: null` : le témoin doit être sans persona (la diversité en tire un par défaut).
    const a = generateRandomFace(6, { variety: 'wide', diversity: null }).params, b = generateRandomFace(6, { variety: 'wide', diversity: null, persona: { sex: 'female', age: 28 } as never }).params;
    expect(b.jawWidth).toBeLessThan(a.jawWidth);
  });
  it('les surcharges explicites gagnent sur la grammaire', () => {
    const p = generateRandomFace(6, { variety: 'wide', anatomy: { nose: { length: 0.2 } } as never }).params;
    expect(p.nose.length).toBe(0.2);
  });
  it('`noseFamily` seul ne touche ni le moteur, ni les proportions, ni le reste du visage', () => {
    const base = generateRandomFace(8, { diversity: null }).params, only = generateRandomFace(8, { noseFamily: 'aquilin', diversity: null }).params;
    expect(only.anatomyEngine).toBe('classic');
    expect(only.proportions).toBe('canon');
    expect({ ...only, nose: null }).toEqual({ ...base, nose: null });
    expect(only.nose.finish).toBe('sculpted');
  });
  it('une famille inconnue est refusée', () => { expect(() => generateRandomFace(1, { noseFamily: 'nimporte' as never })).toThrow(/inconnue/); });
});

describe('cohérence avec les règles existantes (verifyFace, verifyProfile, relief du dessous)', () => {
  it('natural : 30 visages passent la vérification complète du dépôt (mesuré : 0 échec sur 80)', () => {
    const failed: string[] = [];
    for (let s = 1; s <= 30; s++) for (const c of verifyFace(generateRandomFace(s, { variety: 'natural' })).failures ?? []) failed.push(`${s}:${c.id}`);
    expect(failed).toEqual([]);
  }, 120_000);
  it('le profil des visages composés ne contient ni filtre ni repère osseux hors de la peau (60 visages par amplitude)', () => {
    const failed: string[] = [];
    for (const amp of ['natural', 'wide', 'extreme'] as const) for (let s = 1; s <= 60; s++) for (const f of verifyProfile(generateRandomFace(s, { variety: amp }).params).failures) failed.push(`${amp}/${s}:${f.id}`);
    expect(failed).toEqual([]);
  }, 120_000);
  it('une pointe pendante, même à chute maximale, ne casse pas le relief du dessous (cavité plus profonde que le nez)', () => {
    for (let s = 1; s <= 25; s++) {
      const F = generateRandomFace(s, { variety: 'natural' });
      const p = FaceParams.parse({ ...F.params, nose: { ...F.params.nose, morph: { ...F.params.nose.morph, tip: { ...F.params.nose.morph.tip, droop: 1 } } } });
      expect(checkNoseLit({ ...F, params: p }).filter((c) => !c.ok).map((c) => c.id), `graine ${s}`).toEqual([]);
    }
  }, 120_000);
  it.each([['natural', 0], ['wide', 0], ['extreme', 2]] as const)('zones (philtrum, menton) : amplitude %s, %i débordement(s) mesuré(s) sur 300 visages au plus', (amp, max) => {
    const out: string[] = [];
    for (let s = 1; s <= 300; s++) {
      const F = generateRandomFace(s, { variety: amp });
      const lm = faceLandmarks(F.params, F.width, F.height);
      for (const b of faceZones(F.params, lm).bands) if (b.limits && (b.share < b.limits.min - 1e-6 || b.share > b.limits.max + 1e-6)) out.push(`${s}:${b.id}=${b.share.toFixed(3)}`);
    }
    expect(out.length, out.join(' ')).toBeLessThanOrEqual(max);
  });
});

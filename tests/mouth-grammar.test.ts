import { describe, expect, it } from 'vitest';
import { EXPRESSION_FAMILIES, FAMILIES, PATH_RANGES, applyMouthExpression, combine, compileMouthExpression, eyeEmotionLayers, mouthForEmotion, variantsOf } from '../src/face/mouth/grammar';
import { EXPECT } from '../src/face/mouth/grammar/expect';
import { K } from '../src/face/mouth/grammar/keys';
import { getPath, setPath } from '../src/face/mouth/grammar/paths';
import { DELTAS } from '../src/expressions/deltas';
import { FaceParams } from '../src/schema';
import { ExpressionLayerSpec } from '../src/schema/face-mouth-grammar';
import { NEUTRAL_EXT, expectationChecks, resolveMouth, verifyMouthExpression } from '../src/verify/mouth-expression';
import { mergeDeep } from '../src/face/mouth/grammar';

const all = EXPRESSION_FAMILIES.flatMap((f) => variantsOf(f).map((v) => [f, v] as const));
const get = (patch: unknown, path: string): number => getPath(patch, path) as number;

describe('grammaire expressive — intégrité des tables', () => {
  it('chaque borne de PATH_RANGES est acceptée par le schéma (la table ne peut pas dériver)', () => {
    for (const [path, [lo, hi]] of Object.entries(PATH_RANGES)) for (const v of [lo, hi]) {
      const o: Record<string, unknown> = {}; setPath(o, path, v);
      expect(() => FaceParams.parse(o), `${path} = ${v}`).not.toThrow();
    }
  });
  it('chaque nom court de keys.ts existe dans PATH_RANGES (sauf les énumérations)', () => {
    const enums = new Set<string>([K.tPos, K.dFam]);
    for (const p of Object.values(K)) if (!enums.has(p)) expect(PATH_RANGES[p], p).toBeDefined();
  });
  it('12 familles ; chaque famille a une variante par défaut existante et ≥ 3 variantes', () => {
    expect(EXPRESSION_FAMILIES).toHaveLength(12);
    for (const f of EXPRESSION_FAMILIES) { expect(FAMILIES[f].variants[FAMILIES[f].default]).toBeDefined(); expect(variantsOf(f).length).toBeGreaterThanOrEqual(3); }
  });
  it('toute variante, des deux côtés, à plusieurs intensités et exagérée, compile en FaceParams VALIDE', () => {
    for (const [family, variant] of all) for (const side of [-1, 1] as const) for (const [intensity, exaggeration] of [[1, 0], [0.4, 0], [1, 1]] as const)
      expect(() => FaceParams.parse(applyMouthExpression({ anatomyEngine: 'structured' } as never, [{ family, variant, side, intensity, exaggeration, tremor: 1 }])), `${family}.${variant}`).not.toThrow();
  });
  it('EXPECT ne référence que des variantes existantes', () => {
    for (const key of Object.keys(EXPECT)) { const [f, v] = key.split('.') as [never, string]; expect(variantsOf(f)).toContain(v); }
  });
  it('une variante inconnue est refusée par le contrat', () => {
    expect(() => ExpressionLayerSpec.parse({ family: 'smile', variant: 'nope' })).toThrow(/variante inconnue/);
  });
});

describe('grammaire expressive — comportement', () => {
  it('IDENTITÉ : aucune couche, ou intensité 0, ⇒ patch vide', () => {
    expect(compileMouthExpression([])).toEqual({});
    for (const [family, variant] of all) expect(compileMouthExpression([{ family, variant, intensity: 0 }]), `${family}.${variant}`).toEqual({});
  });
  it('RELATIF À LA MORPHOLOGIE : la pulsion s\'ajoute à la valeur du personnage et ne touche jamais aux champs morphologiques', () => {
    const base = { mouth: { curve: 0.3, upperLip: 0.1, lowerLip: 0.2, width: 0.2 } } as never;
    const patch = compileMouthExpression([{ family: 'smile', variant: 'slight' }], base);
    expect(get(patch, K.curve)).toBeCloseTo(0.52, 3);
    for (const p of ['mouth.upperLip', 'mouth.lowerLip', 'mouth.width', 'mouth.y']) expect(getPath(patch, p), p).toBeUndefined();
  });
  it('MONOTONIE : plus l\'intensité monte, plus la valeur motrice s\'éloigne du neutre', () => {
    const lead: [string, string, string, 1 | -1][] = [['smile', 'wide', K.smile, 1], ['sadness', 'downturned', K.curve, -1], ['laugh', 'open', K.open, 1], ['anger', 'clenched', K.clench, 1], ['surprise', 'gasp', K.surprise, 1]];
    for (const [family, variant, path, sgn] of lead) {
      const vs = [0.2, 0.4, 0.6, 0.8, 1].map((intensity) => sgn * (get(compileMouthExpression([{ family: family as never, variant, intensity }]), path) ?? 0));
      for (let i = 1; i < vs.length; i++) expect(vs[i], `${family}.${variant}`).toBeGreaterThan(vs[i - 1] as number);
    }
  });
  it('COMBINAISON : mêmes signes ⇒ saturation douce ; signes contraires ⇒ somme ; un seul ⇒ exact', () => {
    expect(combine([0.5])).toBe(0.5);
    expect(combine([0.5, 0.5])).toBeCloseTo(0.75, 6);
    expect(combine([0.5, 0.5])).toBeLessThan(1);
    expect(combine([-0.5, -0.5])).toBeCloseTo(-0.75, 6);
    expect(combine([0.6, -0.4])).toBeCloseTo(0.2, 6);
    const smileForced = compileMouthExpression([{ family: 'smile', variant: 'wide' }, { family: 'laugh', variant: 'open' }]);
    expect(get(smileForced, K.smile)).toBeLessThanOrEqual(1);
    expect(get(smileForced, K.smile)).toBeGreaterThan(0.95);
  });
  it('un sourire et une moue se contrarient (somme) au lieu de s\'écraser', () => {
    const c = get(compileMouthExpression([{ family: 'smile', variant: 'wide' }, { family: 'sadness', variant: 'downturned' }]), K.smile);
    expect(Math.abs(c)).toBeLessThan(0.2);
  });
  it('CÔTÉ : une expression unilatérale tire du côté demandé, symétriquement', () => {
    const r = get(compileMouthExpression([{ family: 'contempt', variant: 'smirk', side: 1 }]), K.asym), l = get(compileMouthExpression([{ family: 'contempt', variant: 'smirk', side: -1 }]), K.asym);
    expect(r).toBeGreaterThan(0.5); expect(l).toBeCloseTo(-r, 6);
    const gen = get(compileMouthExpression([{ family: 'smile', variant: 'slight', asymmetry: 1, side: -1 }]), K.asym);
    expect(gen).toBeLessThan(-0.2);
  });
  it('DÉTERMINISME : le tremblement est reproductible, et la graine le change', () => {
    const t = (seed: number) => compileMouthExpression([{ family: 'sadness', variant: 'quiver', tremor: 1, seed }]);
    expect(t(7)).toEqual(t(7));
    expect(getPath(t(7), 'mouth.aperture.seed')).not.toBe(getPath(t(8), 'mouth.aperture.seed'));
    expect(get(t(7), K.irreg)).toBeGreaterThan(get(compileMouthExpression([{ family: 'sadness', variant: 'quiver' }]), K.irreg));
  });
  it('EXAGÉRATION : amplifie toutes les structures et active la caricature globale', () => {
    const a = compileMouthExpression([{ family: 'smile', variant: 'slight' }]), b = compileMouthExpression([{ family: 'smile', variant: 'slight', exaggeration: 1 }]);
    expect(get(b, K.smile)).toBeGreaterThan(get(a, K.smile));
    expect(get(b, K.caric)).toBeGreaterThan(0.3);
  });
  it('VISÈMES : la cible ne dépend pas de l\'ouverture de départ (la forme est celle du visème)', () => {
    const wide = compileMouthExpression([{ family: 'speech', variant: 'AH' }], { mouth: { open: 0.1 } } as never), shut = compileMouthExpression([{ family: 'speech', variant: 'AH' }], { mouth: { open: 0.1 } } as never);
    expect(wide).toEqual(shut);
    expect(get(compileMouthExpression([{ family: 'speech', variant: 'MBP' }], { mouth: { open: 0.9 } } as never), K.open)).toBeCloseTo(0, 6);
    expect(getPath(compileMouthExpression([{ family: 'speech', variant: 'L' }]), K.tPos)).toBe('palate');
  });
  it('MOTEUR legacy : seuls les champs historiques sont pilotés, aucun mode étendu n\'est forcé', () => {
    const p = compileMouthExpression([{ family: 'anger', variant: 'snarl' }], undefined, { engine: 'legacy' });
    expect(getPath(p, 'mouth.lips')).toBeUndefined(); expect(getPath(p, 'mouth.aperture')).toBeUndefined(); expect(getPath(p, 'mouth.dentition')).toBeUndefined();
    expect(get(p, K.anger)).toBeGreaterThan(0);
  });
  it('MOTEUR étendu : les modes sont activés sauf si la morphologie en a décidé autrement', () => {
    expect(getPath(compileMouthExpression([{ family: 'smile' }]), 'mouth.lips.mode')).toBe('detailed');
    expect(getPath(compileMouthExpression([{ family: 'smile' }], { mouth: { lips: { mode: 'legacy' } } } as never), 'mouth.lips.mode')).toBeUndefined();
  });
});

describe('grammaire expressive — lien yeux ↔ bouche (dette mouthFor)', () => {
  it('chacune des émotions d\'yeux a une bouche ; neutral ⇒ rien ; toutes valides', () => {
    for (const kind of Object.keys(DELTAS) as (keyof typeof DELTAS)[]) {
      const layers = eyeEmotionLayers(kind, 0.8);
      if (kind === 'neutral') expect(layers).toEqual([]);
      else expect(layers.length, kind).toBeGreaterThan(0);
      expect(() => FaceParams.parse(mouthForEmotion(kind, 1, { anatomyEngine: 'structured' } as never)), kind).not.toThrow();
    }
  });
  it('émotions de signe contraire ⇒ commissures de signe contraire (joyful ↑, sad ↓)', () => {
    const lift = (k: keyof typeof DELTAS) => resolveMouth(mergeDeep(NEUTRAL_EXT, mouthForEmotion(k, 1))).desc.lift;
    expect(lift('joyful')).toBeGreaterThan(0.1); expect(lift('sad')).toBeLessThan(-0.1); expect(lift('smiling')).toBeGreaterThan(0.08);
  });
});

describe('grammaire expressive — vérification du rendu (géométrie, anatomie, style)', () => {
  for (const family of EXPRESSION_FAMILIES) {
    it(`${family} : toutes les variantes, des deux côtés, passent la vérification`, () => {
      for (const variant of variantsOf(family)) for (const side of [-1, 1] as const) {
        const r = verifyMouthExpression([{ family, variant, side }]);
        expect(r.failures.map((c) => `${family}.${variant}/${side} ${c.id} ${c.value.toFixed(3)} vs ${c.limit.toFixed(3)} : ${c.message}`)).toEqual([]);
      }
    }, 120_000);
  }
  it('CONTRÔLE NÉGATIF : une promesse fausse échoue (sourire jugé « commissures basses », fermé jugé « ouvert »)', () => {
    const smile = resolveMouth(mergeDeep(NEUTRAL_EXT, compileMouthExpression([{ family: 'smile', variant: 'slight' }], NEUTRAL_EXT))).desc;
    expect(expectationChecks({ lift: 'down' }, smile, 1).every((c) => c.ok)).toBe(false);
    expect(expectationChecks({ open: 'open', teeth: true }, smile, 1).filter((c) => !c.ok)).toHaveLength(2);
    expect(expectationChecks({ side: true }, smile, 1).every((c) => c.ok)).toBe(false);
  });
  it('une couche exagérée à fond reste une bouche valide (aucune erreur de géométrie)', () => {
    const r = verifyMouthExpression([{ family: 'laugh', variant: 'roar', exaggeration: 1 }, { family: 'pain', variant: 'wince', intensity: 0.7 }]);
    expect(r.failures.map((c) => c.id)).toEqual([]);
  });
});

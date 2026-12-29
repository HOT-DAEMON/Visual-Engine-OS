import { describe, expect, it } from 'vitest';
import { lipRig, lipVolume } from '../src/mouth3d/anatomy/lip-rig';
import { resolveActions } from '../src/mouth3d/pose/actions';
import { mandible } from '../src/mouth3d/pose/mandible';
import { Mouth3D, TOOTH_FORMS, type Mouth3DInput } from '../src/mouth3d/schema';
import { assemble } from '../src/mouth3d/assemble';
import { express, EXPRESSIONS } from '../src/mouth3d/expressions';
import { applyGrammar, unmappedPaths } from '../src/mouth3d/host/grammar-bridge';
import { textToPhones, wordToPhonemes } from '../src/face/mouth/shared/g2p-fr';
import { PHONEMES, poseAt } from '../src/mouth3d/speech';
import { generateMouth } from '../src/mouth3d/variety';
import { verifyMouth, checkHead } from '../src/mouth3d/verify';
import { crossedCases, crossedCampaign, FACTORS } from '../src/mouth3d/verify/crossed';
import { checkStyle } from '../src/mouth3d/verify/style';
import { renderMouth } from '../src/mouth3d/render/image';
import { FAMILIES } from '../src/face/mouth/grammar/families';
import { generateRandomProfile } from '../src/generation/random-skull';
import { headSpecFromProfile } from '../src/head-turntable/engines/from-face';

const small = { width: 240, height: 200 };
const failed = (input: Mouth3DInput) => verifyMouth(input, small).checks.filter((c) => !c.ok).map((c) => `${c.id}=${c.value}`);
const volume = (input: Mouth3DInput): number => { const q = Mouth3D.parse(input); return lipVolume(lipRig(q, resolveActions(q.muscles), mandible(q.jaw))); };

describe('mouth3d v3 : anatomie', () => {
  it('le volume des lèvres est conservé (moue, étirement, ouverture) ; le serrage en roule 35 %', () => {
    const rest = volume({});
    for (const m of [{ muscles: { pucker: 1 } }, { muscles: { stretch: 1 } }, { muscles: { smile: 1 } }, { jaw: { open: 1 } }]) expect(volume(m) / rest).toBeCloseTo(1, 1);
    expect(volume({ muscles: { press: 1 } }) / rest).toBeCloseTo(0.65, 1);
  });
  it('oropharynx : voile, luette, deux arcs et paroi ; amygdales seulement si demandées ; le voile bouge', () => {
    const names = (palate: object) => assemble({ jaw: { open: 0.8 }, palate }).meshes.map((m) => m.name);
    for (const n of ['fauces-front', 'fauces-back', 'uvula', 'pharynx']) expect(names({})).toContain(n);
    expect(names({ tonsils: 0 })).not.toContain('tonsil-l'); expect(names({ tonsils: 1 })).toContain('tonsil-r');
    const low = (velum: number) => Math.max(...assemble({ palate: { velum } }).meshes.find((m) => m.name === 'uvula')!.P.map((p) => p.y));
    expect(low(0)).toBeGreaterThan(low(1) + 6);
  });
  it('muscles par côté : un seul élévateur ne découvre qu’un côté', () => {
    const rig = (m: object) => { const q = Mouth3D.parse({ muscles: m }); return lipRig(q, resolveActions(q.muscles), mandible(q.jaw)); };
    const r = rig({ upperRaiseR: 1 });
    expect(r.at(-0.4).yU - r.at(0.4).yU).toBeGreaterThan(2);
  });
  it('dents : chaque anomalie de forme et de cassure change la géométrie sans casser la bouche', () => {
    const tooth = (spec: object) => JSON.stringify(assemble({ teeth: { each: { '11': spec } } }).meshes.find((m) => m.name === 'tooth-11')!.P);
    const base = tooth({});
    for (const form of TOOTH_FORMS.filter((f) => f !== 'normal')) expect(tooth({ form }), form).not.toBe(base);
    const chips = (['corner', 'edge', 'notch'] as const).map((chipKind) => tooth({ chip: 0.7, chipKind }));
    expect(new Set([base, ...chips]).size).toBe(4);
  });
  it('forme et largeur d’arcade changent la courbe, et la denture y reste', () => {
    const half = (arch: object) => assemble({ teeth: { arch } }).arches.upper.half(-25);
    expect(half({ form: 'square' })).toBeGreaterThan(half({ form: 'tapered' }));
    expect(half({ width: 1 })).toBeGreaterThan(half({ width: -1 }) + 2);
    for (const form of ['tapered', 'square'] as const) expect(failed({ jaw: { open: 0.5 }, teeth: { arch: { form, width: form === 'square' ? 1 : -1 } } })).toEqual([]);
  });
});

describe('mouth3d v3 : parole française', () => {
  it('lit les graphies courantes', () => {
    const say = (w: string) => wordToPhonemes(w).join(' ');
    expect(say('bouche')).toBe('b ou ch'); expect(say('dents')).toBe('d an'); expect(say('oiseau')).toBe('w a z o'); expect(say('tu')).toBe('t ue');
    expect(say('parlent')).toBe('p a R l'); expect(say('rose')).toBe('R o z'); expect(say('image')).toBe('i m a j'); expect(say('papier')).toBe('p a p y e');
  });
  it('chaque phonème produit existe et les horodatages se suivent', () => {
    const ph = textToPhones('Bonjour ! La mâchoire, la gencive et les magnifiques papillons : un feu, deux heures, une brune.');
    expect(ph.length).toBeGreaterThan(20);
    for (let i = 0; i < ph.length; i++) { expect(PHONEMES[ph[i]!.p], ph[i]!.p).toBeDefined(); if (i) expect(ph[i]!.start).toBeGreaterThanOrEqual(ph[i - 1]!.start + ph[i - 1]!.dur - 0.002); }
  });
  it('/k/ lève le DOS, /t/ la POINTE, une nasale abaisse le voile', () => {
    const at = (p: string) => poseAt([{ p: 'a', start: 0, dur: 0.1 }, { p, start: 0.1, dur: 0.1 }, { p: 'a', start: 0.2, dur: 0.1 }], 0.15);
    expect(at('k').back).toBeGreaterThan(0.7); expect(at('k').tip).toBeLessThan(0); expect(at('t').tip).toBeGreaterThan(0.7); expect(at('t').back).toBeLessThan(0.3);
    expect(at('an').velum).toBeLessThan(0.35); expect(at('a').velum).toBeGreaterThan(0.8);
  });
});

describe('mouth3d v3 : grammaire expressive 2D', () => {
  const all = Object.entries(FAMILIES).flatMap(([family, d]) => Object.keys(d.variants).map((variant) => ({ family, variant })));
  it('aucun chemin 2D orphelin', () => { expect(unmappedPaths()).toEqual([]); });
  it('les 55 variantes donnent une bouche 3D valide ; hors « rest » et « MBP », elles la modifient', () => {
    expect(all.length).toBeGreaterThanOrEqual(55);
    for (const l of all) {
      const out = applyGrammar({}, [{ ...l, intensity: 1 } as never]);
      expect(() => Mouth3D.parse(out), `${l.family}.${l.variant}`).not.toThrow();
      if (!['rest', 'MBP'].includes(l.variant)) expect(Object.keys(out).length, `${l.family}.${l.variant}`).toBeGreaterThan(0);
    }
  });
  it('une seule entrée `express` pour les deux vocabulaires', () => {
    const both = express({}, [{ name: 'broadSmile', intensity: 0.5 }, { family: 'surprise', variant: 'gasp', intensity: 1 } as never]);
    expect((both.muscles as { smile: number }).smile).toBeGreaterThan(0.2); expect((both.jaw as { open: number }).open).toBeGreaterThan(0.1);
    expect(Object.keys(EXPRESSIONS).length).toBeGreaterThanOrEqual(21);
  });
});

describe('mouth3d v3 : vérification', () => {
  it('une VRAIE fuite (poche retirée) est détectée', () => {
    const R = renderMouth({ jaw: { open: 0.8 } }, small), gb = R.shaded.gb, M = R.assembly.meshes;
    const id = Int16Array.from(gb.id, (k) => (k && ['cavity', 'pharynx', 'fauces-front', 'fauces-back'].includes(M[k - 1]!.name) ? 0 : k));
    const check = checkStyle({ ...R, shaded: { ...R.shaded, gb: { ...gb, id } } }).find((c) => c.id === 'percees-de-fond-dans-la-bouche')!;
    expect(check.ok).toBe(false);
  });
  it('tête entière : la mâchoire reste d’un seul tenant de face, de 3/4 et de profil', () => {
    const spec = headSpecFromProfile(generateRandomProfile(7), undefined, { knots: [[0, -1], [180, -1]] });
    for (const yaw of [0, 45, 90]) expect(checkHead(spec, { jaw: { open: 1 } }, { yaw, pitch: 0 }, { ss: 1 }).checks.filter((c) => !c.ok), `${yaw}`).toEqual([]);
  });
  it('les bouches générées (nouveaux traits compris) passent tous les contrôles', () => {
    for (const seed of [3, 33, 48, 90, 117]) expect(failed(generateMouth(seed).mouth), `${seed}`).toEqual([]);
  });
  it('matrice croisée : toutes les PAIRES de facteurs sont couvertes', () => {
    const cases = crossedCases(), names = Object.keys(FACTORS) as (keyof typeof FACTORS)[];
    for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) expect(new Set(cases.map((c) => `${c[names[a]!]}|${c[names[b]!]}`)).size).toBe(FACTORS[names[a]!].length * FACTORS[names[b]!].length);
  });
  it('matrice croisée : un échantillon régulier passe sans échec (campagne complète : scripts/artefacts-mouth3d-v3.ts)', () => {
    expect(crossedCampaign(crossedCases().filter((_, i) => i % 9 === 0)).failures).toEqual([]);
  }, 180_000);
});

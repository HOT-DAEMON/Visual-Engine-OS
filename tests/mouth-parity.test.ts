import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { cellSvg } from '../scripts/lib/board';
import { FaceParams, type FaceParamsInput } from '../src/schema';
import { faceLandmarks } from '../src/face/landmarks';
import { mouthGeometry } from '../src/face/mouth/geometry';
import { mouthExt, mouthRichDraw } from '../src/face/mouth/ext';
import { noseGeometry } from '../src/face/nose';
import { FAMILIES } from '../src/face/mouth/grammar/families';
import { express2D, NAMED_2D } from '../src/face/mouth/grammar/named';
import { speak2D, VISEME_2D } from '../src/face/mouth/speech-2d';
import { textToPhones } from '../src/face/mouth/shared/g2p-fr';
import { contrast, inkTone } from '../src/face/mouth/ext/ink';
import { mouthRichChecks } from '../src/verify/mouth-rich';
import { fromFaceMouth } from '../src/mouth3d/host/face-bridge';
import { EXPRESSIONS } from '../src/mouth3d/expressions';
import { PHONEMES } from '../src/mouth3d/speech';
import { renderMouth } from '../src/mouth3d/render/image';
import type { Mouth3DInput } from '../src/mouth3d/schema';

/**
 * PARITÉ 2D ↔ VOLUMÉTRIQUE. Chaque fonction est déclarée UNE fois avec ses deux écritures ; le test échoue si l'une des deux ne change rien.
 * Ajouter une capacité à un moteur sans l'ajouter à l'autre doit passer par cette table (ou par la liste d'écarts assumés de docs/MOUTH2D-PARITY.md).
 */
const hash = (s: string | Uint8Array | Uint8ClampedArray): string => createHash('sha1').update(s).digest('hex');
const rich = { teeth: { upper: 1, lower: 0.9 }, gums: 1, lips: { mode: 'detailed' }, dentition: { mode: 'individual', crownHeight: 0.8 }, oral: { mode: 'anatomical', isthmus: { fauces: 1 } } };
const base2 = { open: 0.7, curve: 0.3, muscles: { raiseL: 0.4, raiseR: 0.4 }, ...rich };
const deep = (a: any, b: any): any => (b && typeof b === 'object' && !Array.isArray(b) ? Object.fromEntries([...new Set([...Object.keys(a ?? {}), ...Object.keys(b)])].map((k) => [k, k in b ? deep(a?.[k], b[k]) : a[k]])) : b);
const draw2 = (mouth: object): string => hash(cellSvg({ seed: 321, focus: 'face', light: { azimuthDeg: 330, elevationDeg: 55 }, patch: { anatomyEngine: 'structured', mouth } } as never, 300, 360).svg);
const base3: Mouth3DInput = { jaw: { open: 0.7 }, muscles: { smile: 0.6, upperRaise: 0.9 }, lips: { upperFollow: 1.5 } };   // sourire gingival : la gencive doit se voir pour être jugée
const draw3 = (input: Mouth3DInput): string => hash(renderMouth(input, { width: 200, height: 160, ss: 2 }).rgba);
const tooth = (two: object, three: object): [object, Mouth3DInput] => [{ dentition: { teeth: [{ slot: -1, ...two }] } }, { teeth: { each: { '11': three } } }];

const PARITY: Record<string, [mouth2D: object, mouth3D: Mouth3DInput, pose3D?: Mouth3DInput]> = {
  isthme: [{ oral: { isthmus: { fauces: 0 } } }, { palate: { velum: 1, uvula: 1 } }],
  amygdales: [{ oral: { isthmus: { tonsils: 1 } } }, { palate: { tonsils: 1 } }],
  voile: [{ oral: { isthmus: { velum: 0 } } }, { palate: { velum: 0 } }],
  luette: [{ oral: { isthmus: { uvula: 1 } } }, { palate: { uvula: 1 } }],
  'dos de la langue': [{ oral: { tongue: { back: 1 } } }, { tongue: { back: 1 } }],
  'cassure du bord': [{ dentition: { broken: [{ slot: -1, amount: 0.8, kind: 'edge' }] } }, { teeth: { each: { '11': { chip: 0.8, chipKind: 'edge' } } } }],
  'cassure en encoche': [{ dentition: { broken: [{ slot: -1, amount: 0.9, kind: 'notch' }] } }, { teeth: { each: { '11': { chip: 0.9, chipKind: 'notch' } } } }],
  'conoïde': tooth({ form: 'peg' }, { form: 'peg' }),
  Hutchinson: tooth({ form: 'notched' }, { form: 'notched' }),
  'gémination': tooth({ form: 'geminated' }, { form: 'geminated' }),
  hypoplasie: tooth({ form: 'hypoplastic' }, { form: 'hypoplastic' }),
  'fêlure': tooth({ crack: 0.9 }, { crack: 0.9 }),
  usure: tooth({ wear: 1 }, { wear: 1 }),
  relief: tooth({ relief: 1 }, { relief: 1 }),
  'translucidité propre': tooth({ translucency: 1 }, { translucency: 1 }),
  'teinte propre': tooth({ color: '#b08850' }, { color: '#b08850' }),
  tartre: [{ dentition: { stain: 1 } }, { teeth: { stain: 1 } }],
  "forme d'arcade": [{ dentition: { arch: { form: 'tapered' } } }, { teeth: { arch: { form: 'tapered' } } }],
  "largeur d'arcade": [{ dentition: { arch: { width: -1 } } }, { teeth: { arch: { width: -1 } } }],
  'mélanine': [{ dentition: { gumline: { melanin: 1 } } }, { gums: { melanin: 1 } }],
  'biotype gingival': [{ dentition: { gumline: { thickness: 0 } } }, { gums: { thickness: 0 } }],
  'élévateur gauche': [{ muscles: { raiseL: 1 } }, { muscles: { upperRaiseL: 1 } }],
  'élévateur droit': [{ muscles: { raiseR: 1 } }, { muscles: { upperRaiseR: 1 } }],
  'abaisseur gauche': [{ muscles: { depressL: 1 } }, { muscles: { lowerDepressL: 1 } }],
  'abaisseur droit': [{ muscles: { depressR: 1 } }, { muscles: { lowerDepressR: 1 } }],
  'masséter': [{ muscles: { masseter: 1 } }, { cheeks: { masseter: 1 }, jaw: { open: 0.7, clench: 1 } }],
  'salive : film': [{ saliva: { state: 'light' } }, { saliva: { state: 'dry' } }],
  'salive : gouttes': [{ saliva: { state: 'drops' } }, { saliva: { state: 'drops' } }],
  'salive : filaments': [{ saliva: { state: 'strings' } }, { saliva: { state: 'strings' } }],
  'salive : accumulation': [{ saliva: { state: 'pooling' } }, { saliva: { state: 'pooling' } }],
  'salive : écoulement': [{ saliva: { state: 'flowing' } }, { saliva: { state: 'flowing' } }],
  'récession': [{ dentition: { gumline: { recession: 1 } } }, { gums: { recession: 1 } }],
  'récession d’une dent': tooth({ recession: 1 }, { recession: 1 }),
  inflammation: [{ dentition: { gumline: { inflammation: 1 } } }, { gums: { inflammation: 1 } }],
  // Le piqueté vit sur la gencive ATTACHÉE : en 3D elle ne se découvre qu'avec les deux lèvres écartées (pose donnée en 3ᵉ position).
  'piqueté': [{ dentition: { gumline: { stipple: 1 } } }, { gums: { stipple: 1 } }, { jaw: { open: 0.5 }, muscles: { lowerDepress: 1, upperRaise: 1 }, lips: { upperFollow: 1.5, upper: 4, lower: 5 }, gums: { stipple: 0 } }],
  sillon: [{ dentition: { gumline: { sulcus: 1 } } }, { gums: { sulcus: 1 } }],
  'liseré marginal': [{ dentition: { gumline: { margin: 1 } } }, { gums: { margin: 1 } }],
  'festons irréguliers': [{ dentition: { gumline: { irregularity: 1 } } }, { gums: { irregularity: 1 } }],
  'asymétrie des papilles': [{ dentition: { gumline: { papillaAsym: 1 } } }, { gums: { papillaAsym: 1 } }],
  'teinte de gencive': [{ dentition: { gumline: { color: '#7a3050' } } }, { gums: { color: '#7a3050' } }],
  'joues gonflées': [{ muscles: { puff: 1 } }, { cheeks: { puff: 1 } }],
  'joues creusées': [{ muscles: { hollow: 1 } }, { cheeks: { hollow: 1 } }],
  buccinateur: [{ muscles: { buccinator: 1 } }, { muscles: { buccinator: 1 } }],
  'humidité par zone': [{ saliva: { state: 'wet', local: { lips: 0, teeth: 0, gums: 0 } } }, { saliva: { state: 'wet', local: { lips: 0, teeth: 0, gums: 0 } } }],
  'gouttes placées': [{ saliva: { state: 'wet', dropletsAt: [{ s: 0.3, t: 0.5, size: 2.4 }] } }, { saliva: { state: 'wet', dropletsAt: [{ s: 0.3, t: 0.5, size: 2.4 }] } }],
  'taille des gouttes': [{ saliva: { state: 'drops', dropletSize: 2.4 } }, { saliva: { state: 'drops', dropletSize: 2.4 } }],
  'fils : rupture': [{ saliva: { state: 'strings', breakLength: 4 } }, { saliva: { state: 'strings', breakLength: 45 } }],   // en 3D les fils de cette pose sont déjà rompus
  'fils : ancrage langue': [{ saliva: { state: 'strings', stringAnchor: 'tongue' } }, { saliva: { state: 'strings', stringAnchor: 'tongue' } }],
  'teinte de salive': [{ saliva: { state: 'drops', tint: '#c8e6a0' } }, { saliva: { state: 'drops', tint: '#c8e6a0' } }],
  accumulation: [{ saliva: { state: 'wet', pool: 1 } }, { saliva: { state: 'wet', pool: 1 } }],
};

describe('parité 2D ↔ 3D : chaque fonction agit dans les deux moteurs', () => {
  const two = draw2(base2), three = draw3(base3);
  const wet2 = new Map<string, string>(), wet3 = new Map<string, string>();
  it.each(Object.entries(PARITY))('%s', (_name, [m2, m3, pose3D]) => {
    // Un réglage de salive se compare à la bouche DÉJÀ dans le même état : sinon l'état seul suffirait à passer.
    const s2 = (m2 as { saliva?: Record<string, unknown> }).saliva, s3 = (m3 as { saliva?: Record<string, unknown> }).saliva;
    const tuned = s2 && s3 && Object.keys(s2).length > 1, state = tuned ? String(s2['state']) : '';
    if (tuned && !wet2.has(state)) { wet2.set(state, draw2(deep(base2, { saliva: { state } }))); wet3.set(state, draw3(deep(base3, { saliva: { state } }))); }
    if (tuned) { expect(draw2(deep(base2, m2)), 'réglage 2D sans effet').not.toBe(wet2.get(state)); expect(draw3(deep(base3, m3)), 'réglage 3D sans effet').not.toBe(wet3.get(state)); return; }
    expect(draw2(deep(base2, m2)), '2D inchangé').not.toBe(two);
    if (pose3D) { expect(draw3(deep(pose3D, m3)), '3D inchangé').not.toBe(draw3(pose3D)); return; }
    expect(draw3(deep(base3, m3)), '3D inchangé').not.toBe(three);
  });
  it('les mêmes 21 expressions nommées existent des deux côtés et agissent en 2D', () => {
    expect(Object.keys(NAMED_2D).sort()).toEqual(Object.keys(EXPRESSIONS).sort());
    const flat = JSON.stringify(FaceParams.parse(express2D({}, 'inconnue')));
    for (const name of Object.keys(NAMED_2D)) expect(JSON.stringify(FaceParams.parse(express2D({}, name))), name).not.toBe(flat);
  });
  it('une expression 2D CONSERVE la bouche de départ (modes, denture, gosier) et les expressions « langue tirée » la tirent', () => {
    const rich2 = { anatomyEngine: 'structured', mouth: { dentition: { mode: 'individual', stain: 0.7 }, oral: { mode: 'anatomical', isthmus: { fauces: 1 } }, lips: { mode: 'detailed' } } } as FaceParamsInput;
    for (const name of Object.keys(NAMED_2D)) {
      const p = FaceParams.parse(express2D(rich2, name));
      expect([p.anatomyEngine, p.mouth.dentition.mode, p.mouth.dentition.stain, p.mouth.oral.mode, p.mouth.oral.isthmus.fauces, p.mouth.lips.mode], name).toEqual(['structured', 'individual', 0.7, 'anatomical', 1, 'detailed']);
    }
    for (const name of ['yuck', 'cheeky']) {
      const p = FaceParams.parse(express2D(rich2, name)), lm = faceLandmarks(p, 1000, 1200), base = mouthGeometry(p, lm);
      expect(mouthExt(p, lm, base, noseGeometry(p, lm)).oral?.out, `${name} : langue tirée dessinée`).toBeTruthy();
    }
  });
  it('les 55 variantes de grammaire restent la source commune', () => { expect(Object.values(FAMILIES).reduce((n, f) => n + Object.keys(f.variants).length, 0)).toBeGreaterThanOrEqual(55); });
  it('un même texte français parle dans les deux moteurs', () => {
    const phones = textToPhones('Bonjour, la bouche parle. Ma langue touche les dents, un deux trois.');
    for (const ph of phones) { expect(VISEME_2D[ph.p], `2D ${ph.p}`).toBeDefined(); expect(PHONEMES[ph.p], `3D ${ph.p}`).toBeDefined(); }
    expect(Object.keys(VISEME_2D).sort()).toEqual(Object.keys(PHONEMES).sort());
    const at = (p: string): any => speak2D({}, [{ p, start: 0, dur: 0.2 }], 0.1).mouth;
    expect(at('k').oral.tongue.back).toBeGreaterThan(0.7); expect(at('an').oral.isthmus.velum).toBeLessThan(0.3); expect(at('a').open).toBeGreaterThan(at('m').open ?? 0);
  });
  it('une description 2D pilote la 3D (pont)', () => {
    const p = FaceParams.parse({ mouth: { ...rich, dentition: { mode: 'individual', arch: { form: 'square', width: 0.5 }, teeth: [{ slot: 1, form: 'peg', wear: 0.4 }], broken: [{ slot: -1, amount: 0.7, kind: 'notch' }], gumline: { melanin: 0.6 } }, muscles: { raiseL: 0.5, masseter: 1 }, saliva: { state: 'drops' } } } as FaceParamsInput);
    const q = fromFaceMouth(p) as any;
    expect(q.teeth.arch).toEqual({ form: 'square', width: 0.5 }); expect(q.teeth.each['21'].form).toBe('peg'); expect(q.teeth.each['11']).toMatchObject({ chip: 0.7, chipKind: 'notch' });
    expect(q.gums.melanin).toBe(0.6); expect(q.muscles.upperRaiseL).toBe(0.5); expect(q.cheeks.masseter).toBe(1); expect(q.saliva.state).toBe('drops'); expect(() => renderMouth(q, { width: 120, height: 100, ss: 1 })).not.toThrow();
  });
});

describe('2D : vérification des axes de parité', () => {
  const run = (mouth: object, skin = '#c68f6a') => {
    const p = FaceParams.parse({ anatomyEngine: 'structured', mouth } as FaceParamsInput), lm = faceLandmarks(p, 1000, 1200), base = mouthGeometry(p, lm), nose = noseGeometry(p, lm);
    return mouthRichChecks({ p, lm, nose, base, ext: mouthExt(p, lm, base, nose) }, skin).filter((c) => !c.ok && c.severity === 'error').map((c) => `${c.id}=${c.value}`);
  };
  it('60 bouches tirées (3 niveaux), ouvertes ou non, passent les contrôles', () => {
    for (const level of ['controlled', 'combinatorial', 'experimental'] as const) for (let seed = 1; seed <= 20; seed++) expect(run({ open: (seed % 5) / 5, gums: 0.7, ...mouthRichDraw(seed, level) }), `${level} ${seed}`).toEqual([]);
  });
  it("trait sur peau foncée : l'ancienne encre échouait, la nouvelle passe ; peau claire inchangée", () => {
    const skin = '#4b2e24', lip = '#b5575f';
    expect(contrast('#4a1f22', skin)).toBeLessThan(1.4);   // ancienne encre : 30 % de la couleur de lèvre
    expect(contrast(inkTone(null, lip, skin), skin)).toBeGreaterThanOrEqual(1.4);
    expect(inkTone(null, lip, '#e8c4a8')).not.toBe(inkTone(null, lip, skin));
    expect(run({ repr: { mode: 'minimal' } }, skin)).toEqual([]);
  });
});

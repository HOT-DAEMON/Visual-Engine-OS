/**
 * Preuves de la PARITÉ 2D ↔ volumétrique. `npx tsx scripts/artefacts-mouth2d-parity.ts <section…>` (sans argument : tout).
 * Sections : tetes, parite, oral, dents, parole, expressions, reglages, variete.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { FaceParamsInput } from '../src/schema';
import { express2D, NAMED_2D } from '../src/face/mouth/grammar/named';
import { mouthExtDraw } from '../src/face/mouth/ext';
import { speak2D } from '../src/face/mouth/speech-2d';
import { textToPhones } from '../src/face/mouth/shared/g2p-fr';
import { renderMouth, express, type Mouth3DInput } from '../src/mouth3d';
import { poseAt, toMouth } from '../src/mouth3d/speech';
import { board, cell } from './lib/board';

type Cell = { label: string; png: Buffer };
const OUT = resolve('artefacts/mouth2d-parity');
mkdirSync(OUT, { recursive: true });
const LIGHT = { azimuthDeg: 330, elevationDeg: 55 };
const save = (name: string, title: string, cells: Cell[], cols: number, w: number, h: number): void => { writeFileSync(`${OUT}/${name}`, board(title, cells, cols, w, h)); console.log(name, cells.length); };
const draw = (label: string, patch: object, o: { seed?: number; focus?: 'face' | 'mouth'; w?: number; h?: number } = {}): Cell => ({ label, png: cell({ seed: o.seed ?? 321, focus: o.focus ?? 'mouth', light: LIGHT, patch: { anatomyEngine: 'structured', ...patch } } as never, o.w ?? 420, o.h ?? 320).png });
/** Réglage de démonstration : dents lisibles, silhouette arrondie, modes étendus. */
const LOOK = { color: '#b4505e', finish: { sculpt: { mode: 'on' } } };
const RICH = { ...LOOK, teeth: { upper: 1, lower: 0.9 }, shape: { preset: 'plumpRound', pucker: 0.3 }, lips: { mode: 'detailed' }, dentition: { mode: 'individual', crownHeight: 0.85 }, oral: { mode: 'anatomical', isthmus: { fauces: 1 } } };
const wide = { open: 0.95, gums: 0.8, tongue: 0.7, ...RICH };
const smile = { open: 0.62, curve: 0.45, gums: 1, muscles: { raiseL: 0.6, raiseR: 0.6 }, ...RICH, shape: { preset: 'plumpRound' } };
const merge = (a: any, b: any): any => (b && typeof b === 'object' && !Array.isArray(b) ? Object.fromEntries([...new Set([...Object.keys(a ?? {}), ...Object.keys(b)])].map((k) => [k, k in b ? merge(a?.[k], b[k]) : a[k]])) : b);
const m = (label: string, mouth: object, extra: object = {}): Cell => draw(label, { mouth: merge(wide, mouth), ...extra });
const s = (label: string, mouth: object): Cell => draw(label, { mouth: merge(smile, mouth), deform: { expression: { smile: 0.8 } } });

const SECTIONS: Record<string, () => void> = {
  tetes() {
    const names = ['broadSmile', 'laugh', 'shout', 'surprise', 'contempt', 'yuck'];
    save('01-tetes-entieres.png', 'Têtes entières 2D : bouche enrichie (gosier, anomalies, salive, muscles) sur quatre visages', [321, 7, 48, 90].flatMap((seed) => names.map((name, i) => {
      const x = mouthExtDraw(seed + i, 'controlled') as any;
      const base = { anatomyEngine: 'structured', mouth: { ...x.mouth, ...LOOK, teeth: { upper: 0.95, lower: 0.75 } } } as FaceParamsInput;
      return draw(`graine ${seed} · ${name}`, express2D(base, name) as object, { seed, focus: 'face', w: 320, h: 380 });
    })), 6, 320, 380);
  },
  parite() {
    const view = { width: 420, height: 320, span: 74, focusY: 6 };
    const pairs: [string, object, Mouth3DInput][] = [
      ['gosier et amygdales', { oral: { isthmus: { tonsils: 1, velum: 0.2, uvula: 1 } } }, { jaw: { open: 0.9 }, palate: { tonsils: 1, velum: 0.2, uvula: 1 } }],
      ['dos de la langue', { open: 0.6, oral: { tongue: { back: 1 } } }, { jaw: { open: 0.5 }, tongue: { back: 1 } }],
      ['salive : écoulement', { saliva: { state: 'flowing' } }, { jaw: { open: 0.55 }, saliva: { state: 'flowing' } }],
      ['élévateur droit seul', { open: 0.1, muscles: { raiseR: 1 } }, { muscles: { upperRaiseR: 1 } }],
    ];
    save('02-parite-2d-3d.png', 'Même description : 2D (gauche), 3D (droite)', pairs.flatMap(([label, two, three]) => [m(`2D · ${label}`, two), { label: `3D · ${label}`, png: renderMouth(three, view).png }]), 2, 420, 320);
  },
  oral() {
    save('03-gosier-langue-salive.png', 'Isthme du gosier, dos de la langue, états de salive (2D)', [
      m('gosier', {}), m('voile bas, amygdales', { oral: { isthmus: { tonsils: 1, velum: 0, uvula: 1 } } }), m('dos relevé /k/', { open: 0.6, oral: { tongue: { back: 1 } } }),
      m('salive légère', { saliva: { state: 'light' } }), m('gouttes', { saliva: { state: 'drops' } }), m('filaments', { open: 0.55, saliva: { state: 'strings' } }),
      m('accumulation', { saliva: { state: 'pooling' } }), m('écoulement', { saliva: { state: 'flowing' } }), m('masséters, dents serrées', { open: 0.05, muscles: { masseter: 1 } }, { deform: { articulation: { clench: 1 } } }),
    ], 3, 420, 320);
  },
  dents() {
    save('04-dents-gencives.png', 'Anomalies dentaires, forme d’arcade, gencives (2D)', [
      s('naturel', {}), s('bord cassé · encoche', { dentition: { broken: [{ slot: -1, amount: 0.8, kind: 'edge' }, { slot: 1, amount: 0.9, kind: 'notch' }] } }), s('conoïdes, fêlure', { dentition: { teeth: [{ slot: -2, form: 'peg' }, { slot: 2, form: 'peg' }, { slot: 1, crack: 0.9 }] } }),
      s('Hutchinson', { dentition: { teeth: [{ slot: -1, form: 'notched' }, { slot: 1, form: 'notched' }] } }), s('gémination, hypoplasie', { dentition: { teeth: [{ slot: -1, form: 'geminated' }, { slot: 1, form: 'hypoplastic' }, { slot: 2, form: 'hypoplastic' }] } }), s('tartre, usure', { dentition: { stain: 0.8, teeth: [{ slot: -1, wear: 1 }, { slot: 1, wear: 1 }] } }),
      s('arcade en V, étroite', { dentition: { arch: { form: 'tapered', width: -1 } } }), s('mélanine', { dentition: { gumline: { melanin: 1, height: 1 } } }), s('biotype fin, arcade large', { dentition: { arch: { form: 'square', width: 1 }, gumline: { thickness: 0, height: 1 } } }),
    ], 3, 420, 320);
  },
  parole() {
    const text = 'Bonjour, ma langue touche les dents.', phones = textToPhones(text, 0.9);
    const pick = phones.filter((_, i) => i % 2 === 0).slice(0, 8);
    const base = { anatomyEngine: 'structured', mouth: { lips: { mode: 'detailed' }, dentition: { mode: 'individual' }, oral: { mode: 'anatomical', isthmus: { fauces: 1 } }, teeth: { upper: 0.9, lower: 0.8 } } } as FaceParamsInput;
    save('05-parole-2d-3d.png', `Un même texte, deux moteurs : « ${text} » (2D en haut, 3D en bas)`, [
      ...pick.map((p) => draw(`2D /${p.p}/`, speak2D(base, phones, p.start + p.dur / 2) as object, { w: 280, h: 220 })),
      ...pick.map((p) => ({ label: `3D /${p.p}/`, png: renderMouth(toMouth({}, poseAt(phones, p.start + p.dur / 2)), { width: 280, height: 220 }).png })),
    ], 8, 280, 220);
  },
  expressions() {
    const base = { anatomyEngine: 'structured', mouth: { ...LOOK, lips: { mode: 'detailed' }, dentition: { mode: 'individual' }, oral: { mode: 'anatomical', isthmus: { fauces: 1 } } } } as FaceParamsInput;
    save('06-expressions-21.png', 'Les 21 expressions nommées, en 2D (haut de chaque paire) et en 3D', Object.keys(NAMED_2D).flatMap((name) => [draw(`2D ${name}`, express2D(base, name) as object, { w: 240, h: 190 }), { label: `3D ${name}`, png: renderMouth(express({}, [{ name: name as never }]), { width: 240, height: 190, span: 80, focusY: 5 }).png }]), 6, 240, 190);
  },
  reglages() {
    const g = (label: string, gumline: object): Cell => s(label, { muscles: { raiseL: 1, raiseR: 1 }, gums: 1, dentition: { crownHeight: 0.6, gumline: { height: 1, ...gumline } } });
    save('08-gencives-salive.png', 'Réglages portés de la 3D : gencives et salive', [
      g('gencive neutre', {}), g('récession', { recession: 1 }), g('inflammation', { inflammation: 1 }), g('piqueté et liseré', { stipple: 1, margin: 1 }), g('sillon', { sulcus: 1 }), g('irrégulière, papilles', { irregularity: 1, papillaAsym: 1 }),
      m('gouttes placées jusqu’au menton', { saliva: { state: 'wet', dropletsAt: [{ s: 0.3, t: 1.8, size: 2.2 }, { s: -0.4, t: 1.3, size: 1.6 }] } }), m('fils ancrés à la langue, teintés', { saliva: { state: 'strings', stringAnchor: 'tongue', tint: '#d6ecb0', stringRadius: 0.9, breakLength: 45 } }), m('fils rompus', { saliva: { state: 'strings', breakLength: 4 } }),
    ], 3, 420, 320);
    save('09-joues.png', 'Joues : neutres, gonflées, creusées, buccinateur, masséters', ([['neutre', {}], ['gonflées', { puff: 1 }], ['creusées', { hollow: 1 }], ['buccinateur', { buccinator: 1 }], ['masséters', { masseter: 1 }]] as [string, object][]).map(([label, muscles]) => draw(label, { mouth: { muscles } }, { focus: 'face', w: 320, h: 380 })), 5, 320, 380);
  },
  variete() {
    save('07-variete-tetes.png', '24 graines du générateur de bouches (axes de parité compris), têtes entières', Array.from({ length: 24 }, (_, i) => {
      const x = mouthExtDraw(i + 1, i % 3 === 0 ? 'combinatorial' : 'controlled') as any;
      return draw(`graine ${i + 1}`, { mouth: { open: 0.25 + 0.1 * (i % 4), gums: 0.6, ...x.mouth }, deform: x.deform }, { seed: i + 1, focus: 'face', w: 320, h: 380 });
    }), 6, 320, 380);
  },
};
const wanted = process.argv.slice(2);
for (const name of wanted.length ? wanted : Object.keys(SECTIONS)) SECTIONS[name]!();

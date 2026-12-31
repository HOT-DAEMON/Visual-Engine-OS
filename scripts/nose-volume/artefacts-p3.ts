import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePngRgba } from '../../src/core/png';
import { composeNose } from '../../src/face/nose/grammar';
import { noseCrop, FRAME_H, FRAME_W } from '../diversity/nose-axes';
import { headShot, noseShot, sheet, specOf, volumeCase, type Img, type Shot } from './kit';

/**
 * Preuves de la Priorité 3 (`docs/NOSE-P3-DORSUM.md`). Une section par appel (chacune tient sous 5 min sur un processeur) :
 * `npx tsx scripts/nose-volume/artefacts-p3.ts tete|dos|cotes|pointe|greffes|2d`. La planche de face avant/après : `artefacts-p3-face.ts`.
 */
const DIR = 'artefacts/nez-p3';
const save = (name: string, rows: Img[][]): void => { mkdirSync(DIR, { recursive: true }); const s = sheet(rows); writeFileSync(`${DIR}/${name}.png`, encodePngRgba(s.w, s.h, s.rgba)); };
const droit = (nose: Record<string, unknown> = {}) => specOf(volumeCase('droit', nose));
const near = (nose: Record<string, unknown>, view: Shot = {}): Img => noseShot(droit(nose), { ...view, res: 800, zoom: 2.8 }, 260, 270);
const right = (s: Record<string, number>) => ({ sides: { right: s } });

const SECTIONS: Record<string, () => void> = {
  // TÊTE ENTIÈRE : face, trois quarts, profil. Lignes : droit ; aquilin ; busqué à côtés inégaux ; grec ; charnu à grande pointe pincée.
  tete: () => save('03-tete-entiere', [
    volumeCase('droit'), volumeCase('aquilin'), volumeCase('busque', right({ flare: 0.8, lift: 0.7, nostrilSize: 0.8 })), volumeCase('grec'),
    volumeCase('charnu', { morph: { tip: { size: 0.9 } }, domes: { pinch: 0.8 } }),
  ].map((c) => { const spec = specOf(c); return [0, 35, 90].map((yaw) => headShot(spec, { yaw }, 560)); })),
  // DOS, de profil : droit ; bosse courte ; bosse longue ; cartilage creux ; cartilage bombé ; bosse haute + creux (S).
  dos: () => save('04-dos-profil', [[{}, { hump: 0.8, humpSpan: -0.8 }, { hump: 0.8, humpSpan: 0.9 }, { cartilage: -1 }, { cartilage: 1 }, { hump: 0.8, humpAt: -0.6, cartilage: -0.8 }]
    .map((bridge) => noseShot(droit({ morph: { bridge } }), { yaw: 90, res: 700, zoom: 2 }, 240, 300))]),
  // CÔTÉ DROIT SEUL. Haut, de face : référence, évasement ±, hauteur, insertion. Bas, contre-plongée : référence, taille ±, forme, inclinaison.
  cotes: () => save('05-cotes', [
    [{}, right({ flare: 1 }), right({ flare: -1 }), right({ height: 1 }), right({ lift: 1 })].map((n) => near(n)),
    [{}, right({ nostrilSize: 1 }), right({ nostrilSize: -1 }), right({ nostrilShape: -1 }), right({ nostrilTilt: -1 })].map((n) => near(n, { pitch: 35 })),
  ]),
  // Haut : pointe petite, moyenne, grande ; dômes hauts, bas. Bas : les trois tailles de profil ; attache pincée ; dômes écartés.
  pointe: () => save('06-pointe-domes', [
    [...[-1, 0, 1].map((size) => near({ morph: { tip: { size } } })), near({ domes: { height: 1 } }), near({ domes: { height: -1 } })],
    [...[-1, 0, 1].map((size) => near({ morph: { tip: { size } } }, { yaw: 90 })), near({ domes: { pinch: 1 } }), near({ domes: { separation: 0.9, prominence: 0.8 } })],
  ]),
  // GREFFES (dos + pointe + base de familles différentes), face puis profil.
  greffes: () => {
    const specs = ([{ dorsum: 'busque', tip: 'charnu', base: 'fin' }, { dorsum: 'ensellure', tip: 'fin', base: 'epate' }, { dorsum: 'retrousse', tip: 'bifide', base: 'epate' }, { dorsum: 'grec', tip: 'bouton', base: 'charnu' }] as const)
      .map((graft) => specOf({ seed: 102, nose: { volume: {}, ...composeNose(102, { family: 'droit', asymmetry: 'none', graft }).nose } }));
    save('07-greffes', [0, 90].map((yaw) => specs.map((s) => noseShot(s, { yaw, res: 700, zoom: 2.2 }, 260, 320))));
  },
  // RENDU 2D SCULPTÉ : référence ; bosse ; cartilage creux ; dômes hauts ; attache pincée ; côté droit (aile + narine + sillon).
  '2d': () => save('08-rendu-2d', [[{}, { 'morph.bridge.hump': 0.9 }, { 'morph.bridge.cartilage': -1 }, { 'domes.height': 1 }, { 'domes.pinch': 1 }, { sides: { right: { flare: 1, height: 1, nostrilSize: 1, groove: 1 } } }]
    .map((edit) => ({ w: FRAME_W, h: FRAME_H, rgba: new Uint8ClampedArray(noseCrop(102, 'sculpted', edit).pixels) }))]),
};
const section = SECTIONS[process.argv[2] ?? ''];
if (!section) throw new Error(`section attendue : ${Object.keys(SECTIONS).join(' | ')}`);
section();

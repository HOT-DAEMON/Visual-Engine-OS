import type { FamilyDef } from './types';
import { K } from './keys';

/** DÉFIANCE : compression et tension LOCALISÉE (une commissure, la mâchoire, la moue). */
export const defiance: FamilyDef = {
  default: 'tight',
  variants: {
    tight: () => ({ add: { [K.tension]: 0.65, [K.roll]: 0.3, [K.vermH]: -0.2, [K.curve]: -0.08, [K.pinch]: -0.3, [K.dimple]: 0.35, [K.sulcus]: 0.45, [K.clench]: 0.45 } }),
    jawSet: (s) => ({ add: { [K.clench]: 0.85, [K.jaw]: 0.3 * s, [K.disdain]: 0.2, [K.tension]: 0.5, [K.subC]: 0.4, [K.bumpL]: 0.4, [K.bumpR]: 0.4, [K.curve]: -0.1, [K.protr]: 0.25 } }),
    pursed: () => ({ add: { [K.pucker]: 0.55, [K.ooh]: 0.9, [K.open]: 0.03, [K.tension]: 0.55, [K.proj]: 0.7, [K.roll]: -0.2, [K.span]: -0.35, [K.pinch]: -0.6, [K.folds]: 0.2, [K.furD]: 0.4, [K.furN]: 0.3 } }),
    lopsided: (s) => ({ add: { [K.tension]: 0.5, [K.asym]: 0.5 * s, [K.dimple]: 0.7, [K.crease]: 0.5, [K.locAt]: 0.7 * s, [K.locAmt]: -0.8, [K.disdain]: 0.3 } }),
  },
};

/** DOULEUR : contraction, étirement, tremblement. */
export const pain: FamilyDef = {
  default: 'wince',
  variants: {
    wince: () => ({ add: { [K.grimace]: 0.85, [K.curve]: -0.3, [K.open]: 0.2, [K.tU]: 0.6, [K.tL]: 0.5, [K.tension]: 0.85, [K.shape]: 0.6, [K.pinch]: 0.6, [K.crease]: 0.5, [K.anger]: 0.2 } }),
    cry: () => ({ shake: 0.6, add: { [K.smile]: -0.55, [K.curve]: -0.5, [K.open]: 0.55, [K.tU]: 0.35, [K.tL]: 0.4, [K.tongue]: 0.35, [K.shape]: -0.4, [K.tension]: 0.3, [K.bumpL]: 0.6, [K.bumpR]: 0.6, [K.cDepth]: 0.4 } }),
    grit: () => ({ add: { [K.grimace]: 0.7, [K.anger]: 0.35, [K.open]: 0.1, [K.tU]: 0.8, [K.tL]: 0.8, [K.tension]: 0.8, [K.clench]: 0.9, [K.shape]: 0.8 } }),
    tremor: () => ({ shake: 1, add: { [K.grimace]: 0.45, [K.open]: 0.18, [K.tU]: 0.45, [K.tension]: 0.55, [K.irreg]: 0.45, [K.wave]: 0.4, [K.furI]: 0.3, [K.crease]: 0.35 } }),
  },
};

/** CARICATURE : exagération extrême et ASSUMÉE (au-delà de ce qu'un visage fait). Les autres familles s'exagèrent par `ExpressionLayer.exaggeration`. */
export const caricature: FamilyDef = {
  default: 'grin',
  variants: {
    grin: () => ({ set: { [K.dFam]: 'triangular' }, add: { [K.smile]: 1, [K.curve]: 0.8, [K.open]: 0.65, [K.tU]: 1, [K.tL]: 0.9, [K.shape]: 0.7, [K.cDepth]: 1, [K.dimple]: 1, [K.crease]: 0.8, [K.caric]: 0.5 } }),
    rubber: () => ({ add: { [K.smile]: -1, [K.curve]: -1, [K.sag]: 1, [K.proj]: 0.8, [K.roll]: -0.4, [K.subC]: 0.8, [K.bumpL]: 0.8, [K.bumpR]: 0.8, [K.sulcus]: 0.8, [K.folds]: 0.5, [K.caric]: 0.5 } }),
    scream: () => ({ add: { [K.surprise]: 1, [K.open]: 1, [K.tU]: 0.8, [K.tL]: 0.8, [K.tongue]: 0.8, [K.tOut]: 0.3, [K.shape]: 0.3, [K.cavity]: 0.4, [K.caric]: 0.8 } }),
    smug: (s) => ({ add: { [K.smile]: 0.7, [K.asym]: 1 * s, [K.locAt]: 0.8 * s, [K.locAmt]: 0.9, [K.dimple]: 1, [K.disdain]: 0.3, [K.tension]: 0.2, [K.caric]: 0.6 } }),
  },
};

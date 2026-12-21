import type { FamilyDef } from './types';
import { K } from './keys';

/** MÉPRIS : commissure unilatérale et asymétrie. `side` désigne le côté de l'IMAGE qui monte / tire. */
export const contempt: FamilyDef = {
  default: 'smirk',
  variants: {
    smirk: (s) => ({ add: { [K.smile]: 0.25, [K.curve]: 0.1, [K.asym]: 0.95 * s, [K.locAt]: 0.7 * s, [K.locAmt]: 0.6, [K.dimple]: 0.5, [K.tension]: 0.15 } }),
    sneer: (s) => ({ add: { [K.disdain]: 0.5, [K.disgust]: 0.55, [K.asym]: 0.9 * s, [K.curve]: -0.05, [K.open]: 0.1, [K.tU]: 0.45, [K.tension]: 0.3 } }),
    disdain: (s) => ({ add: { [K.disdain]: 0.85, [K.curve]: -0.35, [K.asym]: 0.45 * s, [K.tension]: 0.45, [K.bumpL]: 0.45, [K.bumpR]: 0.45, [K.sag]: 0.2 } }),
  },
};

/** SURPRISE : ouverture verticale, lèvres étirées ou arrondies. La largeur de la fente est RÉDUITE (une bouche surprise est haute, pas large). */
export const surprise: FamilyDef = {
  default: 'gasp',
  variants: {
    gasp: () => ({ add: { [K.surprise]: 0.6, [K.open]: 0.48, [K.span]: -0.3, [K.shape]: -0.1, [K.ooh]: 0.25, [K.tU]: 0.15, [K.cavity]: 0.2 } }),
    shock: () => ({ add: { [K.surprise]: 0.9, [K.open]: 0.85, [K.span]: -0.45, [K.ooh]: 0.15, [K.tU]: 0.25, [K.tL]: 0.15, [K.tongue]: -0.2, [K.tension]: -0.1 } }),
    awe: () => ({ add: { [K.surprise]: 0.45, [K.open]: 0.34, [K.span]: -0.15, [K.smile]: 0.1 } }),
    oh: () => ({ add: { [K.surprise]: 0.15, [K.ooh]: 0.85, [K.open]: 0.42, [K.span]: -0.5 } }),
  },
};

/** PEUR : étirement horizontal ET vertical, tremblement. */
export const fear: FamilyDef = {
  default: 'stretched',
  variants: {
    stretched: () => ({ add: { [K.grimace]: 0.75, [K.surprise]: 0.45, [K.open]: 0.4, [K.curve]: -0.15, [K.tU]: 0.55, [K.tL]: 0.5, [K.shape]: 0.55, [K.tension]: 0.5, [K.pinch]: 0.7, [K.irreg]: 0.2 } }),
    scream: () => ({ shake: 0.5, add: { [K.surprise]: 0.7, [K.grimace]: 0.45, [K.open]: 1, [K.tU]: 0.45, [K.tL]: 0.4, [K.tongue]: 0.35, [K.shape]: 0.25, [K.tension]: 0.3, [K.pinch]: 0.4, [K.cavity]: 0.3 } }),
    tremble: () => ({ shake: 1, add: { [K.surprise]: 0.3, [K.grimace]: 0.3, [K.open]: 0.2, [K.tU]: 0.35, [K.tension]: 0.45, [K.irreg]: 0.4, [K.wave]: 0.3, [K.pinch]: 0.4 } }),
    freeze: () => ({ add: { [K.grimace]: 0.55, [K.curve]: -0.25, [K.open]: 0.14, [K.tU]: 0.55, [K.tL]: 0.55, [K.tension]: 0.6, [K.shape]: 0.6, [K.pinch]: 0.55 } }),
  },
};

/** DÉGOÛT : lèvre supérieure relevée, asymétrie, langue qui sort (haut-le-cœur). */
export const disgust: FamilyDef = {
  default: 'sneer',
  variants: {
    retch: () => ({ add: { [K.disgust]: 1, [K.curve]: -0.45, [K.open]: 0.38, [K.tU]: 0.55, [K.tongue]: 0.3, [K.tOut]: 0.35, [K.roll]: -0.3, [K.shape]: -0.2, [K.cDepth]: 0.5 } }),
    sneer: (s) => ({ add: { [K.disgust]: 1, [K.curve]: -0.35, [K.open]: 0.2, [K.asym]: 0.7 * s, [K.tU]: 0.65, [K.locAt]: 0.5 * s, [K.locAmt]: 0.6, [K.tension]: 0.2 } }),
    distaste: () => ({ add: { [K.disgust]: 0.45, [K.curve]: -0.35, [K.proj]: 0.4, [K.roll]: 0.15, [K.sag]: 0.25, [K.sulcus]: 0.45, [K.subC]: 0.4, [K.tension]: 0.3 } }),
    gag: () => ({ add: { [K.disgust]: 0.8, [K.open]: 0.48, [K.tongue]: 0.45, [K.tOut]: 0.6, [K.curve]: -0.4, [K.tL]: 0.4 } }),
  },
};

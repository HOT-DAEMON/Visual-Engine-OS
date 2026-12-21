import type { FamilyDef } from './types';
import { K } from './keys';

/** SOURIRE : léger, large, asymétrique, forcé, retenu. La part « joues » vient de l'axe `smile` (remontée des joues, plis nasogéniens) : elle n'est pas dupliquée ici. */
export const smile: FamilyDef = {
  default: 'slight',
  variants: {
    slight: () => ({ add: { [K.smile]: 0.42, [K.curve]: 0.22, [K.folds]: 0.1, [K.open]: 0.02 } }),
    wide: () => ({ add: { [K.smile]: 0.9, [K.curve]: 0.5, [K.open]: 0.2, [K.tU]: 0.45, [K.tL]: 0.15, [K.cDepth]: 0.4, [K.crease]: 0.35, [K.dimple]: 0.3, [K.shape]: 0.3 } }),
    asymmetric: (s) => ({ add: { [K.smile]: 0.55, [K.curve]: 0.3, [K.open]: 0.06, [K.asym]: 0.75 * s, [K.locAt]: 0.6 * s, [K.locAmt]: 0.5, [K.dimple]: 0.4 } }),
    // Forcé : la bouche tire (grimace) sans que le reste du visage suive — dents serrées, lèvres tendues, commissures étirées.
    forced: () => ({ add: { [K.smile]: 0.5, [K.grimace]: 0.4, [K.curve]: 0.25, [K.open]: 0.14, [K.tU]: 0.5, [K.tL]: 0.4, [K.tension]: 0.45, [K.shape]: 0.5, [K.pinch]: 0.5 } }),
    // Retenu : lèvres closes et pressées, commissures qui creusent une fossette — le sourire qu'on réprime.
    restrained: () => ({ add: { [K.smile]: 0.28, [K.curve]: 0.2, [K.tension]: 0.4, [K.dimple]: 0.55, [K.cDepth]: 0.3, [K.vermH]: -0.15 } }),
  },
};

/** RIRE : ouverture, tension, remontée des joues (axe smile), exposition dentaire. */
export const laugh: FamilyDef = {
  default: 'open',
  variants: {
    chuckle: () => ({ add: { [K.smile]: 0.7, [K.curve]: 0.4, [K.open]: 0.3, [K.tU]: 0.4, [K.gums]: 0.1, [K.tongue]: 0.2, [K.crease]: 0.3 } }),
    open: () => ({ add: { [K.smile]: 0.95, [K.curve]: 0.55, [K.open]: 0.72, [K.tU]: 0.5, [K.tL]: 0.4, [K.gums]: 0.3, [K.tongue]: 0.3, [K.cavity]: 0.1, [K.shape]: 0.35, [K.cDepth]: 0.5, [K.crease]: 0.5, [K.dimple]: 0.3, [K.sulcus]: 0.2 } }),
    roar: () => ({ add: { [K.smile]: 1, [K.curve]: 0.5, [K.open]: 1, [K.tU]: 0.5, [K.tL]: 0.5, [K.gums]: 0.5, [K.tongue]: 0.4, [K.shape]: 0.5, [K.tension]: 0.2, [K.folds]: 0.3, [K.cDepth]: 0.6, [K.crease]: 0.6 } }),
    silent: () => ({ add: { [K.smile]: 0.9, [K.grimace]: 0.3, [K.curve]: 0.5, [K.open]: 0.35, [K.tU]: 0.6, [K.tL]: 0.3, [K.tension]: 0.35, [K.shape]: 0.6, [K.pinch]: 0.4 } }),
  },
};

/** TRISTESSE : commissures descendantes, lèvre inférieure tendue / tremblante, moue, pleurs. */
export const sadness: FamilyDef = {
  default: 'downturned',
  variants: {
    downturned: () => ({ add: { [K.smile]: -0.8, [K.curve]: -0.65, [K.bumpL]: 0.3, [K.bumpR]: 0.3, [K.sulcus]: 0.3, [K.tension]: 0.1, [K.cDepth]: 0.3 } }),
    pout: () => ({ add: { [K.smile]: -0.6, [K.curve]: -0.6, [K.tension]: 0.15, [K.proj]: 0.6, [K.sag]: 0.3, [K.roll]: -0.25, [K.subC]: 0.4, [K.sulcus]: 0.5, [K.lowC]: 0.3 } }),
    quiver: () => ({ shake: 1, add: { [K.smile]: -0.55, [K.curve]: -0.45, [K.open]: 0.04, [K.tension]: 0.35, [K.bumpL]: 0.5, [K.bumpR]: 0.5, [K.furD]: 0.3, [K.irreg]: 0.3, [K.wave]: 0.25 } }),
    crying: () => ({ shake: 0.6, add: { [K.smile]: -0.7, [K.curve]: -0.6, [K.open]: 0.47, [K.tU]: 0.2, [K.tL]: 0.3, [K.tongue]: 0.2, [K.shape]: -0.5, [K.tension]: 0.3, [K.bumpL]: 0.5, [K.bumpR]: 0.5, [K.sulcus]: 0.4, [K.cDepth]: 0.4 } }),
  },
};

/** COLÈRE : compression, tension, dents serrées, grondement, cri. */
export const anger: FamilyDef = {
  default: 'compressed',
  variants: {
    compressed: () => ({ add: { [K.anger]: 0.55, [K.smile]: -0.2, [K.curve]: -0.25, [K.tension]: 0.9, [K.roll]: 0.55, [K.vermH]: -0.3, [K.pinch]: -0.4, [K.bumpL]: 0.5, [K.bumpR]: 0.5, [K.sulcus]: 0.4, [K.line]: 0.2, [K.clench]: 0.5 } }),
    snarl: () => ({ add: { [K.anger]: 1, [K.curve]: -0.3, [K.open]: 0.22, [K.tU]: 0.7, [K.tL]: 0.3, [K.grimace]: 0.25, [K.shape]: 0.45, [K.tension]: 0.4, [K.roll]: -0.2, [K.cDepth]: 0.5 } }),
    clenched: () => ({ add: { [K.anger]: 0.8, [K.grimace]: 0.55, [K.curve]: -0.15, [K.open]: 0.13, [K.tU]: 0.75, [K.tL]: 0.75, [K.gums]: 0.15, [K.shape]: 0.7, [K.tension]: 0.7, [K.clench]: 0.9, [K.pinch]: 0.5 } }),
    shout: () => ({ add: { [K.anger]: 1, [K.curve]: -0.2, [K.open]: 0.9, [K.tU]: 0.5, [K.tL]: 0.5, [K.tongue]: 0.5, [K.cavity]: 0.2, [K.shape]: 0.3, [K.tension]: 0.3, [K.protr]: 0.2 } }),
  },
};

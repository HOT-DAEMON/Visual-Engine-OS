import type { ExpressionLayerInput } from '../../../schema/face-mouth-grammar';
import { applyMouthExpression, mergeDeep } from './compose';
import type { FaceParamsInput } from '../../../schema';

/**
 * Les expressions NOMMÉES de la 3D (`mouth3d/expressions.ts`), jouées en 2D : chacune est écrite comme des couches de la grammaire, plus les
 * champs que la grammaire ne porte pas (élévateurs par côté, gosier, langue). La parité des noms est contrôlée par `tests/mouth-parity.test.ts`.
 */
interface Named2D { readonly layers: readonly [family: string, variant: string, intensity: number][]; readonly mouth?: Record<string, unknown> }
export const NAMED_2D: Readonly<Record<string, Named2D>> = {
  smile: { layers: [['smile', 'slight', 1]] }, broadSmile: { layers: [['smile', 'wide', 1]] }, laugh: { layers: [['laugh', 'open', 1]], mouth: { open: 0.95, curve: 0.6 } },
  sadness: { layers: [['sadness', 'downturned', 1]] }, crying: { layers: [['sadness', 'crying', 1]] }, anger: { layers: [['anger', 'compressed', 1]] },
  snarl: { layers: [['anger', 'snarl', 1]], mouth: { muscles: { raiseL: 0.6, raiseR: 0.6 } } }, shout: { layers: [['anger', 'shout', 1]], mouth: { open: 1, shape: { preset: 'plumpRound', pucker: 0.2 } } },
  contempt: { layers: [['contempt', 'smirk', 1]], mouth: { muscles: { raiseR: 0.35 } } }, surprise: { layers: [['surprise', 'gasp', 1]], mouth: { open: 0.95, shape: { preset: 'plumpRound', pucker: 0.45 } } }, fear: { layers: [['fear', 'stretched', 1]] },
  disgust: { layers: [['disgust', 'sneer', 1]], mouth: { muscles: { raiseL: 0.8, raiseR: 0.4 } } }, yuck: { layers: [['disgust', 'gag', 1]], mouth: { open: 0.62, tongue: 1, oral: { tongue: { out: 0.85 } } } },
  pain: { layers: [['pain', 'wince', 1]] }, pout: { layers: [['sadness', 'pout', 1]] }, kiss: { layers: [['speech', 'OO', 1]], mouth: { open: 0, shape: { pucker: 1 } } },
  pursed: { layers: [['defiance', 'pursed', 1]] }, puffed: { layers: [['defiance', 'tight', 0.7]], mouth: { cheek: { mode: 'on', apple: 1 } } },
  sucked: { layers: [['defiance', 'pursed', 0.5]], mouth: { cheek: { mode: 'on', apple: 0, dimple: 1 } } },
  cheeky: { layers: [['smile', 'asymmetric', 1]], mouth: { open: 0.45, tongue: 1, oral: { tongue: { out: 0.75, twist: 0.6 } } } }, chewing: { layers: [['defiance', 'jawSet', 0.6]], mouth: { muscles: { depressL: 0.35 } } },
};

/** La bouche `base` jouant l'expression nommée `name` à l'intensité `intensity`. */
export function express2D(base: FaceParamsInput, name: string, intensity = 1): FaceParamsInput {
  const N = NAMED_2D[name];
  if (!N) return base;
  // `apply` (et non `compile`, qui ne rend que le correctif) : l'anatomie, les modes et la denture de `base` sont CONSERVÉS.
  const out = applyMouthExpression(base, N.layers.map(([family, variant, k]) => ({ family, variant, intensity: k * intensity }) as ExpressionLayerInput));
  return (N.mouth ? mergeDeep(out, { mouth: N.mouth }) : out) as FaceParamsInput;
}

import type { ExpressionLayerInput } from '../schema/face-mouth-grammar';
import { applyGrammar } from './host/grammar-bridge';
import { clamp } from './math';
import type { Mouth3DInput } from './schema';

/**
 * Expressions = COMBINAISONS D'ACTIONS MUSCULAIRES (repères FACS) et non des bouches dessinées : elles se cumulent (OU probabiliste sur 0–1, somme bornée sur −1…1),
 * suivent une intensité et un côté, et s'appliquent à n'importe quelle anatomie.
 */
type Patch = Partial<Record<'muscles' | 'jaw' | 'cheeks' | 'tongue' | 'lips', Record<string, number>>>;
export const EXPRESSIONS = {
  smile: { muscles: { smile: 0.55 } }, broadSmile: { muscles: { smile: 0.95, part: 0.75 }, jaw: { open: 0.1 } },
  laugh: { muscles: { smile: 1, upperRaise: 0.3, part: 0.5 }, jaw: { open: 0.55 }, cheeks: { dimple: 0.4 }, tongue: { lift: 0.15 } },
  sadness: { muscles: { frown: 0.8, mentalis: 0.55 }, lips: { curve: -0.45 } }, crying: { muscles: { frown: 1, mentalis: 0.8, stretch: 0.6, part: 0.4 }, jaw: { open: 0.3 } },
  anger: { muscles: { press: 0.8, frown: 0.3, mentalis: 0.4 }, jaw: { clench: 1 } }, snarl: { muscles: { sneerL: 0.85, sneerR: 0.85, upperRaise: 0.5, lowerDepress: 0.6, stretch: 0.5, part: 0.5 }, jaw: { open: 0.14 } },
  shout: { muscles: { upperRaise: 0.5, lowerDepress: 0.4, stretch: 0.45, sneerL: 0.3, sneerR: 0.3 }, jaw: { open: 0.85 }, tongue: { lift: 0.1 } },
  contempt: { muscles: { smileR: 0.55, press: 0.25 }, cheeks: { asymmetry: 0.7 } }, surprise: { muscles: { pucker: 0.22 }, jaw: { open: 0.62 }, tongue: { lift: 0 } },
  fear: { muscles: { stretch: 0.95, frown: 0.35, part: 0.45, lowerDepress: 0.3 }, jaw: { open: 0.28 } },
  disgust: { muscles: { sneerL: 0.95, sneerR: 0.55, frown: 0.45, upperRaise: 0.35, mentalis: 0.4 }, cheeks: { nasolabial: 0.8 }, jaw: { open: 0.06 } },
  yuck: { muscles: { sneerL: 0.7, frown: 0.5, part: 0.5 }, jaw: { open: 0.35 }, tongue: { out: 0.75, lift: 0 } },
  pain: { muscles: { stretch: 0.8, upperRaise: 0.55, lowerDepress: 0.5, part: 0.8 }, jaw: { clench: 0.6 } },
  pout: { muscles: { pucker: 0.7, mentalis: 0.5, frown: 0.25 } }, kiss: { muscles: { pucker: 1 } }, pursed: { muscles: { pucker: 0.45, press: 0.75 } },
  puffed: { muscles: { seal: 1, press: 0.3 }, cheeks: { puff: 1 } }, sucked: { muscles: { pucker: 0.4, press: 0.3 }, cheeks: { hollow: 1 } },
  cheeky: { muscles: { smile: 0.7, part: 0.6 }, jaw: { open: 0.3, lateral: 0.4 }, tongue: { out: 0.6, side: 0.6 } },
  chewing: { muscles: { seal: 1 }, jaw: { open: 0.18, lateral: 0.85 }, cheeks: { puff: 0.15 } },
} as const satisfies Record<string, Patch>;
export type ExpressionName = keyof typeof EXPRESSIONS;
export interface ExpressionLayer { name: ExpressionName; intensity?: number; /** −1 = côté gauche de l'image seul, +1 = droit, 0 = les deux. */ side?: number; /** CARICATURE 0–1 : pousse au-delà du naturel (dans les bornes anatomiques du contrat). */ exaggeration?: number }

const SIGNED = new Set(['lateral', 'curve', 'asymmetry', 'side', 'curl', 'protrude']);
/**
 * Compose des couches sur une bouche de base, sans l'écraser. Deux vocabulaires, UNE entrée : `{ name }` (actions musculaires ci-dessus)
 * et `{ family, variant }` (grammaire expressive commune avec le 2D, `host/grammar-bridge.ts`).
 */
export function express(base: Mouth3DInput, layers: readonly (ExpressionLayer | ExpressionLayerInput)[]): Mouth3DInput {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(base)) out[k] = { ...(v as Record<string, unknown>) };
  for (const l of layers.filter((x): x is ExpressionLayer => 'name' in x)) {
    const E = clamp(l.exaggeration ?? 0, 0, 1), I = clamp(l.intensity ?? 1, 0, 1), side = l.side ?? 0;
    for (const [group, fields] of Object.entries(EXPRESSIONS[l.name] as Patch)) {
      const g = (out[group] ??= {});
      for (const [key, value] of Object.entries(fields)) {
        const apply = (k: string, x: number): void => {
          const old = (g[k] as number | undefined) ?? 0, add = clamp(x * I * (1 + 0.9 * E), -1, 1);
          g[k] = SIGNED.has(k) ? clamp(old + add, -1, 1) : clamp(1 - (1 - old) * (1 - add), 0, 1);
        };
        if (group === 'muscles' && side !== 0 && ['smile', 'frown', 'upperRaise', 'lowerDepress'].includes(key)) apply(`${key}${side < 0 ? 'L' : 'R'}`, value);
        else apply(key, value);
      }
    }
  }
  const grammar = layers.filter((x): x is ExpressionLayerInput => 'family' in x);
  return grammar.length ? applyGrammar(out as Mouth3DInput, grammar) : (out as Mouth3DInput);
}

import { mulberry32 } from '../../core/prng';
import { LIP_FINISHES, LIP_REPRESENTATIONS } from '../../schema/face-mouth-ext';
import { express, EXPRESSIONS, type ExpressionName } from '../expressions';
import { SALIVA_STATES, type Mouth3DInput } from '../schema';
import type { ViewOptions } from '../render/image';
import { generateMouth } from '../variety';
import { verifyMouth } from './index';

/**
 * MATRICE CROISÉE complète (morphologie × expression × rotation × dentition × lumière × matière × rendu). Le produit cartésien compte des millions de cas :
 * on couvre TOUTES LES PAIRES de valeurs entre deux facteurs quelconques (plan en tableau couvrant, glouton, déterministe).
 */
export const FACTORS = {
  morphology: [3, 7, 21, 33, 48, 64, 90, 117],
  expression: Object.keys(EXPRESSIONS) as ExpressionName[],
  yaw: [-75, -40, 0, 40, 75], pitch: [-30, 0, 30],
  dentition: ['natural', 'square', 'round', 'triangular', 'shark', 'continuous', 'spaced', 'irregular', 'exaggerated'],
  light: ['custom', 'frontal', 'lateral', 'top', 'under', 'backlit', 'dramatic'],
  finish: [...LIP_FINISHES], representation: [...LIP_REPRESENTATIONS], saliva: [...SALIVA_STATES], style: ['painted', 'cel'],
} as const;
type Name = keyof typeof FACTORS;
export type CrossedCase = { [K in Name]: (typeof FACTORS)[K][number] };

export function crossedCases(seed = 1): CrossedCase[] {
  const names = Object.keys(FACTORS) as Name[], sizes = names.map((n) => FACTORS[n].length), rnd = mulberry32(seed);
  const open = new Set<string>();
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (let i = 0; i < sizes[a]!; i++) for (let j = 0; j < sizes[b]!; j++) open.add(`${a}:${i},${b}:${j}`);
  const out: CrossedCase[] = [];
  while (open.size) {
    let best: number[] = [], bestKeys: string[] = [];
    // La première paire non couverte est imposée (la boucle termine), le reste est choisi parmi des tirages.
    const [first, second] = (open.values().next().value as string).split(',').map((s) => s.split(':').map(Number));
    for (let trial = 0; trial < 40; trial++) {
      const c = sizes.map((s) => Math.floor(rnd() * s));
      c[first![0]!] = first![1]!; c[second![0]!] = second![1]!;
      const keys: string[] = [];
      for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) { const k = `${a}:${c[a]},${b}:${c[b]}`; if (open.has(k)) keys.push(k); }
      if (keys.length > bestKeys.length) { best = c; bestKeys = keys; }
    }
    for (const k of bestKeys) open.delete(k);
    out.push(Object.fromEntries(names.map((n, i) => [n, FACTORS[n][best[i]!]])) as CrossedCase);
  }
  return out;
}

export function crossedInput(c: CrossedCase): { mouth: Mouth3DInput; view: ViewOptions } {
  const base = generateMouth(c.morphology).mouth;
  const mouth = express({ ...base, teeth: { ...base.teeth, family: c.dentition }, saliva: { ...base.saliva, state: c.saliva }, look: { ...base.look, preset: c.light, style: c.style }, finish: { ...base.finish, preset: c.finish }, repr: { mode: c.representation } }, [{ name: c.expression }]);
  return { mouth, view: { yaw: c.yaw, pitch: c.pitch, width: 240, height: 200 } };
}

export interface CrossedReport { readonly cases: number; readonly pairs: number; readonly checks: number; readonly failures: { case: CrossedCase; failed: string[] }[] }
export function crossedCampaign(cases = crossedCases()): CrossedReport {
  const sizes = Object.values(FACTORS).map((f) => f.length);
  const pairs = sizes.reduce((s, a, i) => s + sizes.slice(i + 1).reduce((t, b) => t + a * b, 0), 0);
  let checks = 0;
  const failures: CrossedReport['failures'] = [];
  for (const c of cases) {
    const { mouth, view } = crossedInput(c), v = verifyMouth(mouth, view), failed = v.checks.filter((k) => !k.ok);
    checks += v.checks.length;
    if (failed.length) failures.push({ case: c, failed: failed.map((k) => `${k.id}=${k.value} ${k.expected}`) });
  }
  return { cases: cases.length, pairs, checks, failures };
}

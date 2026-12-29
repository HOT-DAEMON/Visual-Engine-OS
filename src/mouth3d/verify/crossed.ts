import { pairCount, pairwise, type Case } from '../../face/mouth/shared/pairwise';
import { LIP_FINISHES, LIP_REPRESENTATIONS } from '../../schema/face-mouth-ext';
import { express, EXPRESSIONS, type ExpressionName } from '../expressions';
import { SALIVA_STATES, type Mouth3DInput } from '../schema';
import type { ViewOptions } from '../render/image';
import { generateMouth } from '../variety';
import { verifyMouth } from './index';

/** MATRICE CROISÉE volumétrique (morphologie × expression × rotation × dentition × lumière × matière × rendu), par paires (`face/mouth/shared/pairwise.ts`). */
export const FACTORS = {
  morphology: [3, 7, 21, 33, 48, 64, 90, 117],
  expression: Object.keys(EXPRESSIONS) as ExpressionName[],
  yaw: [-75, -40, 0, 40, 75], pitch: [-30, 0, 30],
  dentition: ['natural', 'square', 'round', 'triangular', 'shark', 'continuous', 'spaced', 'irregular', 'exaggerated'],
  light: ['custom', 'frontal', 'lateral', 'top', 'under', 'backlit', 'dramatic'],
  finish: [...LIP_FINISHES], representation: [...LIP_REPRESENTATIONS], saliva: [...SALIVA_STATES], style: ['painted', 'cel'],
} as const;
export type CrossedCase = Case<typeof FACTORS>;
export const crossedCases = (seed = 1): CrossedCase[] => pairwise(FACTORS, seed);

export function crossedInput(c: CrossedCase): { mouth: Mouth3DInput; view: ViewOptions } {
  const base = generateMouth(c.morphology).mouth;
  const mouth = express({ ...base, teeth: { ...base.teeth, family: c.dentition }, saliva: { ...base.saliva, state: c.saliva }, look: { ...base.look, preset: c.light, style: c.style }, finish: { ...base.finish, preset: c.finish }, repr: { mode: c.representation } }, [{ name: c.expression }]);
  return { mouth, view: { yaw: c.yaw, pitch: c.pitch, width: 240, height: 200 } };
}

export interface CrossedReport { readonly cases: number; readonly pairs: number; readonly checks: number; readonly failures: { case: CrossedCase; failed: string[] }[] }
export function crossedCampaign(cases = crossedCases()): CrossedReport {
  const pairs = pairCount(FACTORS);
  let checks = 0;
  const failures: CrossedReport['failures'] = [];
  for (const c of cases) {
    const { mouth, view } = crossedInput(c), v = verifyMouth(mouth, view), failed = v.checks.filter((k) => !k.ok);
    checks += v.checks.length;
    if (failed.length) failures.push({ case: c, failed: failed.map((k) => `${k.id}=${k.value} ${k.expected}`) });
  }
  return { cases: cases.length, pairs, checks, failures };
}

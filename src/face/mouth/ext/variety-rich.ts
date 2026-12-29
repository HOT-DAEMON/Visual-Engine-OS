import { mulberry32 } from '../../../core/prng';
import { oralTraits, type ToothTrait } from '../shared/traits';
import type { VarietyLevel } from './variety';

/**
 * Variété 2D des axes de PARITÉ (gosier, anomalies, arcade, gencive, salive, muscles), dans un flux distinct (`seed ^ 0x72696368`) : les tirages des passes
 * précédentes ne bougent pas. Les traits corrélés sont ceux de la 3D (`shared/traits.ts`). Fusionnée par `mouthExtDraw` ; les listes de dents ne sont
 * posées que s'il y a une anomalie, pour ne pas écraser celles du tirage principal.
 */
export function mouthRichDraw(seed: number, level: VarietyLevel = 'controlled'): Record<string, unknown> {
  const r = mulberry32((seed ^ 0x72696368) >>> 0), wide = level === 'controlled' ? 1 : level === 'combinatorial' ? 1.5 : 2.2;
  const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
  const g = (): number => (r() - 0.5) * wide;
  const L = { breadth: clamp(g() * 2, -1, 1), age: clamp(r() * (level === 'controlled' ? 0.8 : 1), 0, 1), health: clamp(0.65 + g() * 0.7, 0, 1), side: clamp(g(), -1, 1) };
  const chipped = r() < 0.06 * wide ? [r() < 0.5 ? '11' : '21'] : [];
  const X = oralTraits(r, L, clamp(r() * 1.2 - 0.1, 0, 1), chipped);
  const slot = (fdi: string): number => (fdi[0] === '1' ? -1 : 1) * Number(fdi[1]);
  const teeth = Object.entries(X.teeth).map(([fdi, t]: [string, ToothTrait]) => ({ slot: slot(fdi), arch: 'upper', form: t.form ?? 'normal', crack: t.crack ?? 0 }));
  const rare = (p: number): boolean => r() < p * wide;
  const broken = chipped.map((f) => ({ slot: slot(f), amount: 0.6, kind: X.teeth[f]?.chipKind ?? 'corner' }));
  return {
    lips: { mode: 'detailed' },
    dentition: { mode: 'individual', arch: X.arch, stain: X.stain, ...(teeth.length ? { teeth } : {}), ...(broken.length ? { broken } : {}), gumline: { ...X.gums } },
    oral: { mode: 'anatomical', isthmus: { fauces: clamp(0.85 + 0.5 * g(), 0.4, 1), tonsils: X.palate.tonsils, uvula: X.palate.uvula, velum: clamp(0.55 + g() * 0.5, 0, 1) }, tongue: { back: rare(0.1) ? r() : 0 } },
    saliva: { state: (['light', 'light', 'light', 'wet', 'wet', 'strings', 'drops', 'pooling', 'flowing'] as const)[Math.floor(r() * (level === 'controlled' ? 5 : 9))], thickness: X.saliva.thickness, continuity: X.saliva.continuity, seed: (seed % 100000) + 1 },
    // Muscles : rares et d'un seul côté (au niveau contrôlé) ; le masséter suit la largeur du visage.
    muscles: { masseter: rare(0.2) ? clamp(X.masseter, 0, 1) : 0, ...(rare(0.15) ? { [(['raiseL', 'raiseR', 'depressL', 'depressR'] as const)[Math.floor(r() * 4)]!]: 0.25 + 0.5 * r() } : {}) },
  };
}

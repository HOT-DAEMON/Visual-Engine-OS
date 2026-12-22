import { mulberry32 } from '../../../core/prng';
import type { VarietyLevel } from './variety';

/**
 * Axes de la 4e passe (modelé sculpté, surcharges par dent, reflet de langue, translucidité), tirés dans un flux DISTINCT (`seed ^ 0x73636c70`) :
 * les tirages des passes 1 à 3 ne bougent pas d'un bit. `controlled` : sculpté une fois sur deux, plages douces, pas de dent surchargée ;
 * `combinatorial` : tout recombiné ; `experimental` : valeurs poussées vers les bornes, plus de dents surchargées.
 */
export function mouthSculptDraw(seed: number, level: VarietyLevel): Record<string, unknown> {
  const r = mulberry32((seed ^ 0x73636c70) >>> 0), c = level === 'controlled';
  const v = (lo: number, hi: number, narrow = 1): number => {
    let t = r();
    if (level === 'experimental') t = t < 0.5 ? 0.5 * (2 * t) ** 3 : 1 - 0.5 * (2 * (1 - t)) ** 3;
    if (c) t = 0.5 + (t - 0.5) * 0.6 * narrow;
    return Math.round((lo + (hi - lo) * t) * 1000) / 1000;
  };
  const rare = (p: number): boolean => r() < (c ? 0 : level === 'experimental' ? p * 2 : p);
  const kinds = ['soft', 'streak', 'window', 'multi'] as const, slots = [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6];
  const nOv = rare(0.5) ? 1 + Math.floor(r() * 3) : 0;
  const teeth = Array.from({ length: nOv }, () => {
    const slot = slots[Math.floor(r() * slots.length)] as number, k = Math.abs(slot) === 1 ? 0.25 : 1; // une incisive centrale décalée sort de la ligne médiane (contrôle anatomique) : décalage et rotation bornés
    return { slot, arch: (['both', 'upper', 'lower'] as const)[Math.floor(r() * 3)], width: v(-1, 1, 0.5) * k, height: v(-1, 1, 0.5), shift: v(-1, 1, 0.5) * k, tilt: v(-20, 20, 0.5), turn: v(-1, 1, 0.5) * k };
  });
  return {
    finish: { sculpt: { mode: r() < 0.5 ? 'on' : 'off', specular: { kind: kinds[Math.floor(r() * 4)], strength: v(0.4, 1), sharpness: v(0.2, 1), spread: v(0, 1), seed: Math.floor(r() * 1e6) }, zones: { upper: v(0.2, 1), lower: v(0.6, 1), center: v(0.5, 1), edges: v(0.1, 0.9) }, core: v(0, 0.8), rim: v(0, 0.7), planes: v(0, 0.9) } },
    dentition: { teeth, tuck: rare(0.15) ? v(0.3, 1) : 0 },
    cavityLight: { bounce: v(0, 1), enamel: v(0, 1) },
  };
}

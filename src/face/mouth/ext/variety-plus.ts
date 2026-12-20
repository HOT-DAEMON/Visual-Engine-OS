import { mulberry32 } from '../../../core/prng';
import { PALETTE_NAMES } from '../../../schema/face-mouth-ext2';
import type { VarietyLevel } from './variety';

/**
 * Axes de la 2e passe (tension, lèvre inférieure, transition, sillons, fente locale, surface, palette, langue sortie, lumière de la cavité), tirés dans un
 * flux DISTINCT (`seed ^ 0x706c7573`) : les tirages de la 1re passe ne bougent pas d'un bit. Mêmes trois niveaux : `controlled` reste dans des plages
 * crédibles (pas de langue sortie, pas de palette fantaisiste), `combinatorial` recombine tout, `experimental` pousse vers les bornes.
 */
export function mouthPlusDraw(seed: number, level: VarietyLevel): Record<string, unknown> {
  const r = mulberry32((seed ^ 0x706c7573) >>> 0);
  const c = level === 'controlled';
  const v = (lo: number, hi: number, narrow = 1): number => {
    let t = r();
    if (level === 'experimental') t = t < 0.5 ? 0.5 * (2 * t) ** 3 : 1 - 0.5 * (2 * (1 - t)) ** 3;
    if (c) t = 0.5 + (t - 0.5) * 0.6 * narrow;
    return Math.round((lo + (hi - lo) * t) * 1000) / 1000;
  };
  const rare = (p: number): boolean => r() < (c ? 0 : level === 'experimental' ? p * 2 : p);
  const vis = (): { geo: number; ink: number; light: number; intensity: number } => ({ geo: c || r() > 0.17 ? (c ? 1 : v(0.5, 1)) : v(0.02, 0.25), ink: c ? v(0.3, 0.9) : v(0, 1), light: c ? v(0.5, 1) : v(0.05, 1), intensity: c ? v(0.3, 0.8) : v(0, 1) });
  const natural = PALETTE_NAMES.slice(0, 13), all = PALETTE_NAMES;
  const palette = r() < 0.4 ? (c ? natural : all)[Math.floor(r() * (c ? natural : all).length)] ?? null : null;
  return {
    lips: {
      tension: v(-1, 1, 0.6), lower: { center: v(0, 1), lateralLeft: v(0, 1), lateralRight: v(0, 1), asym: v(-1, 1, 0.5) }, transition: v(0, 1),
      furrows: { width: v(0, 1), orientation: v(-1, 1, 0.6) },
      vis: { transition: vis() },
    },
    aperture: { local: { at: v(-1, 1), amount: rare(0.35) ? v(-1, 1) : 0, width: v(0, 1) }, lineWeight: v(0, 1), vis: vis() },
    oral: { tongue: { out: rare(0.12) ? v(0.2, 1) : 0, position: ['floor', 'floor', 'teeth', 'palate'][Math.floor(r() * 4)] } },
    finish: { palette, surface: { grain: v(0, 1), dryness: v(0, 1), micro: v(0, 1), dryZone: v(-1, 1), seed: Math.floor(r() * 1e6) }, vis: { upperContour: vis(), lowerContour: vis(), gloss: vis(), pigment: vis() } },
    cavityLight: { mode: 'on', depth: v(0, 1), occlusion: v(0, 1), response: v(0, 1), translucency: v(0, 1), ambient: v(0, 1), backlit: rare(0.25) ? v(0.3, 1) : 0, chinShadow: v(0, 1), vis: { depth: vis(), occlusion: vis(), rim: vis(), chin: vis() } },
  };
}

/** Fusion profonde (les objets du second remplacent les feuilles du premier ; les tableaux et scalaires sont remplacés). */
export function deepMergeMouth(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const x = out[k];
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && x && typeof x === 'object' && !Array.isArray(x) ? deepMergeMouth(x as Record<string, unknown>, v as Record<string, unknown>) : v;
  }
  return out;
}

import { mulberry32 } from '../../../core/prng';
import { LIP_FINISHES, LIP_REPRESENTATIONS, TOOTH_FAMILIES } from '../../../schema/face-mouth-ext';
import { deepMergeMouth, mouthPlusDraw } from './variety-plus';
import { mouthRichDraw } from './variety-rich';
import { mouthSculptDraw } from './variety-sculpt';

/**
 * Trois niveaux de génération (docs/MOUTH-ENGINE-VARIETY.md), tirés dans un FLUX DÉRIVÉ (`seed ^ 0x6d6f7574`) : aucun visage existant ne bouge.
 *   `controlled`    : chaque paramètre reste dans une plage cohérente (identités crédibles, réalistes) ;
 *   `combinatorial` : tous les axes indépendants sont recombinés sur toute leur plage (nouvelles identités) ;
 *   `experimental`  : valeurs poussées vers les bornes et combinaisons contradictoires (le moteur explore ses limites ; la couche de vérification juge).
 * La variété est MESURÉE sur les images (scripts/lib/diversity.ts), jamais sur le nombre de valeurs distinctes de la configuration.
 */
export type VarietyLevel = 'controlled' | 'combinatorial' | 'experimental';
export interface MouthDraw { readonly mouth: Record<string, unknown>; readonly deform: { readonly expression: Record<string, number> } }

export function mouthExtDraw(seed: number, level: VarietyLevel): MouthDraw {
  const r = mulberry32((seed ^ 0x6d6f7574) >>> 0);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)] as T;
  // Valeur dans [lo, hi] ; au niveau expérimental, poussée vers les bornes (loi en U).
  const v = (lo: number, hi: number, narrow = 1): number => {
    let t = r();
    if (level === 'experimental') t = t < 0.5 ? 0.5 * (2 * t) ** 3 : 1 - 0.5 * (2 * (1 - t)) ** 3;
    if (level === 'controlled') t = 0.5 + (t - 0.5) * 0.6 * narrow;
    return Math.round((lo + (hi - lo) * t) * 1000) / 1000;
  };
  const c = level === 'controlled';
  const families = c ? (['natural', 'square', 'round', 'continuous', 'spaced'] as const) : TOOTH_FAMILIES;
  const finishes = c ? (['natural', 'satin', 'matte', 'gloss'] as const) : LIP_FINISHES;
  const reprs = c ? (['volumetric', 'hybrid'] as const) : LIP_REPRESENTATIONS;
  const rare = (p: number): boolean => r() < (c ? 0 : level === 'experimental' ? p * 2 : p);
  const slots = (): number[] => (rare(0.25) ? [pick([-6, -4, -3, -2, 2, 3, 4, 6])] : []);
  // Visibilité à quatre canaux : en contrôlé, plage douce ; sinon tout l'intervalle, avec des éléments parfois quasi absents (geo < 0,25 une fois sur six).
  const vis = (): { geo: number; ink: number; light: number; intensity: number } => ({ geo: c || r() > 0.17 ? (c ? 1 : v(0.5, 1)) : v(0.02, 0.25), ink: c ? v(0.3, 0.8) : v(0, 1), light: c ? v(0.5, 1) : v(0.05, 1), intensity: c ? v(0.3, 0.8) : v(0, 1) });
  const open = v(0.45, 1, 1.4);
  const mouth = {
    upperLip: v(0, 1), lowerLip: v(0, 1), width: v(0.2, 0.42), curve: v(-0.6, 0.8), open, cornerAsym: v(-1, 1, 0.5), lineWave: v(0, 1, 0.5), gums: v(0.2, 1), tongue: v(0.3, 1), cavity: v(0.3, 1),
    cupid: { depth: v(0, 1), width: v(0, 1), tubercle: v(0, 1) },
    lips: { mode: 'detailed', regions: { center: v(0, 1), lateralLeft: v(0, 1), lateralRight: v(0, 1), tubercleVolume: v(0, 1) }, vermilion: { height: v(0.1, 0.95), border: v(0, 1), wet: v(0, 1) }, projection: v(-1, 1), sag: v(0, 1, 0.5), roll: v(-1, 1, 0.5), cleft: { amount: rare(0.07) ? v(0.3, 1) : 0, offset: v(-1, 1), scar: v(0, 1) }, sublabial: { sulcus: v(0, 1), center: v(0, 1), bumpLeft: v(0, 1), bumpRight: v(0, 1), roundness: v(0, 1) }, furrows: { density: v(0, 1), depth: v(0, 1), length: v(0.1, 1), irregularity: v(0, 1), seed: Math.floor(r() * 1e6) }, vis: { regions: vis(), vermilionBorder: vis(), furrows: vis(), sublabial: vis(), philtral: vis(), commissure: vis(), cleft: vis() } },
    aperture: { span: v(0.72, 1), shape: v(-1, 1), centerBias: v(0.2, 0.8), edge: v(0.2, 0.8), irregularity: v(0, 0.8, 0.5), seed: Math.floor(r() * 1e6) },
    commissure: { depth: v(0, 1), pinch: v(-1, 1), dimple: v(0, 1), crease: v(0, 1) },
    dentition: { mode: 'individual', family: pick(families), count: 2 * Math.round(v(3, 8)), sizes: { central: v(0.1, 0.9), lateral: v(0.1, 0.9), canine: v(0.1, 0.9), premolar: v(0.2, 0.8), molar: v(0.2, 0.8) }, width: v(0.1, 0.9), crownHeight: v(0.1, 0.9), taper: rare(0.5) ? v(0, 1) : null, corner: rare(0.5) ? v(0, 1) : null, spacing: rare(0.5) ? v(-1, 1) : null, medianGap: rare(0.3) ? v(0, 1) : 0, irregularity: rare(0.4) ? v(0, 1) : null, tilt: v(-1, 1, 0.5), lowerIrregularity: v(0, 1, 0.5), overbite: v(0, 1), seed: Math.floor(r() * 1e6), missing: slots(), broken: rare(0.2) ? [{ slot: pick([-2, -1, 1, 2]), amount: v(0.3, 1) }] : [], tint: { yellowing: v(0, 1, 0.5), translucency: v(0, 1) }, gumline: { scallop: v(0, 1), papilla: v(0, 1), height: v(0, 1) }, separation: rare(0.5) ? v(0, 1) : null, outline: v(0, 1), vis: vis() },
    oral: { mode: 'anatomical', tongue: { tip: v(-1, 1), bodyWidth: v(0, 1), thickness: v(0, 1), lift: v(0, 1), curl: v(-1, 1, 0.5), twist: v(-1, 1, 0.5), groove: v(0, 1), borders: v(0, 1), papillae: v(0, 1), wet: v(0, 1) }, palate: { depth: v(0, 1), rugae: v(0, 1), softPalate: v(0, 1) }, floor: v(0, 1), vis: { tongue: vis(), palate: vis(), gums: vis() } },
    finish: { preset: pick(finishes), upperColor: rare(0.5) ? hue(r) : null, lowerColor: rare(0.5) ? hue(r) : null, gradient: { to: rare(0.5) ? hue(r) : null, amount: v(0.2, 1), center: v(-1, 1) }, liner: { color: rare(0.4) ? hue(r) : null, width: v(0, 1), opacity: v(0.2, 1) }, luminosity: v(-0.5, 0.5, 0.6), saturation: v(-0.5, 0.7, 0.6) },
    repr: { mode: pick(reprs), lineWeight: v(0, 1), coverage: v(0.2, 1), accent: v(0, 1), seed: Math.floor(r() * 1e6) },
  };
  const expression = { smile: v(-0.3, 1, 1.2), grimace: v(0, c ? 0.5 : 1, 0.6), anger: v(0, c ? 0.3 : 1, 0.4), surprise: v(0, c ? 0.3 : 1, 0.4), disgust: v(0, c ? 0.2 : 0.8, 0.4), caricature: v(0, c ? 0.2 : 1, 0.4) };
  // Passes suivantes et axes de parité 3D : flux distincts (les tirages ci-dessus ne bougent pas).
  return { mouth: deepMergeMouth(deepMergeMouth(deepMergeMouth(mouth, mouthPlusDraw(seed, level)), mouthSculptDraw(seed, level)), mouthRichDraw(seed, level)), deform: { expression } };
}

/** Couleur de lèvre fantaisiste ou naturelle (teinte, saturation, clarté tirées dans le flux). */
function hue(r: () => number): string {
  const h = r() * 360, s = 0.35 + 0.6 * r(), l = 0.25 + 0.4 * r();
  const f = (n: number): number => { const k = (n + h / 30) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return `#${[f(0), f(8), f(4)].map((x) => Math.round(255 * x).toString(16).padStart(2, '0')).join('')}`;
}

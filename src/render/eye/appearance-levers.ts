import type { EyeSpec } from '../../schema';

/**
 * LEVIERS D'APPARENCE DE L'ŒIL (passe 20). Le contrat d'apparence partagé (`schema/appearance.ts`, même contrat que la peau et les cheveux) exposait sur l'œil six réglages
 * qu'AUCUN code de l'œil ne lisait (audit : `scripts/lib/eye-param-audit.ts`, 6 orphelins sur 268 paramètres) : `opacity`, `reflection.intensity`, `reflection.size`,
 * `shading.mode`, `shading.castShadow`, `shading.highlightBand`. Ils sont lus ICI, une seule fois, avec les MÊMES conventions que `skin/shading.ts` (0,5 = neutre pour
 * `reflection.*`, mode `cel` = bords durs) ; l'œil dont l'apparence est `null` ou laissée aux valeurs par défaut a des leviers NEUTRES : rendu identique à l'octet.
 *
 * Lus sur l'œil BRUT (avant `flattenEye`, qui met `appearance` à null pour les finis `flat` / `cel` : ces finis retirent les effets du moteur d'apparence, pas ces leviers).
 */
export interface EyeLevers {
  /** Opacité globale de l'œil (1 = opaque). */
  readonly opacity: number;
  /** Facteur sur l'opacité des reflets : 2 × `reflection.intensity` (0,5 = neutre), comme la peau. */
  readonly reflectionGain: number;
  /** Facteur sur la taille des reflets : 0,6 + 0,8 × `reflection.size` (0,5 = neutre), comme la peau. */
  readonly reflectionScale: number;
  /** `shading.mode === 'cel'` : le fini `shaded` devient `cel` (voir `resolveEye`). */
  readonly cel: boolean;
  /** 0 = ombre des paupières inchangée ; 1 = profondeur et opacité × 1,5. */
  readonly castShadow: number;
  /** 0 = aucune bande ; largeur du croissant de lumière sur l'iris, en part du rayon : 0,32 × valeur. */
  readonly highlightBand: number;
}

export const NEUTRAL_LEVERS: EyeLevers = { opacity: 1, reflectionGain: 1, reflectionScale: 1, cel: false, castShadow: 0, highlightBand: 0 };

export function eyeLevers(eye: Pick<EyeSpec, 'appearance'>): EyeLevers {
  const a = eye.appearance;
  if (!a) return NEUTRAL_LEVERS;
  return {
    opacity: a.opacity,
    reflectionGain: 2 * a.reflection.intensity,
    reflectionScale: 0.6 + 0.8 * a.reflection.size,
    cel: a.shading.mode === 'cel',
    castShadow: a.shading.castShadow,
    highlightBand: a.shading.highlightBand,
  };
}

/** Épaisseur minimale LISIBLE du croissant de lumière (pixels finaux) : sur une tête entière l'iris ne fait que ≈ 20 px et 0,32 × valeur × rayon tombait sous 2 px (passe 24). */
export const BAND_READABLE_PX = 1.6;
/** Part du rayon de l'iris que la bande ne franchit jamais vers l'intérieur (0,93 : clip du croissant ; + 0,05 : elle ne touche pas la pupille). */
export const BAND_PUPIL_GAP = 0.98;
/** Largeur maximale du croissant (part du rayon) : celle de la valeur 1 du levier. Le plancher de lisibilité ne la dépasse jamais : sur un iris minuscule la bande reste invisible (paramètre orphelin signalé), au lieu de couvrir l'iris. */
export const BAND_MAX_FRACTION = 0.32;
/** Rayon d'iris (pixels) sous lequel il n'y a plus de place pour un croissant lisible : le levier garde sa largeur nominale (et `band-visible` signale le paramètre orphelin à cette taille). */
export const BAND_MIN_IRIS_PX = 6;

/**
 * Largeur EFFECTIVE du croissant (part du rayon de l'iris) : 0,32 × valeur, relevée à `BAND_READABLE_PX` pixels quand l'iris est petit à l'écran, mais jamais au-delà de la place
 * qui reste entre le bord de l'iris et la pupille (`BAND_PUPIL_GAP − pupille / iris`). Source UNIQUE du rendu (`globe-inner.ts`) et de la vérification (`verify/eye-appearance.ts`).
 * `pxPerUnit = null` (pleine précision) ou valeur 0 : largeur nominale, comme avant (identique à l'octet hors tête réduite).
 */
export function bandWidth(value: number, irisRx: number, pxPerUnit: number | null, pupilToIris: number): number {
  const nominal = 0.32 * value;
  if (value <= 0 || pxPerUnit === null || irisRx * pxPerUnit < BAND_MIN_IRIS_PX) return nominal;
  const floor = BAND_READABLE_PX / Math.max(irisRx * pxPerUnit, 1e-6);
  return Math.max(nominal, Math.min(floor, BAND_MAX_FRACTION, Math.max(0, BAND_PUPIL_GAP - pupilToIris)));
}

/** Fini EFFECTIF : `shaded` + `shading.mode: 'cel'` = fini `cel` (aplats, ombre portée dure) ; un fini explicite (`flat`, `cel`) n'est jamais écrasé. */
export const effectiveFinish = (eye: Pick<EyeSpec, 'finish' | 'appearance'>): EyeSpec['finish'] => (eye.finish === 'shaded' && eyeLevers(eye).cel ? 'cel' : eye.finish);

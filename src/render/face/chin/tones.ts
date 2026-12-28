import { mix } from '../../../core/color';
import type { ResolvedAppearance } from '../../../appearance';
import { lch, toLab } from '../../../relief/oklab';

/**
 * TONS DU MENTON SCULPTÉ. Principe d'atelier : une forme se lit par l'écart de VALEUR, pas par la teinte. Les teintes d'ombre tirées pour un visage
 * peuvent avoir la même valeur que la peau (mesuré : `#836049` sur `#876a3e`, sillon mentolabial invisible au pixel). Chaque ton est donc dérivé
 * de la teinte d'ombre / de lumière du visage PUIS poussé jusqu'à un écart minimal de clarté OKLab avec la peau.
 */
export interface ChinTones {
  readonly skin: string;
  /** Plan qui tourne hors de la lumière. */
  readonly shade: string;
  /** Ombre propre, plis. */
  readonly deep: string;
  /** Trait le plus dense (pli net). */
  readonly ink: string;
  /** Plan face à la lumière. */
  readonly light: string;
}

/** Écarts de clarté OKLab exigés par rapport à la peau (lus aussi par la vérification de style). */
export const CHIN_VALUE = { shade: 0.09, deep: 0.17, ink: 0.26, light: 0.07 } as const;

const push = (hex: string, skinL: number, dL: number): string => {
  const L = toLab(hex).L;
  const want = Math.min(0.97, Math.max(0.04, skinL + dL));
  const short = dL < 0 ? L > want : L < want;
  return short ? lch(hex, want - L, 1, 0) : hex;
};

/** Part du reflet qu'une peau peut porter : une peau claire éclaircie encore devient une tache blanche, une peau foncée a besoin du reflet entier. */
export const chinShine = (skin: string): number => Math.min(1, Math.max(0.35, 1.7 - 1.35 * toLab(skin).L));

export function chinTones(skin: string, ra: ResolvedAppearance): ChinTones {
  const L = toLab(skin).L;
  return {
    skin,
    shade: push(mix(skin, ra.shadow, 0.6), L, -CHIN_VALUE.shade),
    deep: push(mix(skin, ra.shadow, 0.9), L, -CHIN_VALUE.deep),
    ink: push(mix(ra.shadow, '#000000', 0.3), L, -CHIN_VALUE.ink),
    light: push(mix(skin, ra.light, 0.38), L, CHIN_VALUE.light),
  };
}

/** Quelques niveaux de flou seulement : des formes consécutives de même flou se regroupent sous UN filtre (`sculpt.ts`). */
const SIGMAS = [0.5, 1.1, 2.2, 4] as const;
export const chinSigma = (sigma: number, u: number): number => u * SIGMAS.reduce((best, s) => (Math.abs(Math.log((s * u) / sigma)) < Math.abs(Math.log((best * u) / sigma)) ? s : best), SIGMAS[0] as number);

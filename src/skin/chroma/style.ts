import type { SkinComplexion } from '../../schema';

/**
 * TRADUCTION ARTISTIQUE : la même identité, des grammaires différentes. La traduction est SÉLECTIVE et hiérarchisée :
 * une marque d'identité (salience 1 : grain de beauté, tache de vin, vitiligo, cicatrice…) n'est jamais supprimée ; le microdétail l'est en premier.
 */
export type StyleId = 'realistic' | 'semi' | 'anime' | 'manga' | 'painterly';
export interface StyleProfile {
  readonly id: StyleId;
  /** Part des marques SECONDAIRES (salience < 0,7) conservées, et leur grossissement. */
  readonly keepMinor: number; readonly markScale: number; readonly markContrast: number;
  /** Bords nets et champs en paliers (aplats). */
  readonly hard: boolean;
  readonly pores: number; readonly micro: number; readonly wrinkleMin: number; readonly relief: number;
  /** Valeurs seules (pas de chroma), trames. */
  readonly mono: boolean; readonly screentone: boolean;
  /** Hachures graphiques sur les rougeurs, touches de pinceau. */
  readonly hatch: boolean; readonly brush: number;
}
const P: Readonly<Record<StyleId, StyleProfile>> = {
  realistic: { id: 'realistic', keepMinor: 1, markScale: 1, markContrast: 1, hard: false, pores: 1, micro: 1, wrinkleMin: 0, relief: 1, mono: false, screentone: false, hatch: false, brush: 0 },
  semi: { id: 'semi', keepMinor: 0.65, markScale: 1.15, markContrast: 1.1, hard: false, pores: 0.45, micro: 0.4, wrinkleMin: 0.08, relief: 0.8, mono: false, screentone: false, hatch: false, brush: 0 },
  anime: { id: 'anime', keepMinor: 0.14, markScale: 1.7, markContrast: 1.15, hard: true, pores: 0, micro: 0, wrinkleMin: 0.3, relief: 0.55, mono: false, screentone: false, hatch: true, brush: 0 },
  manga: { id: 'manga', keepMinor: 0.18, markScale: 1.5, markContrast: 1.5, hard: true, pores: 0, micro: 0, wrinkleMin: 0.25, relief: 0.75, mono: true, screentone: true, hatch: true, brush: 0 },
  painterly: { id: 'painterly', keepMinor: 0.55, markScale: 1.3, markContrast: 1.15, hard: false, pores: 0, micro: 0.25, wrinkleMin: 0.1, relief: 0.9, mono: false, screentone: false, hatch: false, brush: 1 },
};
export function styleProfile(t: SkinComplexion['translation'], renderMode: string): StyleProfile {
  const id: StyleId = t.style !== 'auto' ? t.style : renderMode === 'anime' ? 'anime' : renderMode === 'ink' ? 'manga' : 'realistic';
  const p = P[id];
  if (t.detail === undefined) return p;
  // Hybride : `detail` remplace la part de microdétail et de marques secondaires du style choisi.
  return { ...p, keepMinor: t.detail, pores: t.detail, micro: t.detail };
}

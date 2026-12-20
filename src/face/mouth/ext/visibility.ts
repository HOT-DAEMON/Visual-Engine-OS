import type { MouthVis } from '../../../schema/face-mouth-ext';
import type { Vis } from './types';

/** Seuil sous lequel un canal est considéré absent (0–5 % : « invisible » dans l'échelle du cahier des charges). */
export const VIS_FLOOR = 0.05;

/**
 * Résout une visibilité : un canal sous le seuil vaut 0 ; l'élément est `present` si au moins un canal le porte (le relief absent n'est jamais construit).
 * L'amplitude est indépendante des canaux : 0 → 0,35 · 0,5 → 1 · 1 → 1,9 (un relief faible reste présent, un relief fort peut ne pas avoir de trait).
 */
export function resolveVis(v: MouthVis): Vis {
  const f = (x: number): number => (x < VIS_FLOOR ? 0 : x);
  const geo = f(v.geo), ink = f(v.ink), light = f(v.light);
  const amp = v.intensity < 0.5 ? 0.35 + 1.3 * v.intensity : 1 + 1.8 * (v.intensity - 0.5);
  return { present: geo > 0 && (ink > 0 || light > 0), geo, ink, light, amp };
}

/** Échelle verbale du cahier des charges (0 % … 100 %), pour les légendes d'artefacts. */
export function visWord(x: number): string {
  if (x < 0.05) return 'invisible';
  if (x < 0.25) return 'à peine perceptible';
  if (x < 0.45) return 'très discret';
  if (x < 0.65) return 'modérément visible';
  if (x < 0.85) return 'clairement visible';
  return 'très marqué';
}

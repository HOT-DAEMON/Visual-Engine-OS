import type { NoseMorph } from '../../schema/face-nose-morph';

/**
 * LOIS PARTAGÉES des axes de forme (`nose.morph`). La vue de face (`face/nose/`), le profil (`skull/face-profile.ts`, donc la tête 3D)
 * et la vérification lisent les MÊMES fonctions : une bosse placée de face est au même endroit de profil.
 */

/** Facteur multiplicatif d'un axe signé : −1 → `lo`, 0 → exactement 1, +1 → `hi`. */
export const bipolar = (v: number, lo: number, hi: number): number => (v < 0 ? 1 + v * (1 - lo) : 1 + v * (hi - 1));

/** Position du relief dorsal le long de l'arête (0 = racine, 1 = supra-pointe). */
export const humpCentre = (humpAt: number): number => 0.525 + 0.225 * humpAt;

/**
 * Poids du relief dorsal à la position `t` : cloche étroite autour de son centre, nulle aux deux extrémités (raccords garantis), et FERMÉE avant
 * t = 0,48 : le repère osseux `rhinion` du crâne est ancré sur la peau à t = 0,22 ; une bosse qui commence là le fait sortir de la peau
 * (`verifyProfile`, règle `bone-inside-skin`, constaté sur la famille busquée avant cette fermeture).
 */
export const humpWeight = (t: number, humpAt: number): number => {
  const open = Math.min(1, Math.max(0, (t - 0.3) / 0.18));
  return Math.exp(-(((t - humpCentre(humpAt)) / 0.17) ** 2)) * Math.min(1, 6 * t * (1 - t)) * open * open * (3 - 2 * open);
};

/** Ondulation d'une arête irrégulière (−1…1), déterministe, nulle aux deux extrémités. */
export const irregularWave = (t: number): number => Math.sin(5.5 * Math.PI * t) * Math.sin(Math.PI * t);

/** `true` si un axe rompt la symétrie gauche / droite : la silhouette doit alors construire ses deux côtés séparément. */
export const isLopsided = (m: NoseMorph): boolean => m.bridge.deviation !== 0 || m.bridge.irregular !== 0 || m.tip.deviation !== 0 || m.alae.asymmetry !== 0;

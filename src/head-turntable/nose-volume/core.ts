/**
 * CŒUR D'OMBRE du nez volumétrique (`docs/NOSE-VOLUME-SHADOW.md`) : sans lui l'ombre du nez et son ombre portée sur la joue n'avaient qu'UN ton (le style `cel2` n'a pas de ton de cœur) ;
 * la forme du nez se perdait dans l'ombre. Le ton de cœur est celui du modèle de lumière partagé (`Tones.core`, déjà employé par le style `cel3`) : aucun ton nouveau.
 * Deux causes, toutes deux LIÉES À LA FORME (indépendantes de la vue, donc cohérentes d'une vue à l'autre) :
 *  · le CONTACT de l'ombre portée : le point de la peau est ombré par une partie du nez proche de lui (`CONTACT_NEAR` … `CONTACT_FAR`, `light.ts`) ;
 *  · les PLIS : occlusion ambiante du champ du nez (sillons alaire et columellaire, raccord à la joue, dessous de la pointe).
 */
const smooth = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Occlusion du champ (0 = dégagé) à partir de laquelle un pli prend le ton de cœur (bord net en `cel`, progressif en `soft`). */
export const CREASE_LO = 0.18, CREASE_HI = 0.24;

/** En style `soft` le cœur se fond en dégradé : à pleine force il faisait une tache lourde sous l'aile (vue de face, `docs/NOSE-VOLUME-SHADOW.md` §4). */
const SOFT_GAIN = 0.7;

/**
 * Part du ton de cœur d'un pixel, 0 … 1. `k` = `volume.material.core` ; `contact` = proximité du contact de l'ombre portée ; `occ` = occlusion du champ (nez seulement, 0 ailleurs) ;
 * `lit` = part éclairée du pixel : le cœur n'existe que dans l'ombre. `soft` : bords progressifs ; sinon bord net (dessin à aplats).
 */
export function noseCore(k: number, contact: number, occ: number, lit: number, soft: boolean): number {
  if (k <= 0 || lit >= 1 || (contact <= 0 && occ <= 0)) return 0;
  const edge = (v: number, a: number, b: number): number => (soft ? smooth(a - 0.06, b + 0.2, v) : smooth(a, b, v));
  const near = soft ? contact : smooth(0.45, 0.55, contact), crease = edge(occ, CREASE_LO, CREASE_HI);
  return k * (soft ? SOFT_GAIN : 1) * Math.max(near, crease) * (1 - lit);
}

/**
 * PLI LU SOUS TOUTE LUMIÈRE : un pli (sillon alaire, raccord de la columelle, dessous de la pointe) est de l'ANATOMIE, il ne doit pas disparaître parce que la lumière le touche.
 * Le cœur ci-dessus n'existe que dans l'ombre (il est LUMIÈRE) ; ce complément retire à un pixel de pli la part de lumière `k × (force du pli)` : le pli prend le ton d'ombre du modèle, pas le ton de cœur.
 * `k` = `volume.material.crease` ; `occ` = occlusion du champ (nez seulement) ; mêmes seuils et même bord net / progressif que le cœur : un pixel est un pli pour les deux ou pour aucun.
 * Les zones de pli trop courtes ou trop peu profondes sont retirées du maillage (`creases.ts`) : ici, tout pli lu en est un.
 */
export function noseCreaseShade(k: number, occ: number, soft: boolean): number {
  if (k <= 0 || occ <= 0) return 0;
  return k * (soft ? SOFT_GAIN : 1) * (soft ? smooth(CREASE_LO - 0.06, CREASE_HI + 0.2, occ) : smooth(CREASE_LO, CREASE_HI, occ));
}

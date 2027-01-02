import type { NoseMorph } from '../../schema/face-nose-morph';

/**
 * LOIS PARTAGÉES des axes de forme (`nose.morph`). La vue de face (`face/nose/`), le profil (`skull/face-profile.ts`, donc la tête 3D)
 * et la vérification lisent les MÊMES fonctions : une bosse placée de face est au même endroit de profil.
 */

/** Facteur multiplicatif d'un axe signé : −1 → `lo`, 0 → exactement 1, +1 → `hi`. */
export const bipolar = (v: number, lo: number, hi: number): number => (v < 0 ? 1 + v * (1 - lo) : 1 + v * (hi - 1));

/** Position du relief dorsal le long de l'arête (0 = racine, 1 = supra-pointe). */
export const humpCentre = (humpAt: number): number => 0.525 + 0.225 * humpAt;

/** Demi-longueur (en part de l'arête) du relief osseux : `humpSpan` −1 = bosse courte et anguleuse, 0 = 0,17, +1 = longue convexité (dos « romain »). */
export const humpWidth = (span: number): number => 0.17 * bipolar(span, 0.72, 1.75);

/**
 * Poids du relief dorsal à la position `t` : cloche autour de son centre, nulle aux deux extrémités (raccords garantis), et FERMÉE au
 * repère osseux, puis ouverte progressivement jusqu'à t = 0,72 : le repère osseux `rhinion` du crâne est ancré sur la peau à t = 0,22 ; une bosse qui commence là le fait sortir de la peau
 * (`verifyProfile`, règle `bone-inside-skin`, constaté sur la famille busquée avant cette fermeture).
 * `rounded` (nez VOLUMÉTRIQUE seul, sa force de bosse) : ouverture longue et cloche DISSYMÉTRIQUE, dont le versant bas suit le cartilage (`HUMP_DISTAL`).
 * Sans elle, la descente annulait la pente de la corde : le profil du busqué dessinait un plateau vertical (une MARCHE). Absent : dessin historique, inchangé.
 */
export const humpWeight = (t: number, humpAt: number, span = 0, rounded?: number): number => {
  const open = Math.min(1, Math.max(0, (t - 0.22) / (rounded === undefined ? 0.36 : HUMP_OPEN)));   // ouverte sur 0,18, la montée dessinait une marche de profil
  const d = t - humpCentre(humpAt), tail = d > 0 ? 1 + (HUMP_DISTAL - 1) * Math.min(1, Math.max(0, rounded ?? 0)) : 1;
  return Math.exp(-((d / (humpWidth(span) * tail)) ** 2)) * Math.min(1, 6 * t * (1 - t)) * open * open * (3 - 2 * open);
};
/** Nez volumétrique : longueur de l'ouverture du relief sous le repère osseux, et étalement du versant BAS d'une bosse pleine. Choix de dessin. */
export const HUMP_OPEN = 0.5, HUMP_DISTAL = 2.2;
/** Nez volumétrique : part de la convexité générale du dos (`dorsum.curvature`) qu'une bosse pleine REMPLACE ; empilées, elles faisaient une boîte. */
export const HUMP_CONVEX_SHARE = 0.5;

/** Centre du tiers CARTILAGINEUX de l'arête (cartilages latéraux supérieurs et septum dorsal), sous la bosse osseuse. */
export const CARTILAGE_AT = 0.78;
/** Poids du relief cartilagineux : indépendant de la bosse, fermé avant t = 0,5 et nul à la supra-pointe. Ensemble ils donnent les profils en S, en « bec » ou en tremplin. */
export const cartilageWeight = (t: number): number => {
  const open = Math.min(1, Math.max(0, (t - 0.5) / 0.14));
  return Math.exp(-(((t - CARTILAGE_AT) / 0.13) ** 2)) * Math.min(1, 6 * t * (1 - t)) * open * open * (3 - 2 * open);
};

/** Relief commandé de l'arête à la position `t`, en unités de bosse : os (`hump`, à `humpAt`, long de `humpSpan`) + cartilage (`cartilage`). Loi UNIQUE de la face, du profil et de la 3D. */
export const dorsumRelief = (t: number, b: Pick<NoseMorph['bridge'], 'hump' | 'humpAt' | 'humpSpan' | 'cartilage'>, rounded = false): number =>
  b.hump * humpWeight(t, b.humpAt, b.humpSpan, rounded ? b.hump : undefined) + CARTILAGE_GAIN * b.cartilage * cartilageWeight(t);
/** Amplitude du relief cartilagineux rapportée à la bosse osseuse (le cartilage se creuse ou se bombe moins que l'os). */
export const CARTILAGE_GAIN = 0.45;

/** Ondulation d'une arête irrégulière (−1…1), déterministe, nulle aux deux extrémités. */
export const irregularWave = (t: number): number => Math.sin(5.5 * Math.PI * t) * Math.sin(Math.PI * t);

/** `true` si un axe rompt la symétrie gauche / droite : la silhouette doit alors construire ses deux côtés séparément. */
export const isLopsided = (m: NoseMorph): boolean => m.bridge.deviation !== 0 || m.bridge.irregular !== 0 || m.tip.deviation !== 0 || m.alae.asymmetry !== 0;

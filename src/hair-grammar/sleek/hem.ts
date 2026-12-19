import { prng } from '../vec';

/**
 * OURLET DES RIDEAUX DU CARRÉ ET DES ONDULÉS (passe 41). Constat MESURÉ (`docs/HAIR-PASS41-MEASURE.md`, estimateur unique `scripts/hair-grammar/hem_stats.py` appliqué à la réf. 06 ET au contour du moteur) :
 * le bas des panneaux du moteur est une DENTELURE de pointes serrées (carré : 12 bouts par H de panneau, 59 % de bouts aigus ; réf. 06 : 3,5 bouts par H, 0 % d'aigus), alors que celui de la 06 est une courbe lisse à quelques MARCHES.
 * Cause lue sur la géométrie : 3-5 couches de rideau par côté, racines écartées de `rootStep` (0,022-0,04 H), longueurs presque égales, chacune finissant en pointe fine (queue effilée) : l'enveloppe basse de pointes fines proches est une scie.
 * (La masse de nuque, elle, est déjà arrondie : 0 % d'aigus, protrusion 0,0185 H contre 0,017 H sur la 06 : elle n'est PAS touchée.)
 * Trois descripteurs, optionnels (`SleekSpec.hem` absent ⇒ passe 40 octet pour octet) :
 *   cap   exposant p de la super-ellipse du bout (largeur = (1 − x^p)^(1/p) dans la queue) : 2 = quart de cercle ; DÉDUIT (la 06 montre des bouts ronds, aucune mesure de la forme exacte du bout)
 *   tail  longueur de la queue des rideaux (H) : courte, pour que le bout soit un arrondi et non un fuseau ; DÉDUIT
 *   offs  retrait de chaque couche (H, ≥ 0) par côté : les couches se rangent en 2-3 PAQUETS de longueurs voisines séparés par des marches d'amplitude `stepAmp` ;
 *         `stepAmp` OBSERVÉ sur la 06 (5 marches de 0,012 à 0,030 H, espacées de 0,05-0,14 H) ; nombre de paquets DÉDUIT. Le retrait est recalé pour que la couche la plus longue garde sa longueur : le bas visible (`hem`, MESURÉ passe 31) ne bouge pas.
 * Flux aléatoire PROPRE (`seed × 6007 + 4409`) : aucun tirage existant ne se déplace.
 */
export interface HemSpec { readonly cap: number; readonly tail: number; readonly stepAmp: number; readonly offs: readonly [readonly number[], readonly number[]] }
export const HEM_LAYERS = 6;   // plus que le maximum de couches (5 pour les ondulés longs) : `offs` couvre toute couche
export const HEM_RANGES = {
  cap: [1.9, 3.2] as const,          // DÉDUIT
  tail: [0.03, 0.085] as const,      // DÉDUIT (bout arrondi, queue courte)
  stepAmp: [0.012, 0.035] as const,  // OBSERVÉ 06 : 0,012-0,030 H (n = 5) × 1,15
  groups: [2, 3] as const,           // DÉDUIT : nombre de paquets de longueurs
} as const;
type R = readonly [number, number];
export function sampleHem(seed: number): HemSpec {
  const g = prng(seed * 6007 + 4409); const u = (r: R): number => r[0] + g() * (r[1] - r[0]); const K = HEM_RANGES;
  const cap = u(K.cap); const tail = u(K.tail); const stepAmp = u(K.stepAmp); const ng = Math.round(u(K.groups));
  // un PAQUET = une suite de couches ADJACENTES de même longueur ; les marches n'ont lieu qu'entre paquets (tirer le niveau couche par couche faisait une marche presque à chaque couche : 9,6 bouts/H mesurés sur le carré)
  const side = (): number[] => { const up = g() < 0.5; let lv = up ? 0 : ng - 1; return Array.from({ length: HEM_LAYERS }, () => { const cur = lv; if (g() < 0.45) lv = up ? Math.min(ng - 1, lv + 1) : Math.max(0, lv - 1); return cur * stepAmp * (0.75 + 0.5 * g()); }); };
  const a = side(); const b = side();
  return { cap, tail, stepAmp, offs: [a, b] };
}
/** Retraits effectifs des `n` couches d'un côté : `offs` recalé pour que la couche la plus longue (`full[k]` = longueur sans ourlet) garde sa longueur (le bas visible ne remonte pas). */
export function hemRetreat(H: HemSpec, side: 0 | 1, full: readonly number[]): number[] {
  const off = H.offs[side].slice(0, full.length); const top = Math.max(...full); const cut = Math.max(...full.map((f, k) => f - (off[k] ?? 0)));
  const shift = top - cut;   // ≥ 0 : à ajouter aux longueurs retranchées pour garder le maximum
  return off.map((o) => o - shift);
}

import { clamp } from '../puff/kit';
import type { CutRough } from './rough';

/**
 * BOUT COUPÉ DE LA FRANGE (passe 40). Constat (passe 39, vu sur le rendu) : le moteur terminait chaque mèche en POINTE (largeur 0 à `u = 1`). La matière claire par mèche (`strand/material.ts`) s'arrête là où le contour, rétréci de 0,006 H de chaque côté, devient plus fin
 * que 0,001 H — vers 0,012 H de la pointe — alors que le fond sombre va jusqu'à la pointe : des blocs clairs coupés net, des dents sombres qui dépassent dessous. La réf. 60 montre l'inverse : un bord FRANC, des fentes étroites (0,014 H au bord, en V fin, 18 % du bord).
 *
 * Modèle (DÉDUIT de la géométrie d'une mèche, vérifié sur la sortie : docs/HAIR-PASS40.md). Deux mèches voisines, centres écartés de `d`, largeur max `wp`, largeur de bout `wt`, effilement d'exposant `ex` sur `tail` :
 * leur jour se referme à la hauteur D = tail · (1 − (1 − x)^(1/ex)), x = (d − wt) / (wp − wt). On INVERSE : pour une profondeur de fente voulue (queue lourde, tirée comme en passe 39), `tail = D / (1 − (1 − x)^(1/ex))`.
 * Le jour au bord (`gap`) est tiré log-normal (observé : 0,014 H, min / méd. 0,64, max / méd. 2,4) ; à l'intérieur d'un paquet les bouts se chevauchent (pas de fente).
 */
export const CAL40 = 1;   // facteur d'étalonnage profondeur voulue / profondeur mesurée sur la sortie (docs/HAIR-PASS40.md)
const EX = 1.05;           // exposant d'effilement de `makeLock`
/** Remontée (H) de la ligne de coupe : un bout franc descend jusqu'au bord là où un bout effilé s'arrêtait plus haut ; mesuré sur 40 graines, le bord médian descendait de 0,0064 H (p90 0,015) et recouvrait les sourcils. On le remonte de cette médiane : la frange garde la hauteur de la passe 39. */
export const CUT_RAISE = 0.0064;
export const TIPW_MIN = 0.3; export const TIPW_MAX = 0.92;   // fraction de la largeur max conservée au bout : bornes de sûreté (un bout plus fin qu'un tiers de la mèche redevient une pointe, plus de 92 % fait un rectangle)

export interface CutIn {
  readonly peakW: number;     // largeur max (H)
  readonly tail0: number;     // queue nominale de la passe 39 (H)
  readonly d: number | null;  // écart (H) entre cette pointe et la suivante (null : dernière mèche de la rangée)
  readonly same: boolean;     // la suivante est dans le même paquet
  readonly D: number;         // profondeur de fente tirée pour la limite à droite de cette mèche (H)
  readonly wisp: boolean;     // mèche longue isolée : garde sa pointe effilée
}
export interface CutOut { readonly tipW: number; readonly tail: number }

export const cutGauss = (g: () => number): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, g()))) * Math.cos(6.2832 * g());
const f = (x: number): number => 1 - (1 - x) ** (1 / EX);

export function cutRow(row: readonly CutIn[], C: CutRough, gc: () => number): CutOut[] {
  const n = row.length;
  const gap: number[] = []; const free: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const r = row[i] as CutIn; const d = r.d as number;
    gap.push(r.same ? -0.12 * d : clamp(C.gapMed * Math.exp(C.gapSig * cutGauss(gc)), 0.006, 0.04)); free.push(d - (gap[i] as number));
  }
  const out: CutOut[] = [];
  for (let i = 0; i < n; i++) {
    const r = row[i] as CutIn;
    if (r.wisp) { out.push({ tipW: 0, tail: r.tail0 }); continue; }
    const span = [free[i - 1], free[i]].filter((v): v is number => v !== undefined); const wt = clamp(Math.max(...span), TIPW_MIN * r.peakW, TIPW_MAX * r.peakW);   // MAX et non moyenne : les deux mèches qui se font face à une frontière prennent chacune d − gap, donc le jour produit = le jour tiré ; à l'intérieur d'un paquet tout se recouvre (la moyenne laissait des jours parasites)
    const tails: number[] = [];
    const bound = (D: number, d: number): void => { const x = clamp((d - wt) / Math.max(1e-6, r.peakW - wt), 0.05, 0.95); tails.push((D / f(x)) * CAL40); };
    const prev = i > 0 ? (row[i - 1] as CutIn) : null;
    if (prev && !prev.same) bound(prev.D, prev.d as number);
    if (i < n - 1 && !r.same) bound(r.D, r.d as number);
    out.push({ tipW: wt / r.peakW, tail: tails.length ? clamp(tails.reduce((a, b) => a + b, 0) / tails.length, 0.02, 0.3) : clamp(0.5 * r.tail0, 0.02, 0.3) });
  }
  return out;
}

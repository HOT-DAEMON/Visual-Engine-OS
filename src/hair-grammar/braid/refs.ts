/**
 * DONNÉES MESURÉES des tresses de `references/hair` (passe 25). Source : `artefacts/hair-pass25/data/braid-measure.json`, produit par `scripts/hair-grammar/measure-braid.py`
 * (lignes centrales choisies à l'œil dans `scripts/hair-grammar/braid-picks.json`, puis recentrées et MESURÉES sur les pixels : bande redressée, autocorrélation, bords par seuil).
 * Chaque échantillon dit son ÉTAT : `observed` (fonction déterministe des pixels), `deduced` (lecture visuelle sur crop quadrillé ou H déduit : hypothèse nommée, confiance 0,5), `unknown` (absent ici : la raison est dans `UNKNOWN`).
 * Les mesures PIXEL ne valent que sur fond clair (09). 33 et 41 sont des tresses sombres sur fond sombre : les seuils de luminance ne les séparent pas (largeur mesurée 60 px contre ~30 lus) → lecture visuelle seulement.
 * Unité : hauteur de tête H (sommet du crâne → menton). H est lu dans `cells/*.json` pour 09 (378 px) et 41 (254 px) ; DÉDUIT pour 33 (649 px ± 15 %).
 */
import { widenBounds } from '../descriptors/family';

export type State = 'observed' | 'deduced';
export interface Sample { readonly ref: string; readonly v: number; readonly state: State; readonly note?: string }

/** Largeur de la tresse (H). R1 : 55 px sur les 40 % bas (le haut touche la masse voisine : bords non déterminables). B exclue : axe mal centré (qualité de période 0,18). */
export const WIDTH: readonly Sample[] = [
  { ref: '09/R1', v: 0.146, state: 'observed' }, { ref: '09/A', v: 0.114, state: 'observed' },
  { ref: '41/L,R', v: 0.118, state: 'deduced', note: 'lecture visuelle : ~30 px / 254' }, { ref: '33/Rr,Lc', v: 0.085, state: 'deduced', note: '55 px / 649 (H déduit)' },
];
/** Pas de tressage / largeur : période FONDAMENTALE (premier pic net de l'autocorrélation du signal d'axe, pas le maximum, qui tombe sur le double). */
export const PITCH_OVER_WIDTH: readonly Sample[] = [
  { ref: '09/R1', v: 0.71, state: 'observed' }, { ref: '09/A', v: 0.86, state: 'observed' },
  { ref: '41/L,R', v: 0.8, state: 'deduced', note: 'pas lu ~24 px, largeur ~30 px' }, { ref: '33/Rr,Lc', v: 0.64, state: 'deduced' },
];
/** Inclinaison des lentilles sur l'axe (°) : moyenne pondérée de l'angle des bords dans le cœur (replié avant de moyenner : un V donne +a d'un côté et −a de l'autre). */
export const TILT_DEG: readonly Sample[] = [{ ref: '09/R1', v: 29.6, state: 'observed' }, { ref: '09/A', v: 28.6, state: 'observed' }];
/** Largeur de la queue / largeur du corps (dernier cinquième / moyenne des quatre premiers). R1 : queue = corps (≈ 1) ; A : 0,77. */
export const TAPER: readonly Sample[] = [{ ref: '09/A', v: 0.77, state: 'observed' }, { ref: '09/R1', v: 0.97, state: 'observed' }];
/** Ombre de racine : luminance du premier cinquième − milieu (0-1, papier = 1). R1 : −0,20 (sous le chignon) ; A : +0,02 ; B : +0,01. Ce n'est PAS un dégradé de matière : c'est l'occlusion du voisinage. */
export const ROOT_SHADE: readonly Sample[] = [{ ref: '09/R1', v: 0.2, state: 'observed' }, { ref: '09/A', v: 0.0, state: 'observed' }];
/** Gris (0-1) du contour (p10), du remplissage (p50) et du reflet (p90) de la bande d'axe : séparation contour / remplissage / reflet. R1 : 0,14 / 0,45 / 0,83 ; A : 0,33 / 0,61 / 0,80. */
export const GRAY_CONTOUR: readonly Sample[] = [{ ref: '09/R1', v: 0.14, state: 'observed' }, { ref: '09/A', v: 0.33, state: 'observed' }];
export const GRAY_FILL: readonly Sample[] = [{ ref: '09/R1', v: 0.45, state: 'observed' }, { ref: '09/A', v: 0.61, state: 'observed' }];
export const GRAY_LIGHT: readonly Sample[] = [{ ref: '09/R1', v: 0.83, state: 'observed' }, { ref: '09/A', v: 0.8, state: 'observed' }];
/** Rangées de lentilles visibles dans la largeur (lu sur les bandes redressées) : A et 41/33 en ont 2 (tresse à 3 brins classique), R1 en a 3 (tresse épaisse). */
export const ROWS: readonly Sample[] = [{ ref: '09/A', v: 2, state: 'deduced', note: 'compté sur la bande redressée' }, { ref: '09/R1', v: 3, state: 'deduced', note: 'compté sur la bande redressée' }];
/** Abscisse de l'axe de la tresse depuis l'axe du visage (H) : seule 41 est de FACE (09 et 33 sont de trois-quarts : abscisse dépendante de la pose, inconnue). 41 : (178 − 282) / 254 ≈ 0,41. */
export const SIDE: readonly Sample[] = [{ ref: '41/L,R', v: 0.41, state: 'observed', note: 'axe du visage lu entre les deux yeux' }];

/** Ce qui n'est PAS connu, et pourquoi (jamais inventé). */
export const UNKNOWN: Readonly<Record<string, string>> = {
  length: 'les tresses de 09 et 33 sont coupées par le bas du cadre, celles de 41 finissent à ~35 px du bord : longueur = borne basse (≥ 1,0 H), jamais une valeur',
  sideOf3Q: 'trois-quarts (09, 33) : l\'abscisse latérale dépend du lacet, non corrigé',
  rootPoint: 'la racine de la tresse est cachée sous la masse (09 : chignon ; 33 : tresses collées ; 41 : mèches libres)',
  hue: '09 et 33 sont en niveaux de gris ; 41 est colorée mais le gris d\'extraction ne porte que la luminance',
  strandFibres: 'le niveau 5 (fibres) n\'est pas mesuré : les lignes de mèches sont posées par le générateur, pas relevées',
};
export const LENGTH_LOWER_BOUND_H = 1.0;

/** Plage d'une série d'échantillons : la règle de `descriptors/family.ts` (`widenBounds`, `unbiased`) ; `floor` = plancher de mesure. */
export function span(xs: readonly Sample[], floor: number): readonly [number, number] {
  const v = xs.map((s) => s.v); const r = widenBounds(Math.min(...v), Math.max(...v), v.length, floor, true);
  return [r.lo, r.hi];
}

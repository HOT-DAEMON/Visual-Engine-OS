/**
 * LIMITES DE PROFIL de la famille « carré » (même contrat que `SLEEK_LIMITS` : ce que l'hôte accepte de restituer). Un carré est plus LARGE que des longs lisses (volume latéral, silhouette 1,25 H sur 06 contre 0,56-0,93 H) :
 * `width` et `overhang` sont donc élargis ; `crown`, `fringe`, `side` identiques (même calotte et même frange que `sleek`). PROVISOIRES : ils seront remesurés sur 60 graines dans tests/hair-bob.test.ts.
 */
export const BOB_LIMITS = { crown: [0.08, 0.22], overhang: [-0.1, 0.4], width: [0.6, 1.6], fringe: [-1, 1], side: [-1, 1] } as const;

# Ce qui n'est pas fait — passe 23 (par composant)

> **Passe 24** : état à jour dans `HAIR-PASS24-REMAINING.md` (les lignes ci-dessous restent vraies sauf celles qu'il remplace : cale corrigée, jonction vérifiée, résolveur `gen:`, relevé de 67 images, touffes jumelles provisoires).

Voir `HAIR-DESCRIPTORS.md` (méthode) et `HAIR-FAMILY-GAPS.md` (résultats). Chaque ligne : état réel, pas l'intention.

## Descripteurs
| Composant demandé | État | Reste |
|---|---|---|
| mèches : largeur le long de la mèche, longueur, courbure | `str.wid/len/lenP90/curv/infl` ; tête / corps / queue = quartiles de largeur | pas de profil de largeur échantillonné (courbe), seulement 3 quartiles |
| mèches par groupe, sous-groupes | `str.perGroup` (médiane) | pas de **sous-groupes** (hiérarchie) ; pas de distribution, seulement la médiane |
| textures, disposition spatiale | `str.flow`, `mass.outline`, `mass.holes` | pas de **texture** (grain, frisottis) ni de carte de densité |
| masses : chignons, frange, symétrie | `lobes`, `peaks`, `peakGap`, `fringe`, `symmetry`, `balance` | **raie** non mesurée ; la frange = part d'encre dans la bande du front, pas sa forme (balayée / droite) |
| matière : racine → pointe | `tone.root/mid/tip` (luminance) | **teinte non extraite** : aucune couleur, seulement la luminance ; reflets / séparation contour-remplissage réduits à `tone.solid` |
| tag observé / déduit / inconnu | tous les axes | « déduit » est rare (peu d'axes sont déduits) ; aucune provenance par pixel |
| ancrage tête, indépendant de la pose | ancre (s, t) + gardes lacet ≥ 10° et recadrage | **aucune rotation de la coiffure** : pour un 3/4, les axes latéraux sont inconnus, pas corrigés |
| images 3/4, coupées, sans visage | gardes fonctionnent (testées) | seulement les 19 profils du registre ; **≈ 35 images de `references/hair` jamais vues sur grille** ni extraites |

## Tolérances
- Plancher de mesure, **non calibrées** sur la variance : 5 axes trop serrés et 5 serrés (`HAIR-DESCRIPTORS.md`). À faire : fixer `tol` = max(plancher, 1,5 σ) par famille, ou passer à des plages par quantiles.
- `mass.below`, `mass.lobes`, `mass.holes`, `str.infl` : σ = 0 sur les puffs, donc non discriminants pour cette famille.

## Famille « couronne bouclée »
- **Trois références seulement** : leave-one-out échoue 3/3 (axes de trait). Une 4e et 5e référence frontales sont nécessaires avant de parler de généralisation.
- **Pose** : de face uniquement (lacet ajusté par `fitYaw` mais pas de profil 3/4, pas de rotation de la coiffure) ; aucun test dans `head-turntable`.
- **Boucles = spirales entières** (str.curv ≈ 75) alors que les références sont des fragments tracés (8-17) : nature séparée `gen-stroke`, donc **aucune comparaison de trait** générées ↔ références.
- **Bandes de ton** générées mais **non visibles** dans les couches `ribbons` / `auto` : le rendu ne montre que le dégradé des rubans.
- Fond sous le visage = aplat sombre ; **pas de reflets, pas de couleur racine → pointe, pas de mèches indépendantes** à la lisière (la lisière est une parabole nette).
- Pas de coupe vers le bas (afro long, locks), pas de variantes « puff haut » (h08 de face) : `ry` ≤ 0,8 H, `cy` ≤ 0,3.
- **Non intégrée** au registre ni à `renderHair` : enregistrement à l'exécution seulement (`render-puff.ts`, `artefacts-pass23.ts`). Les 12 graines testées sont des échantillons, pas des presets.
- La vérification G/A/S ne voit pas certains défauts de raccord (graine 7 avant correction) : à ajouter un contrôle « largeur de masse au niveau de la mâchoire ≥ 0,12 H ».

## Familles non implémentées
- **Touffes jumelles** (h43) : refusée par la famille (11 axes hors plage) ; reste un rejeu fidèle (`HAIR-PASS20.md`), pas un générateur.
- **Plaquée en arrière court** (03) et **longue tresse** (h09) : en lames comme en rubans, pas de générateur.
- Chignons jumeaux (h04), carré bouclé (h06) : rejeu fidèle seulement.

## Vérification
- Pas de métrique « beauté » : seuls G/A/S + descripteurs. La 1re ne remplace pas l'œil (cf. graine 7).
- Pas de test de **non-régression visuelle** (hash de rendu) pour les graines du puff.
- Suite complète non relancée (> 10 min) : seuls `hair-descriptors.test.ts` et `tsc` sur les fichiers touchés.

## Hygiène
- **Jeton GitHub collé en clair dans la demande : à révoquer**, non écrit dans un fichier ni un commit.

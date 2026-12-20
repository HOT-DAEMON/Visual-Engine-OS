# Passe 43 — mesures et bornes

Protocole : `scripts/hair-grammar/calibrate-pass43.ts` (60 graines × 4 familles, contenance retirée = « avant » puis posée = « après »), sortie brute dans `artefacts/hair-pass43/data/calibration-60-graines.txt`. Les métriques sont `domeMetrics` de `sleek/verify43.ts` (mêmes fonctions pour la vérification, le test et l'étalonnage). Unité : H = hauteur de tête.

| Métrique (pire de 60 graines) | avant (passe 42) | après (passe 43) | borne |
|---|---|---|---|
| Dépassement max d'une pièce de calotte hors de la masse d'encre | 0,057-0,065 | 0,0002-0,0062 | ≤ 0,008 |
| Part des sommets dehors de plus de 0,004 H | 9,1-11,6 % | ≤ 0,02 % | ≤ 0,2 % |
| Bord de mèche hors de l'ellipse du crâne | 0,063-0,071 | 0,0000 | ≤ 0,008 |
| Déplacement max d'un échantillon par la contenance | — | 0,069-0,075 | ≤ 0,09 |
| Couverture MINIMALE du liseré du dôme (90 sondes à 0,012 H, raie exclue) | 0,36-0,46 | 0,59-0,66 | ≥ 0,55 |
| Pire côté (gauche ou droite) | 0,05-0,14 | 0,33-0,45 | ≥ 0,30 |
| Couverture médiane | 0,59-0,64 | 0,81-0,88 | — |

Les bornes sont posées entre les deux distributions avec une marge sur la pire valeur « après » (ex. pire côté 0,333 → plancher 0,30). Elles séparent « avant » de « après » sur les trois premières lignes ; sur la couverture médiane, des têtes « avant » passent le plancher de 0,55 (médiane 0,59-0,64) : le plancher n'est pas un détecteur d'« avant » à lui seul, c'est le pire côté qui l'est.

Contenance seule, sans calage de la mèche externe (mesure intermédiaire, 36 têtes, sonde SANS les rideaux, scripts de débogage non versionnés) : couverture moyenne 0,71 avant, 0,29 contenance seule, 0,72 avec calage. Sonde AVEC les rideaux (celle de `domeMetrics`) : 0,74 avant, 0,80 après. C'est pourquoi le calage existe.

## Statut des données
| Donnée | Statut |
|---|---|
| Ellipse du crâne (rD, tSide, domeTop) | DÉDUIT : modèle de la famille (`domeAt`) ; non mesuré sur une référence |
| Marge 0,004 H | POSÉE (= moitié de la tolérance de vérification) |
| Distance sondée du liseré 0,012 H, exclusion de la raie 0,1 H | POSÉES |
| Dépassements, couvertures, déplacements | OBSERVÉS sur la sortie du générateur (pas sur des images de référence) |
| Relation mèche externe / silhouette dans les références | INCONNU : jamais mesurée |

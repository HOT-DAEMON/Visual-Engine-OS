# Moteur capillaire — restes après la passe 18 (par composant)

Fait en passe 18 : `HAIR-PASS18.md`. Les restes de `HAIR-PASS17-REMAINING.md` non repris ici sont soldés (08, 14) ou reportés ci-dessous.

## Références de `references/hair/` non extraites
| Réf. | État | Obstacle mesuré / à lever |
|---|---|---|
| 12 | essayée puis retirée | repères : iris droit (409, 347), gauche (278, 347), nez (347, 417), bouche y 490 x 350–381, menton 537, bord gauche du visage 165. Bords de coupe plats, taches brun-rouge, masse informe, écart de contour −0,098 (> 0,08). À reprendre avec une segmentation de la masse (pas un seuil de gris) |
| 03 | non tentée | tête en roulis, yeux fermés, boucles coupées, épaule : exige le roulis (absent du moteur) et une coupe de boucles |
| 33 | non tentée | fond photographique sombre non uniforme, 3/4, texte « Queen » : vraie segmentation requise |
| 55 | non tentée | papier crème, locs : normalisation du papier + fermeture du dôme + coupe |
| 08, 14 | faites | voir ci-dessous pour les restes de qualité |

## 08 / 14 — restes
- 14, graine 7 (et tout visage plus large que ≈ 0,08 u d'écart) : repli procédural. Piste : étendre `FRONTAL_WIDTH_FIT` (±12 %) n'est PAS retenue (déformerait l'anatomie) ; une variante « large » du profil serait le bon chemin.
- Références de face à lacet ≥ 1° : aucune restitution (repli procédural). Il manque une projection de la couche `bands` sur la tête tournée (voir « 2D plat sans rotation »).
- 14 : fleurs, perles et pendants rendus en bandes de ton, sans détail de pétale ; accessoires non modélisés comme objets.
- 08 : boucles d'oreilles et pull de la référence non restitués (couche cheveux seule, par construction).
- Bord de racine du 14 : festons déterministes (`scallop`), pas issus d'une mesure pixel par pixel du bord réel des boucles.
- Couleurs claires : le ton le plus sombre des bandes sert de fond sous le menton ; sur cheveux gris très clairs le fond reste plus sombre que la masse (visible sur `06-14-couleurs.png`).

## h09 (inchangé, non traité en passe 18)
Bord gauche rectiligne de la mèche lointaine ; espace derrière l'oreille ; vraie pointe de tresse (image coupée en bas) ; liseré de ton gris clair de la cellule 09 (invisible au contrôle de bord rectiligne).

## Moteur principal (inchangé)
`renderHair` ne génère pas encore ces coupes depuis la grammaire (branchement par `hair.reference` seulement) ; 2D plat sans rotation ; ref-02 à −75°.

## Vérification du rendu
- Les trois axes (géométrie, anatomie, style) couvrent 08 et 14 sur 4 graines. Les seuils n'ont pas été assouplis.
- Style « bord rectiligne » mesuré sur le seul calque cheveux, SANS masque de silhouette : un bord droit dû au visage du moteur n'est pas vu.
- Pas de contrôle de cohérence cheveux ↔ accessoires (fleurs, perles).

## Tests hors périmètre qui échouent déjà sur HEAD (non modifiés)
- `tests/engine.test.ts` « empreinte de référence de first-eye ».
- `tests/nose-visibility.test.ts` « garde-fou du pivot » (empreinte différente ; constaté en stashant toutes mes modifications : échoue de même).

## Vitesse
Voir `HAIR-PERF-PASS18.md` : le sous-ensemble hair reste long ; pistes non faites listées là-bas.

# Référence 40 — décomposition de la scène

Source : `references/hair/40.jpg`. Analyse de la seule image fournie, sans accès aux fichiers sources de création.

## 1. Lecture globale

**Observé**
- Illustration verticale, cadrage rapproché d'un personnage.
- Un appareil photo occupe une grande partie du premier plan gauche et masque une portion du visage.
- Un œil est nettement visible ; l'autre côté du visage est en grande partie masqué par l'appareil et le cadrage.
- Chevelure très claire et abondante, déjà traitée dans `hair-reference-atlas`.
- Grandes fleurs claires et roses près du sommet de la tête ; petites fleurs et branches fleuries près de l'épaule.
- Boucles d'oreilles visibles.
- Vêtement clair dans la partie basse droite.
- Des formes florales floues occupent l'arrière-plan gauche.
- Des taches lumineuses et des ombres de formes végétales sont visibles sur la peau et le vêtement.

**Interprétation prudente**
- La scène évoque un personnage qui photographie ou vise avec un appareil, mais l'action exacte et le type d'appareil ne sont pas établis par une seule image.
- Les motifs d'ombre ressemblent à des ombres de feuillage ou de fleurs ; leur source exacte n'est pas démontrée.
- Le rendu combine probablement plusieurs niveaux de profondeur et un traitement de flou, mais la séparation entre flou optique et flou peint doit être étudiée pixel par pixel avant de la fixer.

**Inconnu**
- Géométrie complète du visage, de la main, de l'appareil, du corps et des fleurs.
- Pose exacte des doigts derrière le boîtier.
- Partie arrière de la coiffure et attaches cachées.
- Position et paramètres réels des lumières, focale, distance de mise au point et ouverture.
- Existence d'une scène 3D originale ou d'une illustration entièrement 2D.

## 2. Systèmes indépendants à reconstruire

| Système | Composants visibles | Relations à décrire |
|---|---|---|
| Personnage | visage partiel, œil, peau, nez partiel, bouche partielle, oreille, main | anatomie, pose, contact avec appareil, occlusions |
| Cheveux | masses, mèches, frange, filaments | ancrages, occlusions, contact avec fleurs |
| Appareil photo | boîtier, objectif, lentilles, bagues, commandes visibles | assemblage, alignement optique, main, reflets |
| Botanique | grandes fleurs, petites fleurs, branches, feuillage flou | attache éventuelle, tiges, pétales, profondeur |
| Bijoux | boucle d'oreille et éléments suspendus | attache à l'oreille, gravité, occlusion |
| Vêtement | surface claire, plis, bordures et ornements visibles | corps, plis, contact avec branches |
| Éclairage | lumière diffuse, reflets, ombres projetées, accents | sources, surfaces réceptrices, visibilité |
| Caméra / composition | cadrage rapproché, premier plan, arrière-plan, flou | projection, profondeur, mise au point |

## 3. Graphe de scène requis

La reconstruction doit pouvoir exprimer séparément :
- le graphe anatomique du personnage ;
- le graphe capillaire ;
- le graphe botanique ;
- le graphe des bijoux ;
- le graphe du vêtement ;
- le graphe de l'appareil photo ;
- le graphe de l'environnement ;
- les relations d'éclairage et de caméra.

Les liens entre graphes doivent être typés. Exemple : une fleur peut être attachée à une structure capillaire, une branche peut toucher un vêtement, un appareil peut être tenu par une main. Ces liens ne doivent être créés que si les indices visibles les soutiennent. Sinon, enregistrer « relation indéterminée ».

## 4. Ordre de reconstruction recommandé

1. Verrouiller le cadrage, les proportions de l'image et les grandes zones d'occlusion.
2. Construire les volumes de premier plan : appareil et main, sans détails spéculatifs.
3. Construire le visage visible et son œil avec les masques d'occlusion de l'appareil et des cheveux.
4. Positionner cheveux et fleurs selon leurs silhouettes observables.
5. Ajouter bijoux et vêtement.
6. Construire l'arrière-plan et les plans de profondeur.
7. Régler lumière, ombres projetées, reflets, flou et accents.
8. Comparer le rendu à l'image cible à résolution identique.

Cet ordre est une stratégie de reconstruction proposée, pas l'ordre de fabrication de l'illustration originale.

## 5. Critères de validation globaux

- Silhouette et placement des grandes masses comparés à l'image cible.
- Rapports de taille et d'alignement entre œil, visage et objectif.
- Ordre avant/arrière correct dans chaque zone d'intersection.
- Aucun objet ne devient attaché à un autre sur la seule base de sa proximité.
- Les ombres projetées suivent une source et une géométrie cohérentes dans la scène reconstruite.
- Le flou varie avec les plans définis, sans effacer les contours qui doivent rester nets.
- Les matériaux restent distinguables : peau, verre, métal, pétale, tissu, cheveux.
- Le rendu reste cohérent si la caméra est légèrement déplacée ; les éléments 3D ne doivent pas être de simples autocollants écran.

## 6. Limite de fidélité

Cette fiche permet d'organiser les responsabilités et les observations. Elle ne garantit pas une reproduction pixel-perfect. Les zones masquées, la géométrie non observable et les effets picturaux ambigus nécessitent des hypothèses explicitement étiquetées, ou doivent rester non reconstruits jusqu'à l'obtention de références supplémentaires.

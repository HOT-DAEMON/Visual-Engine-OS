# Référence 41 — décomposition globale de la scène

Source : `references/hair/41.jpg`. Image verticale de portrait stylisé, observée directement. La localisation historique du fichier dans `references/hair/` ne signifie pas que son contenu est exclusivement capillaire.

## Lecture globale

**Observé**
- Personnage représenté de face, centré, du sommet de la tête au haut du torse.
- Visage entièrement lisible, avec deux yeux visibles et une expression calme.
- Chevelure sombre et volumineuse, avec deux longues tresses frontales.
- Boucles d'oreilles géométriques dorées.
- Vêtement sombre à col haut, orné de pièces dorées et d'un grand motif géométrique sur la poitrine.
- Fond composé d'un grand disque ou anneau circulaire derrière la tête, de cadres architecturaux symétriques et de petits motifs étoilés.
- Palette dominée par des bruns, noirs, ors et beiges chauds.

**Interprétation prudente**
- Le disque derrière la tête fonctionne visuellement comme un halo ou un médaillon graphique. Sa fonction narrative ou symbolique est inconnue.
- Le vêtement évoque un costume cérémoniel ou fantastique, mais son statut, sa culture d'origine et sa matière ne peuvent pas être déterminés.
- Le rendu paraît illustratif, avec contours, aplats, dégradés et accents lumineux ; cela ne permet pas de savoir si l'image source a été peinte en 2D ou rendue en 3D puis retouchée.

## Domaines à séparer

1. Personnage : crâne, visage, yeux, nez, bouche, oreilles, peau, épaules et cou.
2. Cheveux : couronne volumique, masses latérales, mèches libres, tresses et liens. Fiche dédiée : `hair-reference-atlas/41.md`.
3. Bijoux : boucles d'oreilles et pièces métalliques distinctes.
4. Costume : col, plastron, panneaux, bordures, attaches et ornement central.
5. Fond graphique : disque/anneau, cadre architectural, étoiles et texture de fond.
6. Éclairage et finition : valeurs, ombres, reflets, contours, grain et traitement pictural.
7. Composition : axe frontal, symétrie générale, hiérarchie des plans, marges et cadrage.

## Graphe de scène proposé

Les graphes de personnage, cheveux, bijoux, costume et décor doivent rester distincts. Les relations inter-domaines sont typées : `attached_to`, `worn_by`, `occludes`, `in_front_of`, `behind`, `casts_shadow_on`, `reflects`, `touches` ou `unknown`.

La proximité apparente des bijoux, des cheveux et du costume ne suffit pas à définir une attache. Les motifs du décor ne sont pas des objets physiques de la scène tant qu'aucune preuve ne l'établit.

## Ordre de reconstruction proposé

1. Résolution, cadre, axe central et grandes proportions.
2. Silhouette du personnage, crâne, visage, cou et épaules.
3. Chevelure et tresses, puis occlusions avec visage et costume.
4. Costume : volumes, col, panneaux, plis et bordures.
5. Bijoux et ornements du costume, avec graphes séparés.
6. Disque, cadres et motifs du fond.
7. Palette, éclairage, ombres, reflets, contours et texture.
8. Comparaison à la référence dans le même cadrage.

Cet ordre est une stratégie de travail, pas une description de la fabrication originale.

## Inconnus et limites

La vue ne révèle pas le profil, le dos, la profondeur réelle du décor, les matériaux physiques, les articulations cachées, les attaches dissimulées ni la géométrie 3D unique. Toute reconstruction hors du visible doit être signalée comme hypothèse ou rester paramétrique.

## Validation

- Silhouette et landmarks du visage comparés à l'image.
- Alignement des yeux, nez, bouche, menton et axe médian.
- Tresses et bijoux correctement ordonnés en profondeur.
- Col et plastron raccordés au cou et au torse sans fusionner avec les bijoux.
- Géométrie circulaire et cadre du fond alignés avec l'axe de composition.
- Palette et distribution des valeurs préservées.
- Test de rotation : ne pas prétendre que le décor plat est une géométrie 3D si aucune structure n'a été établie.
- Comparaison image à image à résolution identique.

Une image fixe permet de viser une reconstruction compatible avec les pixels visibles ; elle ne permet pas de retrouver avec certitude la scène originale.

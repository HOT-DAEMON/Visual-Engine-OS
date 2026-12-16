# Visual Reference Atlas

Atlas transversal des références visuelles, indépendant de `hair-reference-atlas`.

## Principe

Une image est décomposée en systèmes observables distincts, puis en composants, propriétés, relations et contraintes de rendu. Les domaines ne sont pas fusionnés dans un générateur monolithique : personnage, accessoires, objets, vêtement, lumière, caméra et environnement conservent leurs responsabilités et leurs identités.

## Référence 40

La référence source est [`references/hair/40.jpg`](../references/hair/40.jpg). Son emplacement historique dans le dépôt ne signifie pas que son contenu est exclusivement capillaire.

- [Scène et inventaire des systèmes](40/SCENE.md)
- [Personnage](40/character/40.md)
- [Appareil photo et optique](40/camera-prop/40.md)
- [Fleurs et éléments botaniques](40/floral/40.md)
- [Bijoux](40/jewelry/40.md)
- [Vêtement](40/wardrobe/40.md)
- [Éclairage](40/lighting/40.md)
- [Composition et environnement](40/composition-environment/40.md)

## Référence 41

La référence source est [`references/hair/41.jpg`](../references/hair/41.jpg). Son contenu dépasse également le domaine capillaire.

- [Scène et inventaire des systèmes](41/SCENE.md)
- [Personnage et anatomie visible](41/character/41.md)
- [Bijoux](41/jewelry/41.md)
- [Costume, col et ornementation](41/wardrobe/41.md)
- [Décor circulaire, cadre et motifs](41/background-ornament/41.md)
- [Lumière, palette et composition](41/lighting-composition/41.md)
- [Analyse capillaire complémentaire](../hair-reference-atlas/41.md)

## Convention de preuve obligatoire

Chaque fiche sépare :
- **Observé** : directement visible dans cette image.
- **Interprétation prudente** : explication plausible, mais non démontrée par cette seule vue.
- **Inconnu** : information impossible à établir avec cette image.
- **Exigence de reconstruction** : propriété à représenter ou à tester ; ce n'est pas une affirmation sur l'original.
- **Validation** : preuve attendue dans le rendu ou le code.

Les paramètres numériques ne sont pas inventés. Une valeur ne devient mesurée qu'après mesure explicite de l'image ou calibration documentée.

## Limite fondamentale

Une image fixe ne suffit pas à reconstruire de façon unique la géométrie cachée, les volumes arrière, la topologie 3D, les matériaux physiques, les focales, les lumières réelles ou les transformations hors champ. « Reproduire exactement » exige au minimum une cible de comparaison définie (même cadrage et même résolution), des mesures d'image et des itérations de rendu. Sans vues supplémentaires ou données de production, la reconstruction ne peut être qu'une solution compatible avec les pixels visibles, pas la récupération certaine de la scène originale.

## Règles d'architecture

1. Un domaine = une responsabilité générique, pas un objet ou une image codée en dur.
2. Les composants visibles sont identifiés avant de proposer une structure interne.
3. Les relations entre domaines sont explicites : attache, contact, occlusion, collision, ombre portée, reflet, flou ou simple proximité.
4. La proximité ne prouve jamais une attache.
5. Une forme dessinée, une réflexion, un reflet spéculaire et un effet de post-traitement ne sont pas automatiquement des objets géométriques.
6. Les fiches de référence sont des cas de validation, pas des preuves d'implémentation.
7. Avant d'ajouter une primitive au moteur, rechercher un équivalent existant et vérifier son contrat, son usage et son rendu.
8. Ne pas créer un générateur spécifique à une référence. Les fiches décrivent les capacités génériques nécessaires.

## Référence 45

La source est `references/hair/45.jpg`. L'analyse sépare personnage, chevelure, oiseaux, botanique, vêtement, bijoux, éclairage et composition.

- [Scène et graphe global](45/SCENE.md)
- [Personnage, visage et anatomie visible](45/character/45.md)
- [Trois oiseaux](45/birds/45.md)
- [Fleurs, feuilles et tiges](45/floral/45.md)
- [Vêtement et ornement central](45/wardrobe/45.md)
- [Bijoux latéraux](45/jewelry/45.md)
- [Éclairage, palette et composition](45/lighting-composition/45.md)
- [Analyse capillaire dédiée](../hair-reference-atlas/45.md)


## Référence 53

La source est `references/hair/53.jpg`. Bien que rangée dans le corpus capillaire, elle contient une scène complète ; l'analyse transversale sépare les systèmes.

- [Scène, silhouette globale et graphe de relations](53/SCENE.md)
- [Personnage et anatomie visible](53/character/53.md)
- [Visage : anatomie faciale et interactions optiques](53/face/53.md)
- [Lunettes et couches optiques](53/eyewear/53.md)
- [Bijoux](53/jewelry/53.md)
- [Vêtement et équipement de torse](53/wardrobe-equipment/53.md)
- [Inscriptions et marquages corporels](53/body-markings/53.md)
- [Éclairage, palette et composition](53/lighting-composition/53.md)
- [Analyse capillaire dédiée](../hair-reference-atlas/53.md)


## Référence 54

La source est `references/hair/54.jpg`. L'analyse sépare scène, visage, botanique et chevelure ; les autres domaines visibles restent à documenter si une décomposition plus fine est nécessaire.

- [Scène, silhouette globale et graphe de relations](54/SCENE.md)
- [Visage et anatomie faciale visible](54/face/54.md)
- [Fleurs, feuilles et tiges](54/floral/54.md)
- [Analyse capillaire dédiée](../hair-reference-atlas/54.md)

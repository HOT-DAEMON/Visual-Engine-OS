# Hair Reference Atlas

Ce dossier contient une fiche Markdown autonome par image de `references/hair/` ainsi qu'un registre transversal des primitives communes.

## Fiches de référence

- `01.md` à `11.md` (sauf `12.md`) documentent les références 01 à 11.
- `13.md` à `23.md` documentent les références 13 à 23.
- `32.md`, `33.md`, `34.md`, `37.md`, `38.md`, `39.md`, `41.md`, `42.md`, `43.md` et `44.md` documentent les références correspondantes.

## Registre transversal

- `PRIMITIVES.md` maintient le vocabulaire commun, les primitives candidates, les relations et les règles anti-duplication découvertes à travers les références.

## Convention

- Une fiche décrit la référence observée, pas une coiffure idéalisée ni une implémentation déjà existante.
- Chaque affirmation est séparée en **observé**, **déduit avec prudence** ou **inconnu**.
- Les paramètres proposés sont des exigences de conception, pas des valeurs mesurées si aucune mesure n'a été effectuée.
- Chaque fiche couvre la silhouette, l'anatomie, la hiérarchie des masses et mèches, les attaches, la géométrie, la matière, la couleur, les gradients, les reflets, les ombres, les relations, les états dynamiques et les preuves de validation.
- La comparaison au moteur distingue les capacités documentées des capacités effectivement vérifiées par code, tests et rendus.
- Le registre commun n'est pas une spécification d'implémentation et ne constitue pas une preuve que les primitives existent déjà dans le moteur.

## Objectif commun

Extraire des règles réutilisables pour une représentation capillaire canonique : identité persistante des mèches, composition hiérarchique, contraintes d'attache, forme de repos, dynamique, profondeur, apparence multi-échelle et projection multi-caméra.

Les fiches ne doivent pas devenir des profils codés en dur. Elles constituent des données d'observation et des cas de validation pour une grammaire générative commune.

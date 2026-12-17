# Passe 37 — reste à faire, par composant

Fait : `HAIR-PASS37-FINISH.md`. **Tout ce qui suit n'est PAS fait.** Les restes de `HAIR-PASS36-REMAINING.md` non repris ici sont inchangés (sauf §8 : les 2 tests en échec sont corrigés).

## 0. Verdict honnête
Gain réel mais **étroit et localisé** sur les rideaux et la nuque du carré droit. Le rendu reste **mécanique** : le modelé est encore en paliers (plus fins), les contours restent polygonaux, les mèches sont des bandes sans volume. « Chef-d'œuvre artistique » non atteint. Aucune mesure ne mesure le « beau » : les contrôles de style vérifient des conditions nécessaires. **Aucune relecture artistique indépendante** cette passe (dernière : passe 35) ; planches vues seulement par l'auteur de la passe, sur 3 graines carré et 3 graines sleek.

## 1. Défaut du bord inversé chez les ondulés
Même cause qu'en passe 37 §3 : 66 graines sur 200 ont une mèche de nuque au contour recoupé (76 bandes) pour `wavybob` et `wavylong`, plus le sommet dupliqué. **Non corrigé** pour garder le rejeu octet pour octet (`dfe8bad6…`, `5c60b2d1…`). Correction connue : le même `clamp` du centre ; casse ces deux empreintes (à régénérer) et change les rendus ondulés sur ≈ 1 graine sur 3. À décider.

## 2. Modelé et contours (demande « corps de mèche en bandes anguleuses »)
| Constat | Où | Manque |
|---|---|---|
| Paliers de ton encore visibles | tous | dégradé continu en travers de la mèche (la marche 3–5 réduit, ne supprime pas) |
| **Coupe horizontale franche** à mi-hauteur d'un rideau sombre ; **bourrelets en escalier** le long des bandes `lit` / `rim` | carré, graine 7 (zoom ×2,4) | reconstruire les bandes `lit` / `rim` en un seul contour continu au lieu de tranches qui se recouvrent de 0,012 |
| Ourlet de nuque en lames anguleuses (pointes droites) | carré | contours courbes (Bézier / B-splines), pointes arrondies selon la matière |
| **Retombée** des longs `sleek` : rectangle à bords parallèles | `sleek` graines 3, 9 | non touché |
| Bande noire rectangulaire le long du visage, cran à la tempe droite | carré | **non remesurés** hors graines 3, 7, 12 ; paraissent atténués, pas démontré |

## 3. Reflets
- `finish` : **descripteurs déduits**, non mesurés par mèche (réf. 60 = anneau de calotte, pas de rideau). À mesurer : longueur, largeur, position le long de la mèche sur des références de rideaux (06 puis d'autres).
- `hime`, `buns`, `puff` gardent la lentille / l'ancien reflet ; reflet continu découpé par masse (réf. 06) non fait.
- Le reflet de rideau est un ruban unique par mèche : pas de reflet secondaire, pas de reflet de bord.

## 4. Familles
Pixie, ébouriffé : non construits. Migration `hime` / `buns` / `puff` : non faite. Aucune nouvelle famille.

## 5. Références
≈ 35 images de `references/hair` jamais lues sur grille ; refs 08, 03, 14, 12 non extraites ; 33 et 55 demandent une vraie segmentation. Aucune extraction nouvelle cette passe.

## 6. Rotation de tête
Non faite : rubans de rideau et nuque en mèches non testés hors lacet 0° ; profondeur des rubans inconnue.

## 7. Méthode
Redissection phrase par phrase de `TODO-HAIR-REFERENCE-EXTRACTION.md` **non refaite** : seuls le descripteur « matière / reflet » et la vérification ont avancé.

## 8. Vérification
- Corrigé : `hair-engine-ring-measures` et `hair-engine-ring-shade` échouaient (JSON supprimé) ; donnée restaurée (`FINISH.md` §6).
- Suite hair : 95 fichiers passent, 492 s ; **toujours > 8 min**, optimisation non faite.
- Test de rejeu : 12 graines par famille, pas les 400. Pas de test sur peau claire.
- Rendu testé en noir bleuté `#2a1d18` seulement ; blond / roux non revus avec `finish`.

## 9. Sécurité
Un jeton GitHub a de nouveau été collé en clair dans la conversation. Il **n'est écrit nulle part** (ni fichier, ni commit, ni mémoire) ; le dépôt a été attaché par l'outil de session. **À révoquer**, puis le remplacer par un jeton limité à ce dépôt.

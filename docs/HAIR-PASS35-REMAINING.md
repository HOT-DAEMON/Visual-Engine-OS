# Passe 35 — reste à faire, par composant

Fait en passe 35 : voir `HAIR-PASS35-STRAYS.md`. **Tout ce qui suit n'est PAS fait.** Les restes de la passe 34 non repris ici sont inchangés (`HAIR-PASS34-REMAINING.md`).

## 0. Verdict honnête sur cette passe
Résultat **modeste**. Gagné : un défaut géométrique net (coins carrés aux tempes), une silhouette moins fermée (fils qui se retournent, mesurés sur la 06), une première mesure de profondeur sur pixels, une revue indépendante. **Pas gagné** : le corps des mèches reste en blocs empilés et les reflets restent des ovales ; le rendu reste « mécanique ». La demande « chef-d'œuvre artistique » n'est pas atteinte, et aucun chiffre de cette passe ne dit le contraire.

## 1. Les restes de `HAIR-PASS32-REMAINING.md`, un par un
| Reste cité | État | Ce qui manque |
|---|---|---|
| Paramètres d'ombre déduits, aucune référence ne les mesure | **partiel** : largeur compatible avec l'observé (0,031 H) ; marche de luminance ×0,57–0,77 mesurée | comparer le contraste RENDU (`castA`, `castGray`) à ×0,57–0,77 pixel par pixel ; une seule image |
| Mèches = bandes de polygones plates, pas de volume ni de boucles | **non résolu** (seulement des boucles de silhouette : les fils) | modelé continu en travers de la mèche à la place des paliers « cel » (pas de 8) ; sinon le volume restera une impression |
| Aucune relecture artistique indépendante | **faite une fois** (agent, images seules) | une relecture humaine ; l'agent n'a pas vu le code, a jugé 6 images, et deux de ses affirmations ne tenaient pas à la mesure (voir STRAYS §1) |
| Pixie, ébouriffé | non construits | inchangé : 2 mesures de désordre seulement, nuque et côtés jamais mesurés |
| Migration `hime` / `buns` / `puff` | non faite | peintres différents ; `castOnto` et `strayRibbons` à y porter |
| Rotation de tête | non faite | profondeur des rubans INCONNUE ; fils volants non testés hors lacet 0° |
| Nouvelles références | aucune extraite | ≈ 35 images jamais lues sur grille |

## 2. Défauts visibles NON traités (relevés sur les planches de cette passe)
- **Reflets en ovales isolés** aux oreilles (essai `hlSpan` 0,5 écarté). Piste : reflet en bande continue qui suit la courbure du crâne, découpé par masse (réf. 06).
- **Modelé en blocs rectangulaires** dans les mèches (paliers visibles en travers).
- **Ourlet de nuque en dents de scie** régulières ; **cloche symétrique** (bruit basse fréquence sur le rayon, asymétrie gauche/droite, longueurs de masse variables : non fait).
- **Pas de hiérarchie masses → mèches → fils** ; toutes les mèches de rideau ont la même largeur d'ordre de grandeur.
- **Dégradé racine → pointe** uniforme ; pas de décalage par mèche.
- **Ombre d'occlusion** : absente sous la raie, derrière l'oreille, sous la nuque. Mesure sur la 06 : l'ombre de la frange sur le front est étroite (0,01–0,02 H) ; ailleurs non mesuré.

## 3. Fils volants
- ≈ 11 par tête (06 : 17) ; **fins** (0,0095 H à la racine) donc discrets à l'échelle d'une planche.
- 3 têtes sur 400 (longs 68, 89, 165) sous 3 fils : géométrie de rideaux où presque tous les emplacements sont rejetés ; non investigué.
- Les fils n'ont pas de matière propre (gris 80 → 150, comme les mèches folles) ; pas d'ombre portée, pas de reflet.
- Placement seulement sur les **rideaux** (pas sur la calotte ni la nuque) ; les anciennes mèches folles (`wisps`, arc du crâne) sont inchangées et coexistent.
- Distribution tirée de **une seule image** (17 fils) : gauche/droite 12/5 pourrait être un accident de cette image.
- Famille `sleek` / `bob` / autres : pas de fils (octets préservés volontairement).

## 4. Racine accrochée
Dépassement résiduel max 0,034 H au-dessus de l'équateur (évasement de la mèche, pas la racine) ; non corrigé. Les autres familles qui partagent `curtainLocks` (`sleek`, `bob`) gardent l'ancienne racine : un coin carré analogue y est possible, **non vérifié**.

## 5. Méthode d'extraction (`TODO-HAIR-REFERENCE-EXTRACTION.md`)
Cette passe a appliqué la méthode à **deux** descripteurs seulement (profondeur d'ombre, fils volants) avec étiquettes observé / déduit / inconnu. Le fichier **n'a pas été redisséqué phrase par phrase** cette session ; ses autres exigences (hiérarchie à 5 niveaux, graphe de relations, repères et quaternions ±360°, séparation de 4 systèmes) restent traitées comme dans les passes 20–33, sans avancée ici.

## 6. Vérification
- Aucun test sur peau claire ni sur plus de 2 visages (321, 900) pour les fils.
- Les fils ne sont pas dans la couche de rendu (pixels) au-delà de celle de `hair-wavy.test.ts` (2 visages × 6 graines × 2 longueurs) : c'est elle qui a trouvé les trois poches de fond de cette passe.
- Pas de contrôle de **style artistique** de la qualité des fils (aucun critère mesurable de « beau » ; seule la plage des descripteurs).

## 7. Sécurité
Un jeton GitHub a de nouveau été collé en clair dans la conversation. Il n'a **pas** été utilisé (accès de la session) : **à révoquer**, puis en générer un nouveau.

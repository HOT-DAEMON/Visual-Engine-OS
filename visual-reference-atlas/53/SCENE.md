# Référence 53 — décomposition globale, silhouette et graphe de scène

## 1. Source et portée

- Source : `references/hair/53.jpg`, branche `feat/hair-grammar`.
- SHA de l'image : `53932cf99803a1b415384dbe6b5f29d3eee873b2`.
- Image verticale, portrait stylisé en buste sur fond jaune saturé.
- Cette analyse porte sur la projection visible. Elle ne prétend pas identifier le procédé de création ni reconstruire avec certitude la scène 3D originale.

Le fichier est rangé dans `references/hair/`, mais son contenu est une scène complète : personnage, chevelure, lunettes, bijoux, équipement, marques corporelles, éclairage et fond.

## 2. Lecture globale de la silhouette

La composition se lit en trois grandes masses superposées :

1. **Masse supérieure sombre et organique** : chevelure large, haute, irrégulière, découpée par des mèches et filaments. Elle contraste fortement avec le fond jaune et encadre le visage.
2. **Noyau facial clair et compact** : visage, oreilles partiellement visibles et lunettes aux verres jaune-vert. Cette zone concentre les détails les plus lisibles et la focalisation du regard.
3. **Masse inférieure sombre et structurée** : cou, harnais / équipement noir, bretelles, sangles, boucles et panneaux. Elle oppose aux courbes capillaires une construction de lignes, angles, rectangles et pièces mécaniques.

Le fond jaune agit comme une quatrième masse, non comme un simple vide : il dessine les contre-formes autour des cheveux et des épaules, sépare les contours sombres et augmente la lisibilité de la silhouette.

### Relations de forme
- La chevelure forme un contour irrégulier et poreux ; ses mèches isolées créent des ouvertures et des pointes.
- Le visage est une forme claire plus régulière, contenue dans l'ouverture capillaire.
- Les lunettes introduisent deux grands disques / ellipses colorés dans la zone faciale.
- Le harnais crée des diagonales et des cadres rigides qui stabilisent la partie inférieure.
- Les épaules et le haut du torse élargissent la base de la composition.
- Les bretelles et sangles relient les épaules au centre du torse, donnant une structure directionnelle.

La silhouette est riche parce que les familles de formes se différencient : courbes capillaires, volumes organiques du visage et du corps, ellipses optiques, diagonales textiles et détails mécaniques. Les formes ne sont pas toutes de même densité ni de même contraste.

## 3. Inventaire des systèmes observables

- **Personnage** : tête, visage, oreilles, cou, épaules, haut du torse et peau.
- **Chevelure** : couronne volumineuse, masses latérales, mèches frontales, mèches libres, filaments. Fiche : `hair-reference-atlas/53.md`.
- **Lunettes** : monture circulaire ou légèrement elliptique, pont, branches, verres fortement teintés et inscriptions visibles sur les verres.
- **Yeux** : deux yeux visibles derrière les verres, avec iris bruns, pupilles sombres, cils et reflets.
- **Bijoux** : petites boucles d'oreilles et long pendant métallique visible du côté droit de l'image.
- **Équipement vestimentaire** : haut noir sans manches ou à larges emmanchures, bretelles, harnais, sangles, boucles, attaches, panneaux et pièces rigides.
- **Marques corporelles / inscriptions** : marquage typographique sombre au cou et éléments graphiques sur le haut du torse.
- **Éclairage / rendu** : reflets froids sur les cheveux et l'équipement, lumière claire sur le visage et les épaules, ombres localisées.
- **Fond** : jaune uni ou quasi uni, sans décor spatial identifiable.

## 4. Hiérarchie de lecture

**Foyer primaire :** visage et lunettes. Les verres colorés attirent l'œil par leur grande surface saturée ; les yeux restent visibles à travers eux.

**Foyer secondaire :** chevelure. Son contour riche et sa valeur très sombre encadrent le visage et donnent l'identité de la silhouette.

**Foyer tertiaire :** équipement noir. Les sangles, boucles et pièces rectangulaires organisent le buste et apportent une densité technique.

**Accents ponctuels :** boucles d'oreilles, pendant, marquages du cou et du torse, petits composants métalliques et détails colorés sur une pièce de poitrine.

Cette hiérarchie est une lecture de la distribution visuelle, pas une intention d'auteur prouvée.

## 5. Graphe des entités et relations

Conserver les systèmes comme entités distinctes :

- Personnage ↔ chevelure : attache capillaire au cuir chevelu ; racines non visibles.
- Chevelure ↔ lunettes : proximité et occlusions locales possibles près des tempes et des branches ; ne pas fusionner les géométries.
- Lunettes ↔ visage : relation de port / appui sur le nez et les oreilles, suggérée par la pose ; contacts exacts à reconstruire.
- Yeux ↔ verres : les yeux sont vus à travers les verres ; appliquer transmission, teinte et éventuels reflets sans perdre la lisibilité des pupilles.
- Boucle d'oreille ↔ oreille : relation de port plausible ; attache exacte partiellement masquée.
- Pendant ↔ bijou : sous-éléments d'un même objet ou assemblage, à maintenir identifiables.
- Équipement ↔ torse / épaules : relation de port, avec bretelles et sangles qui semblent passer sur le corps.
- Boucles / attaches ↔ sangles : relations mécaniques locales plausibles, mais la fonction précise de chaque pièce n'est pas démontrée.
- Inscriptions ↔ peau / image : marquages visuels superposés ; leur statut de tatouage, transfert, maquillage ou overlay n'est pas certain.
- Éclairage ↔ toutes les surfaces : contribution aux ombres et reflets, distincte des couleurs de base.

**Règle :** une proximité en projection ne suffit pas à établir une fixation. Les relations doivent porter un type explicite : attached-to, worn-by, contact, occludes, in-front-of, behind, casts-shadow-on, reflects, overlaps ou near.

## 6. Relations de profondeur et occlusions

- Cheveux devant / derrière certaines portions des oreilles, branches de lunettes, cou et équipement, selon la mèche.
- Monture et verres devant les yeux ; les yeux demeurent perceptibles à travers la transmission colorée.
- Pendant devant la région latérale du cou.
- Bretelles devant les épaules et le haut du torse.
- Sangles transversales devant les panneaux principaux de l'équipement.
- Boucles et pièces rigides au-dessus des sangles auxquelles elles semblent associées.
- Cheveux, visage, cou et équipement doivent être composités avec des masques locaux : aucun tri global par objet ne suffit.

## 7. Contraste, palette et équilibre

- Fond jaune saturé et lumineux.
- Chevelure et équipement très sombres, proches du noir avec reflets froids.
- Peau claire, avec ombres et accents rosés.
- Verres jaune-vert / vert avec variations de teinte et reflets.
- Métaux argentés ou gris froids sur les bijoux et pièces mécaniques.
- Petites touches de couleur sur une pièce de poitrine.

L'équilibre repose sur la répétition de deux grandes valeurs sombres — cheveux en haut, équipement en bas — séparées par la zone claire du visage et du cou. Le fond jaune sert de contre-forme et évite que les masses noires se confondent avec le bord du cadre.

## 8. Exigences de reconstruction

- Construire la silhouette globale avant les détails : enveloppe capillaire, visage, épaules, buste, équipement.
- Définir les grands axes et diagonales du harnais avant les boucles et coutures.
- Conserver des identités et graphes séparés pour cheveux, lunettes, bijoux, peau, équipement et inscriptions.
- Gérer les occlusions localement et continûment.
- Séparer géométrie, matériau, éclairage, texture, reflets et graphisme.
- Conserver la lisibilité des yeux derrière les verres teintés.
- Faire suivre les sangles et pièces de l'équipement aux déformations du torse sans pénétration ni flottement.
- Maintenir un budget de détail hiérarchique : grandes masses d'abord, détails secondaires ensuite, micro-marques en dernier.
- Évaluer le rendu à la taille native, en vignette, en niveaux de gris et par passes isolées.

## 9. Inconnus

- Focale, distance caméra, taille physique du personnage et pose 3D exacte.
- Géométrie arrière de la tête et de la chevelure.
- Construction exacte de la monture, des verres et du traitement optique.
- Fonction réelle de l'équipement et mécanisme des attaches.
- Nature exacte des inscriptions corporelles.
- Matériaux physiques, sources lumineuses et procédé de création de l'image.

Aucune fiche ne constitue une preuve d'implémentation de Visual-Engine-OS. Les exigences sont des cas de validation à confronter au code et aux rendus.

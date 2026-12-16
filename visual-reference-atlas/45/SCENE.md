# Référence 45 — décomposition globale de la scène

Source observée : `references/hair/45.jpg` sur `feat/hair-grammar`. Image verticale, portrait illustratif très détaillé. L'analyse porte sur les pixels visibles, pas sur le procédé de fabrication original.

## 1. Inventaire visuel vérifiable

- Un personnage humain stylisé occupe l'axe central : tête, visage, cou, épaules et partie supérieure du torse.
- Chevelure très claire, argentée / blanc perle, longue, abondante, composée de nombreuses mèches fines et de grandes nappes.
- Deux yeux très grands, fortement colorés, avec iris multicolores et reflets intenses.
- Trois oiseaux bleus sont clairement visibles : un oiseau en vol au milieu gauche, un oiseau au premier plan inférieur gauche et un autre au premier plan inférieur droit. Leurs positions et leurs orientations diffèrent.
- Plusieurs fleurs blanches à grands pétales sont visibles en haut à gauche et en haut à droite ; petites fleurs, boutons, feuilles et branches florales occupent aussi les côtés et l'arrière-plan.
- Le personnage porte un vêtement clair à col haut, richement orné de motifs floraux et de formes colorées.
- Un grand ornement floral multicolore est placé au centre du cou / haut de poitrine, avec des éléments allongés qui descendent sur le vêtement.
- Des éléments ressemblant à des boucles ou pendants d'oreilles sont partiellement visibles de chaque côté, mais leurs attaches sont masquées par les cheveux.
- Une inscription / signature blanche avec caractères japonais est superposée dans la partie basse de l'image. Elle appartient à l'image livrée ou à son habillage, pas à l'anatomie ni à l'environnement démontré.

## 2. Composition et hiérarchie

**Observé :**
- Le visage constitue le foyer principal, renforcé par les yeux, le contraste peau / cheveux et l'ouverture visuelle entre les mèches.
- Les oiseaux bleus forment des accents secondaires très contrastés. Celui de gauche pénètre fortement dans le champ du visage et de la chevelure ; les deux oiseaux du bas encadrent le buste.
- Les fleurs blanches et les feuillages encadrent la tête et les épaules, créant un pourtour botanique.
- Le grand ornement du cou forme un axe décoratif descendant, au centre inférieur.
- Les cheveux forment un réseau de lignes longues qui enveloppe le personnage, traverse les plans du vêtement et se prolonge jusqu'aux bords inférieurs.
- Le fond est très chargé et clair ; les contours des cheveux, des fleurs et du vêtement s'y entrecroisent.

**Interprétation prudente :**
- La scène peut être lue comme un portrait entouré d'oiseaux et de fleurs, mais la relation narrative entre personnage, oiseaux et botanique n'est pas démontrable.
- L'image paraît fortement stylisée / illustrée. Elle peut combiner dessin, peinture numérique, rendu et post-traitement ; la seule image ne permet pas d'identifier la chaîne de production.
- Les oiseaux semblent proches du personnage et de la caméra à certains endroits, mais cette proximité ne permet pas d'établir qu'ils sont posés sur lui ou attachés au décor.

## 3. Graphes de scène à conserver séparés

1. **Personnage** : anatomie, peau, visage, yeux, cou, épaules.
2. **Chevelure** : masses, panneaux, mèches, filaments, trajectoires, apparence. Fiche dédiée : `hair-reference-atlas/45.md`.
3. **Oiseaux** : trois sujets distincts, chacun avec anatomie visible, plumage, pose, orientation et profondeur propres.
4. **Botanique** : fleurs, boutons, tiges, feuilles et grappes florales ; ne pas fusionner automatiquement ces éléments avec les oiseaux ou les cheveux.
5. **Vêtement** : col, panneaux textiles, motifs imprimés ou brodés possibles, plis et bordures.
6. **Ornement central** : composition décorative indépendante du vêtement, avec relation de port / fixation à déterminer.
7. **Bijoux latéraux** : objets distincts si confirmés par les détails visibles ; points d'attache masqués.
8. **Éclairage et finition** : ombres, reflets, accents colorés, contours, halos éventuels, texture picturale.
9. **Habillage de l'image** : texte / signature en bas, à traiter comme overlay éditorial.

## 4. Relations inter-systèmes visibles

- Cheveux **occluding** front, sourcils et portions des yeux ; cheveux **overlapping** visage, oreilles, cou et vêtement.
- Cheveux **interleaved_in_front_of / behind** certaines fleurs et oiseaux selon les croisements locaux ; le classement global d'un objet entier serait insuffisant.
- Oiseaux **in_front_of** certaines régions de cheveux, de fleurs ou du vêtement selon leur position projetée ; chaque croisement doit être déterminé localement.
- Fleurs et feuillages **surround** la tête et les épaules ; une attache aux cheveux ou au vêtement n'est pas établie partout.
- Ornement central **positioned_over** le haut du vêtement ; une fixation réelle au col ou au textile reste à vérifier.
- Le vêtement **covers** le torse et entoure la base du cou.
- Le texte de signature **overlays** l'image ; il ne projette pas d'ombre et ne participe pas à la scène représentée.

## 5. Graphe relationnel proposé

Les relations ci-dessus sont des annotations de reconstruction, pas une récupération certaine du graphe original. Utiliser au minimum des relations typées et locales : `parentOf`, `attachedTo`, `wornBy`, `contacts`, `occludes`, `occludedBy`, `inFrontOf`, `behind`, `castsShadowOn`, `reflects`, `surrounds`, `overlaysImage`, `unknown`.

Une relation de profondeur doit pouvoir varier le long d'une mèche, d'une plume ou d'une tige. Ne pas attribuer un unique ordre avant/arrière à toute la chevelure ou à tout un oiseau.

## 6. Ordre de reconstruction proposé

1. Cadrage, résolution, silhouette globale et grands centres visuels.
2. Anatomie du personnage et landmarks du visage.
3. Volumes capillaires principaux et séparation des plans autour du visage.
4. Vêtement et grand ornement central.
5. Trois oiseaux, chacun comme entité indépendante.
6. Grandes masses florales, tiges, feuilles et petites fleurs.
7. Bijoux latéraux après clarification de leurs attaches.
8. Cheveux fins, filaments, plumes et détails de surface.
9. Éclairage, ombres croisées, reflets, couleur et finition picturale.
10. Signature / watermark comme couche d'overlay séparée.

Cet ordre est une stratégie de reconstruction et non une affirmation sur l'ordre de création de l'illustration.

## 7. Inconnus structurants

- Géométrie arrière du crâne, racines cachées et profondeur réelle des cheveux.
- Anatomie non visible des oiseaux, ailes cachées, trajectoires et mouvement.
- Espèces botaniques et ornithologiques exactes.
- Attaches réelles des fleurs, bijoux et ornement central.
- Nature physique des matériaux (plumes, métal, tissu, cheveux) et modèle d'éclairage.
- Caméra, focale, profondeur de champ réelle et éventuel compositing.
- Texte japonais exact si la résolution / stylisation empêche une lecture certaine.

## 8. Validation professionnelle attendue

- Comparaison de silhouette et landmarks à cadrage et résolution identiques.
- Vérification des intersections cheveux / visage / oiseaux / fleurs / vêtement.
- Rendus séparés par graphe, puis rendu composite.
- Masques d'identité par entité et cartes de profondeur / occlusion.
- Éclairage neutre pour distinguer pigment des reflets et accents peints.
- Vues complémentaires pour toute revendication de volume 3D ; les parties cachées restent des choix de reconstruction.
- Validation que l'overlay de signature n'est pas intégré à la géométrie de la scène.

**Limite de preuve :** cette image unique permet une décomposition des formes visibles et de leurs relations projetées. Elle ne permet pas de retrouver de façon univoque la scène 3D, les attaches cachées, les matériaux physiques ou la chaîne de production originale.

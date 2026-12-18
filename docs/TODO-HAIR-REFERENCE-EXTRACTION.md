Ceci est un protocole d'extraction des references et d'utilisation de ses references sur le moteur capillaire
..Le moteur ne devrait pas simplement retenir le contour global de cette coiffure. Il devrait comprendre une hiérarchie comme celle-ci :
## Niveau 1 — Coiffure complète
Silhouette générale, volume, orientation dominante, équilibre, implantation et style.
## Niveau 2 — Régions et masses capillaires
Calotte, frange, couronne, tempes, côtés, nuque, chignon, queue, tresses, etc.
## Niveau 3 — Groupes de mèches
Mèches dominantes, secondaires, mèches de transition, mèches de contour.
## Niveau 4 — Mèches individuelles
Racine, corps, courbure, largeur, épaisseur, torsion, tête, queue et pointe.
## Niveau 5 — Brins et fibres
Texture, finesse, direction locale, reflets, variations de surface et détails.
# IMPORTANT
Cette hiérarchie est essentielle : une mèche ne doit pas être une simple forme indépendante. Elle appartient à un groupe, à une région et à une coiffure.L'objectif est de construire un moteur de compréhension, de reconstruction et de génération capillaire a partir des references.
Il doit transformer une référence en une représentation structurée qui conserve trois choses :
1. Ce qui est visible dans la référence.
2. La structure capillaire qui explique cette apparence.
3. Les paramètres et relations qui permettent de la modifier et de la régénérer.
# 3. Les informations que chaque mèche doit réellement posséder
Je séparerais ses données en plusieurs familles.
## A. Identité et anatomie
- Identifiant unique.
- Type : mèche principale, secondaire, frange, contour, mèche de transition, etc.
- Région d'appartenance.- Parent direct.
- Parents hiérarchiques.- Enfants éventuels.- Racine anatomique.- Point d'émergence.- Corps de la mèche.- Tête ou extrémité initiale.- Queue et pointe terminale.
- Longueur réelle et longueur projetée.
## B. Géométrie et forme
- Position de chaque échantillon X, Y, Z.- Courbe centrale.- Courbes de contour gauche et droite.- Largeur locale.- Épaisseur.- Profil de largeur le long de la mèche.
- Courbure et inflexions.- Ondulation.- Torsion.- Compression et étirement.- Évasement, pincement et effilement.- Orientation de la section transversale.- Volume et décollement par rapport au crâne.
La largeur ne doit surtout pas être une valeur unique : elle doit pouvoir évoluer tout au long de la mèche.
## C. Apparence et matière
- Texture : lisse, ondulée, bouclée, crépue, striée, etc.
- Rugosité apparente.- Anisotropie des reflets.- Couleur à la racine, au milieu et à la pointe.- Dégradés.- Zones lumineuses.- Reflets spéculaires.- Ombres propres.
- Ombres projetées.- Densité des fibres.- Transparence éventuelle.- Réaction à l'éclairage.
Il faut distinguer les caractéristiques intrinsèques de la matière de ce que la lumière de la référence lui fait subir. Sinon, le moteur risque de confondre un reflet avec une couleur permanente.
## D. Relations spatiales et topologiques
C'est l'une des parties les plus importantes de ton idée.

Une mèche doit connaître ses relations avec les autres mèches :
Relation	Signification
Parent direct	: Mèche ou masse dont elle émerge.
Parent hiérarchique	:Ancêtre dans l'organisation de la coiffure.
Enfant direct:	Mèche issue de celle-ci.
Voisin antérieur / postérieur	: Voisin dans un ordre de parcours ou de composition défini.
Voisin médial / latéral	: Position relative vers l'intérieur ou l'extérieur de la tête.
Voisin supérieur / inférieur:	Relation suivant l'axe vertical de la tête.
Voisin bilatéral:	Relation avec une mèche correspondante de l'autre côté.
Voisin direct:	Proximité spatiale immédiate.
Voisin d'occlusion:	Mèche qui passe devant ou derrière elle.
Voisin de continuité:	Mèche avec laquelle elle partage une trajectoire ou une transition.

Attention à une distinction : être voisin spatialement ne signifie pas être parent. Une mèche peut passer devant une autre sans en dépendre. Il faut donc un graphe de relations typées, et non une simple liste de voisins.
## 4. La représentation 3D et les rotations
L'exigence est de maîtriser chaque mèche sur les trois axes est cohérente avec cette architecture.
Il faut cependant distinguer trois repères :
Repère de tête :Position anatomique de la racine et trajectoire de la mèche par rapport au crâne.
Repère local de la mèche: Orientation de sa section, torsion, courbure, largeur et direction propre.
Repère caméra : Projection, perspective, visibilité, raccourcissement, silhouette apparente et occlusion.
Pour chaque mèche, on doit pouvoir contrôler :
- Translation X, Y, Z.
- Rotation X, Y, Z.
- Orientation initiale et orientation finale.
- Rotation relative au parent.
- Transformation locale et transformation globale.
- Projection et perspective.
- Visibilité selon la caméra.
- Profondeur et ordre d'occlusion.
- Anisotropie et orientation de surface.
Pour les rotations de −360° à +360°, il faut conserver les angles demandés, mais aussi utiliser des transformations 3D cohérentes — matrices ou quaternions — pour éviter les problèmes de composition et de singularité des angles d'Euler.

Et surtout, une rotation de tête ne doit pas simplement tourner une image de cheveux : elle doit modifier la projection des mèches selon leur géométrie spatiale.

## 5. Une limite incontournable : une référence 2D ne révèle pas tout
Il y a un point technique que je veux absolument préserver dans la conception.

Une image 2D peut nous donner des informations solides sur :
- les contours visibles ;- les trajectoires projetées ;- les largeurs apparentes ;- les variations de couleur ;- les reflets et ombres visibles ;- certaines relations d'occlusion ;- les structures et répétitions graphiques.
Mais elle ne révèle pas systématiquement :
- la position 3D exacte des racines ;- la profondeur réelle de chaque mèche ;- la face arrière d'une mèche ;- sa section transversale réelle ;- sa trajectoire derrière une autre mèche ;- sa topologie complète.
Le moteur ne doit donc pas inventer ces informations en les présentant comme certaines.
Je recommande trois états pour chaque propriété extraite :
- Observée : directement mesurée dans la référence.
- Déduite : reconstruite à partir de plusieurs indices, avec un niveau de confiance.
- Inconnue : non déterminable avec les références disponibles.
C'est indispensable pour éviter de bâtir une fausse compréhension 3D sur une simple illustration de trois-quarts.
## 6. La véritable séparation architecturale à réaliser
À mon avis, il faut maintenant distinguer quatre systèmes qui ne doivent plus être confondus.
### 6.1 · Extraction
Reference Understanding Engine : Analyse l'image, segmente les structures, identifie les masses, les mèches, leurs formes, leurs propriétés visuelles et les relations observables.
### 6.2 · Reconstruction
Hair Structure Reconstruction Engine : Reconstruit la hiérarchie, les racines, les trajectoires, la topologie, les relations spatiales et la géométrie 3D, avec indication de confiance.
### 6.3 · Génération
Hair Parametric Generation Engine : Modifie les paramètres, génère des variantes, crée de nouvelles mèches et adapte la coiffure à différentes têtes, poses et perspectives.
### 6.4 · Rendu
Hair Rendering Engine : Dessine les masses, les rubans, les mèches, les fibres, les matériaux, les lumières, les ombres et les occlusions.

Le moteur possède déjà plusieurs briques intéressantes de génération et de rendu. Par exemple, LockSpec contient déjà des paramètres 3D de racine, de direction, de longueur, de courbure, de torsion, de largeur et de décollement. lock.ts et paint.ts montrent donc que nous avons des fondations procédurales.
Mais le pont entre l'extraction fidèle et cette représentation procédurale reste incomplet : hybrid.ts indique explicitement que la racine et la profondeur sont encore inconnues.


## Suite — passe 39
Méthode appliquée sur les références 60 et 06 : `HAIR-PASS39-MEASURE.md` (mesures observé / déduit / inconnu, méthodes écartées). Reste : `HAIR-PASS39-REMAINING.md`.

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
B. Géométrie et forme
- Position de chaque échantillon X, Y, Z.- Courbe centrale.- Courbes de contour gauche et droite.- Largeur locale.- Épaisseur.- Profil de largeur le long de la mèche.
- Courbure et inflexions.- Ondulation.- Torsion.- Compression et étirement.- Évasement, pincement et effilement.- Orientation de la section transversale.- Volume et décollement par rapport au crâne.
La largeur ne doit surtout pas être une valeur unique : elle doit pouvoir évoluer tout au long de la mèche.
C. Apparence et matière
- Texture : lisse, ondulée, bouclée, crépue, striée, etc.
- Rugosité apparente.- Anisotropie des reflets.- Couleur à la racine, au milieu et à la pointe.- Dégradés.- Zones lumineuses.- Reflets spéculaires.- Ombres propres.
- Ombres projetées.- Densité des fibres.- Transparence éventuelle.- Réaction à l'éclairage.
Il faut distinguer les caractéristiques intrinsèques de la matière de ce que la lumière de la référence lui fait subir. Sinon, le moteur risque de confondre un reflet avec une couleur permanente.

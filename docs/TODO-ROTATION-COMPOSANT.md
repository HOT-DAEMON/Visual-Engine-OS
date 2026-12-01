# RENFORCEMENT UNIVERSEL DE ROTATION 2D × 3D DE TOUT LE PROJET
Vérifier que chaque instruction demandé dans ce demandé existe d'abord avant d'implémenter pour éviter de dupliquer deux composant qui existe deja
L'objectif principal est de construire un moteur qui puisse prendre un élément dessiné — œil, visage, crâne, cheveux, main, bras, corps, vêtement, arme, objet, décor, etc. et lui faire subir pratiquement n'importe quelle transformation spatiale ou graphique, tout en conservant son identité visuelle.
Le moteur ne doit pas mémoriser des milliers de dessins de poses. Il doit connaître suffisamment bien la structure, la géométrie, les relations, les contraintes et les règles de représentation pour reconstruire le dessin correspondant à une nouvelle situation.
## IMPORTANT 
Pour obtenir une vraie capacité de rotation générale sans redessiner chaque pose, il faut enregistrer une description suffisamment riche des formes, des surfaces, des profondeurs, des articulations et des variantes de vue. Il faut aussi permettre des approximations artistiques contrôlées lorsque l'information n'existe pas.
L'objectif est donc une capacité de génération généralisable, pas une promesse mathématiquement impossible de retrouver une partie invisible à partir d'un dessin frontal seul.
# 1. Les trois mondes que le moteur doit maîtriser
### A. Le monde graphique 2D
Transformations dans le plan de dessin : rotation, miroir, déformation, inclinaison, perspective graphique, déplacement et composition.
### B. Le monde spatial 3D
Position et orientation dans l'espace, rotations XYZ, articulations, profondeur, perspective, projection et occultation.
### C. Le monde artistique
Déformations stylisées, perspectives exagérées, raccourcis anatomiques, smear frames, expressions, poses dynamiques et conventions de l'animation japonaise.
## IMPORTANT
Ces trois mondes doivent communiquer, mais ne doivent pas être confondus.
Par exemple (ceci est un exemple parmis tant d'autres) , une tête peut avoir :
- une rotation spatiale de 35° autour de l'axe vertical ;- une inclinaison de 12° autour de l'axe horizontal ;- un roulis de 8° ;- une déformation graphique qui agrandit légèrement l'œil proche ;- un ajustement artistique de la mâchoire pour préserver la lisibilité.
Le moteur doit comprendre chacune de ces opérations comme une information indépendante.
# 2. Le vocabulaire complet des rotations 2D
La 2D n'est pas simplement une image que l'on fait pivoter. Le moteur doit connaître plusieurs familles de transformations.
## 2.1 Rotation plane classique (vérifiez que cette fonctionnalité n'est pas deja implementé de facon explicitte)
Chaque élément ou composant du moteur doit pouvoir tourner autour :
- de son centre géométrique ;- de son centre anatomique ;- d'un point d'articulation ;- d'un point arbitraire défini par l'artiste ;- d'un pivot hérité de son parent.
### Voici les Données indispensables :
Donnée	Fonction
Donnée pivot.x/y -	Fonction: Centre de rotation
Donnée angleDeg -	Fonction : Angle de rotation
Donnée direction- Fonction : Sens horaire ou antihoraire
Donnée origin -	Fonction: Repère d'origine
Donnée inheritTransform -	Fonction : Héritage du parent
Donnée transformOrder -	Fonction: Ordre des transformations
Il faut notamment distinguer la rotation d'un œil autour de son centre de la rotation de tout l'œil autour de l'orbite.
## 2.2 Rotation autour d'un point quelconque
Une rotation plane ne doit jamais être limitée au centre de l'objet/composant.
Pour un point P, un pivot C et un angle θ :
P'=C+R(θ)(P-C)
Le moteur doit connaître :
- le pivot ;- la distance au pivot ;- l'angle ;- la position résultante ;- les limites de déplacement ;
- les relations avec les éléments voisins (inférieur, supérieur, intérieur, supérieur, latéral, médial,antérieur, postérieux).
Exemples parmi tant d'autres qui doivent être maitriser par le moteur en place:
- une main qui tourne autour du poignet ;- une mâchoire qui pivote autour de l'articulation ;- un avant-bras qui tourne autour du coude ;
- une mèche de cheveux qui s'enroule autour de son point d'attache.
## 2.3 Rotation autour d'un centre mobile
Le pivot peut changer pendant l'animation.
Exemples :
- une tête qui tourne pendant qu'elle s'incline ;- une mâchoire qui s'ouvre pendant que la tête tourne ;- un personnage qui tourne sur lui-même en avançant ;- une caméra qui suit un objet en mouvement.
Données à connaître (les tests doivent prouvé chaqu'une de ses données visuellement mais varié leurs valeurs pour voir visuellement les cohérances sans perdre leur fonction de base:
- position du pivot dans le temps ;- trajectoire du pivot ;- vitesse ;- accélération ;- orientation instantanée ;- éventuelle contrainte anatomique.
## 2.4 Inclinaison et cisaillement 2D
Le moteur doit différencier :
- skewX : inclinaison horizontale ;- skewY : inclinaison verticale ;- cisaillement combiné ;- inclinaison locale ;- inclinaison perspective.
Ce sont des opérations particulièrement utiles pour les effets graphiques d'anime, les cheveux emportés par le vent, les expressions et les dessins dynamiques.
Attention : un cisaillement n'est pas une rotation spatiale. Il doit rester une opération graphique distincte.
## 2.5 Mise à l'échelle orientée
Il faut pouvoir agrandir ou réduire un composant atomique:
- uniformément ;- horizontalement ;- verticalement ;- autour d'un pivot ;- dans un repère local tourné ;- selon la perspective.
Exemples parmi tant d'autre:
- un œil proche paraît plus grand ;- un bras qui vient vers la caméra devient visuellement plus large ;- une bouche s'étire pendant une expression ;- un visage devient plus étroit dans une vue de profil.

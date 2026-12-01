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
## 2.6 Réflexion et symétrie
Le moteur doit connaître :
- miroir horizontal ;- miroir vertical ;- symétrie par rapport à une droite quelconque ;- symétrie autour d'un axe anatomique ;- réflexion locale d'un composant ;- symétrie avec asymétrie contrôlée.
Une réflexion n'est pas une rotation à 180° : elle inverse l'orientation et peut modifier la chiralité.
Cela compte pour les yeux, les oreilles, les mains, les sourcils, les mèches et les détails asymétriques.
## 2.7 Déformations 2D non rigides
Le moteur doit connaître :
- translation de points de contrôle ;- courbes de Bézier ;- déformation par grille ;- déformation par maillage 2D ;- déformation par cage ;- déformation par squelette 2D ;- déformation par champs de déplacement ;- déformation locale autour d'un point ;- déformation suivant une trajectoire ;- déformation par pression ou étirement.
Ces mécanismes sont essentiels pour ne pas réduire l'animation à des objets rigides.
## 2.8 Transformations projectives 2D
Le moteur doit également maîtriser les transformations de perspective appliquées à une représentation plane :
- homographie ;- perspective à un point de fuite ;- perspective à deux points ;- perspective à trois points ;- déformation d'un plan ;- convergence des lignes ;
- projection d'un dessin sur un plan incliné.
Cela permet notamment de dessiner une feuille, une affiche, une porte, un livre, un panneau ou un objet plat sous différents angles.
Règle fondamentale : la transformation 2D doit être un outil autonome, même lorsqu'une transformation 3D est disponible.
# 3. Les rotations spatiales 3D
C'est le cœur géométrique du système.
## 3.1 Les trois axes fondamentaux
Il faut fixer une convention unique dans tout le moteur.
Je recommande, sous réserve de vérifier la convention existante du projet :
Axe	Direction  ↔	Rotation usuelle
Axe	Direction (X	Gauche) ↔ Rotation usuelle (droite	Pitch / tangage)
Axe	Direction (Y	Bas) ↔  Rotation usuelle (haut	Yaw / lacet)
Axe	Direction (Z	Avant) ↔ Rotation usuelle (arrière	Roll / roulis)

Il faut toutefois documenter les sens positifs, la direction de profondeur, la main du repère et la convention des angles. Les noms yaw/pitch/roll ne suffisent pas à eux seuls à définir une convention universelle.
## 3.2 Rotation X — tangage
Une tête peut :
- regarder vers le haut ;- regarder vers le bas ;- s'incliner vers l'avant ;- s'incliner vers l'arrière ;- effectuer une rotation partielle ;- combiner cette rotation avec yaw et roll.
Le moteur doit savoir ce qui se passe à chaque région :
- front ;- orbites ;- nez ;- pommettes ;- mâchoire ;- menton ;- oreilles ;- nuque ;- cheveux.
Une rotation de tête n'est pas une rotation de caméra.
Ceci est valable pour tous les autres composants et composant atomique qui existe deja et qui potentiellement existeront dans le futur..
## 3.3 Rotation Y — lacet
Vues à prendre en charge :
- face ;- trois-quarts léger ;- trois-quarts ;- trois-quarts prononcé ;- profil ;- arrière trois-quarts ;- arrière ;- angles intermédiaires continus.
Le moteur doit savoir :
- quelle partie devient proche ;- quelle partie devient éloignée ;- comment la largeur apparente évolue ;- quand un œil devient masqué ;- comment le nez traverse le contour facial ;- comment l'oreille proche et l'oreille éloignée se comportent ;- comment les cheveux changent de contour.
Il ne faut pas enregistrer seulement « profil ». Il faut un système continu entre les angles.
## 3.4 Rotation Z — roulis
Exemples :
- tête penchée sur l'épaule ;- personnage qui tombe ;- personnage allongé ;- caméra inclinée ;- vue oblique ;- corps qui tourne sur lui-même.
Le roulis doit être disponible pour chaque élément, pas uniquement pour la tête entière.
## 3.5 Rotations combinées
Le moteur doit accepter toutes les combinaisons :
X	= 0° - Y = 45°- Z	= 0°	: Trois-quarts
X	= 20° - Y = 45°- Z	= 0°	:Trois-quarts vers le haut
X	= −20° - Y = 45°- Z	= 0°	:Trois-quarts vers le bas
X	= 0° - Y = 	45° - Z	= 20° :	Trois-quarts incliné
X	= 20° - Y = 45° - Z	= 20° :	Trois rotations combinées
X	= −30° - Y = −60° - Z	= 45° :	Pose oblique complexe
### TRES IMPORTANT
Le moteur doit pouvoir prouver a travers les tests toutes les combinaisons par incrémentation et décrémentation des valeurs des différents axes (X, Y, Z) pour prouver visuellement au pixel qu'il maitrise a l'extreme toutes ses combinaisons tout en gardant l'identité visuellement du composants qui utilise la rotation combinée..
Mais il y a une subtilité essentielle : les rotations ne commutent pas.
Le moteur doit donc savoir si une rotation est :
- intrinsèque : autour des axes locaux de l'objet ;- extrinsèque : autour des axes du monde ;- relative au parent ;- relative à la caméra.
Il faut définir un ordre explicite et ne jamais laisser cet ordre varier selon le module.
## 3.6 Les méthodes mathématiques à maîtriser
Le moteur ne doit pas utiliser les angles d'Euler pour tout.

Représentation	Euler XYZ - Utilité:	Paramétrage lisible, édition humaine
Représentation	Axe-angle - Utilité:	Rotation autour d'un axe quelconque
Représentation	Quaternion - Utilité: Interpolation et composition stables
Représentation	Matrice 3×3 - Utilité:	Rotation seule
Représentation	Matrice 4×4 - Utilité	:Translation, rotation, échelle
Représentation	Matrice de transformation - Utilité:	Hiérarchie parent-enfant

Ceci est une Recommandation, si tu as mieux a proposer, tu as la liberté de le faire :
- L'interface artistique peut exposer des angles XYZ.
- Le moteur interne peut composer les rotations avec des quaternions ou matrices.
- Les transformations doivent être convertibles et vérifiables.
- L'interpolation doit éviter les retournements inattendus.
Il faut aussi traiter le gimbal lock, les rotations équivalentes et la normalisation des quaternions.
## 4. Le moteur doit connaître les repères spatiaux
Une erreur architecturale serait de stocker toutes les rotations dans un seul repère global.
Un œil, une tête, une main et une caméra n'ont pas le même repère.
### 4.1 Les repères indispensables
Repère	local	: représente la Position propre de l'élément
Repère	parent:	représente la Position par rapport à son parent
Repère	anatomical:	représente le Repère anatomique
Repère	world:	représente le Repère global de la scène
Repère	camera:	représente le Repère de la caméra
Repère	screen:	représente le Repère de l'écran
Repère	image:	représente le Repère du dessin final
Repère	surface:	représente le Repère tangent à une surface
Repère	joint:	représente le Repère d'une articulation
Repère	motion:	représente le Repère d'une trajectoire

Exemple :
Un œil est attaché à une orbite. L'orbite appartient au crâne. Le crâne appartient à la tête. La tête appartient au corps.
Si le corps tourne, la tête suit. Si la tête tourne, l'orbite suit. Mais l'œil peut également tourner indépendamment dans son orbite.
Il faut donc une véritable hiérarchie de transformations pour chaque composant.

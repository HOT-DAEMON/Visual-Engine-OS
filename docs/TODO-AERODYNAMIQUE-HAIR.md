Ton objectif construire une véritable matrice expérimentale des interactions aérodynamiques et physiques des cheveux. Ce document aide a combiner le vent en detail avec chaque angle de rotation

Il ne faut pas simplement tester « vent + rotation ». Il faut explorer systématiquement les directions, les intensités, les changements de direction, les accélérations et les combinaisons de forces.

L'objectif est de savoir comment chaque type de chevelure réagit dans chaque situation, et de pouvoir reproduire exactement une expérience.

Je propose de structurer cela en plusieurs dimensions indépendantes.
# 1. Taxonomie complète du vent
Il faut séparer trois notions qui sont actuellement mélangées dans ta liste :
1. La direction du vent;2. La nature spatiale du vent;3. Son intensité.
Un vent latéral n'est pas une direction unique : il peut venir de gauche ou de droite, être faible ou extrême, uniforme ou turbulent.
## A. Directions du vent
Je propose un système de 26 directions de référence, correspondant aux directions principales, diagonales et tridimensionnelles.
Axe : X - Directions:	Gauche, droite
Axe : Y - Directions:	Haut, bas
Axe : Z - Directions:	Avant, arrière
Axe : XY - Directions: 4 diagonales
Axe : XZ - Directions: 4 diagonales
Axe : YZ - Directions: 4 diagonales
Axe : XYZ - Directions:	8 diagonales spatiales
Cela donne : 6+12+8=26
Attention : les directions diagonales doivent être normalisées pour que leur intensité soit comparable à celle des directions principales.

Par exemple : vec W = \frac{1}{\sqrt{2}}(1,1,0)
représente une direction diagonale XY.
Pour les huit diagonales XYZ :vec W = frac{1}{sqrt{3}}(pm1,\pm1,\pm1)
Cette convention permettra de tester les directions sans introduire de biais artificiel.
## B. Nature du vent
Je recommande les familles suivantes :
01. Vent uniforme :Même direction et même intensité dans tout l'espace. C'est le test fondamental.
02. Vent latéral : Déplacement latéral des mèches, avec asymétrie gauche/droite.
03. Vent frontal et arrière : Influence sur la profondeur, le volume et la séparation des masses capillaires.
04. Vent vertical : Ascendant et descendant. Très important pour les pointes et les mèches longues.
05. Vent turbulent : Direction et intensité variables dans l'espace et le temps.
06. Rafale localisée :Une zone précise de la chevelure reçoit une impulsion, tandis que les autres zones sont moins affectées.
07. Vent oscillant :Alterne entre deux directions ou deux intensités selon une fréquence définie.
08. Vent convergent et divergent : Les flux convergent vers une région ou s'en éloignent.

Je rajouterais également un vent en cisaillement : deux régions voisines subissent des vitesses différentes. C'est très intéressant pour observer les déformations différentielles entre mèches.
# 2. Échelle d'intensité : du faible à l'extrême
Il faut éviter de définir les intensités uniquement par des adjectifs.Je recommande une échelle normalisée de 0 à 100, accompagnée d'une accélération physique exprimée en unités cohérentes.
Wind Strength Scale
Une précision importante : cette échelle est un paramètre de contrôle artistique, pas une unité physique.
Le moteur doit aussi pouvoir utiliser des valeurs réelles :vec F_{wind}=frac12\rho C_d A|vec v_{rel}|vec v_{rel}
Cela permet de passer d'un contrôle artistique à une approximation physique de la force aérodynamique.

Il faut aussi tester les transitions :
- 0 → 100 brutalement.
- 100 → 0 brutalement.
- 10 → 80 progressivement.
- 80 → 10 progressivement.
- 100 → -100 avec inversion de direction.
- Pulsations répétées.
- Rafales aléatoires reproductibles.
Les transitions sont aussi importantes que les intensités elles-mêmes.
# 3. Rotation × Vent × Gravité : la matrice centrale
Mais il faut surtout ajouter quatre régimes :
1. Rotation statique : la tête reste dans une orientation donnée.
2. Rotation constante : la tête tourne à vitesse constante.
3. Accélération angulaire : la tête accélère progressivement.
4. Impulsion angulaire : la tête démarre brutalement puis s'arrête.
La quatrième est particulièrement importante pour observer l'inertie des cheveux.
## B. Gravité
Je propose de distinguer deux catégories.
### Gravité physique mondiale
Normalement, elle reste dirigée vers le bas du monde, indépendamment de l'orientation de la tête.
### Gravité expérimentale
On peut modifier sa direction pour tester la robustesse du moteur :
- Haut;- Bas;- Gauche;- Droite;- Avant;- Arrière;- Toutes les diagonales.
Il faut notamment vérifier que la gravité ne change pas de direction lorsque le système capillaire tourne.
Voici les dimensions supplémentaires que je considère indispensables.
## 4.1 Inertie rotationnelle
C'est différent de la simple inertie de translation.Imagine une tête qui effectue une rotation rapide vers la droite, puis s'arrête.
Les racines suivent immédiatement le mouvement de la tête, mais les longueurs des mèches continuent leur déplacement.
Il faut tester :
- Accélération angulaire;- Décélération angulaire;- Inversion angulaire;- Oscillation angulaire;- Rotation continue;- Arrêt soudain.
- Reprise après arrêt.
## 4.2 Vibrations et oscillations
Une chevelure peut subir des vibrations de faible amplitude et de haute fréquence.
Exemples :
- Vibrations verticales;- Vibrations horizontales;- Oscillations diagonales;- Vibrations combinées XYZ;- Oscillations amorties;- Résonance des mèches.
Il faut pouvoir modifier la fréquence, l'amplitude et l'amortissement indépendamment.
## 4.3 Effets inertiels liés au référentiel
Il y a ici une subtilité physique importante.
Si tu simules les cheveux dans le référentiel mondial, les accélérations de la tête et les contraintes de racine produisent naturellement une grande partie des effets inertiels.
Si tu simules dans un référentiel attaché à la tête, tu dois intégrer les termes inertiels correspondants, notamment :
- Accélération de translation du support;- Accélération angulaire;- Accélération centrifuge;- Accélération de Coriolis;- Effets liés à la variation de vitesse angulaire.
Il ne faut surtout pas appliquer ces effets deux fois.
Je recommande un solveur en coordonnées mondiales pour commencer, avec les racines imposées par la transformation de la tête.
## 4.4 Interactions entre les masses capillaires
C'est un point souvent négligé.Toutes les mèches ne doivent pas réagir indépendamment.
Il faut tester :
- Une masse qui pousse une autre masse;- Deux nappes qui se séparent;- Deux nappes qui se rejoignent:- Une mèche qui passe devant une autre;- Une mèche qui passe derrière une autre;- Des masses qui se chevauchent;- Une chevelure qui s'enroule partiellement autour d'une autre.
## 4.5 Propriétés mécaniques des cheveux
Je rajouterais un axe expérimental consacré aux matériaux.
Propriété	Comportements
Raideur	Très rigide → très souple
Masse	Très légère → très lourde
Densité	Faible → élevée
Amortissement	Faible → élevé
Flexibilité	Faible → élevée
Élasticité	Faible → élevée
Torsion	Résistance faible → forte
Frottement	Faible → élevé
Cela permettra de faire varier le comportement physique sans changer la géométrie initiale.

Une mèche courte et rigide doit avoir une réponse différente d'une longue mèche souple.
## 4.6 Interactions avec l'environnement
À ajouter également :
- Collision avec le crâne.
- Collision avec le visage.
- Collision avec le cou.
- Collision avec les épaules.
- Collision avec les vêtements.
- Collision avec les accessoires.
- Auto-collision.
- Contact entre mèches.
- Frottement contre les surfaces.
- Enroulement et désenroulement.
8. Mes recommandations finales : trois dimensions supplémentaires
En plus de tout ce qui précède, je retiendrais trois exigences transversales.
1. La reproductibilité
Deux exécutions avec la même géométrie, les mêmes forces, les mêmes paramètres et le même seed doivent produire les mêmes résultats, à tolérance numérique définie.
2. La stabilité numérique
Le moteur doit résister aux forces extrêmes sans produire :
- NaN.
- Infini.
- Explosion des segments.
- Perte des racines.
- Déformations incontrôlées.
- Oscillations numériques artificielles.
3. La cohérence artistique
Une simulation physiquement stable peut produire une coiffure visuellement mauvaise.
Il faut donc mesurer aussi :
- Préservation de la silhouette.
- Préservation des masses.
- Lisibilité des mèches.
- Absence de croisements disgracieux.
- Conservation de l'identité de la coiffure.

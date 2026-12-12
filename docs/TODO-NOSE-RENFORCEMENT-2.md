La partie de Diversité morphologique et liberté de génération est réellement implémenté.Il reste néanmoins à vérifier que les différences statistiques produisent toujours des différences artistiques convaincantes.les documents du nez précisent que plusieurs limites sont des conventions artistiques, pas des mesures anatomiques validées sur des sujets réels.
Au niveau de l'Éclairage et rendu sculpté, le rendu sculpted n'est pas activé par défaut. Le générateur historique conserve donc son ancien comportement.Au niveau de la Construction tridimensionnelle, Le principe architectural est bon : les régions 3D lisent les données morphologiques du nez 2D, plutôt que de créer une morphologie totalement indépendante.mais ce n'est pas encore un nez 3D anatomiquement complet.
# 2. Ce qui manque concrètement dans le moteur de nez
Voici maintenant les problèmes que je considère prioritaires.
## 2.1. Les narines ne sont pas de véritables cavités 3D
C'est l'une des limites les plus importantes.Le document NOSE-3D-REGIONS.md le reconnaît explicitement :Les narines sont encore peintes dans une texture. Elles ne sont pas creusées dans le volume.
Il manque donc :
- Une véritable profondeur de cavité;- Une paroi interne;- Une ouverture géométrique;- Une transition entre peau extérieure et intérieur de la narine;- Une séparation anatomique entre les deux ouvertures;- Une représentation du septum;- Une relation géométrique avec la columelle.
Pourquoi est-ce important ?
Parce que lorsque la caméra passe sous le nez, une narine peinte ne se comporte pas comme une véritable ouverture.Il faut pouvoir produire des nez dont les narines ont différentes formes et profondeurs sans simplement modifier leur couleur.
Travail nécessaire : développer un système de cavités nasales géométriques, avec ouverture, profondeur, parois et occultation.
## 2.2. La columelle n'est pas un élément 3D autonome
Elle existe dans la grammaire et contribue à la partie inférieure du volume dorsal.Mais elle ne possède pas encore son propre modelage anatomique indépendant.
Il manque notamment :- Sa largeur;- Son épaisseur;- Sa projection;- Sa courbure;- Son raccord avec le septum;- Sa transition avec les deux ailes;- Ses variations asymétriques;- Son comportement en vue inférieure et latérale.
La columelle doit devenir une région géométrique identifiable, pas simplement une terminaison de la bosse dorsale.

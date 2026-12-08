Problème A — Les distributions sont essentiellement indépendantes.
Le moteur tire séparément la largeur, la projection, la pointe, les ailes et les narines.
Il ne démontre pas qu'il connaît les relations morphologiques entre ces paramètres.

Par exemple, deux nez peuvent recevoir :
- Une pointe très étroite.
- Des ailes très larges.
- Une base très étroite.
- Des narines très volumineuses.
Les contraintes empêchent certaines incohérences, mais elles ne constituent pas un modèle de corrélations anatomiques.

Il manque donc une couche de cohérence morphologique entre les paramètres.

Problème B — Les plages sont relativement concentrées.

Le générateur évite volontairement les extrêmes. C'est raisonnable pour produire des visages ordinaires, mais insuffisant pour représenter une diversité morphologique étendue.

Les valeurs générées n'explorent pas uniformément les bornes du schéma.

Problème C — La diversité des formes est trop dépendante des paramètres continus.

Le générateur possède quatre profils de dorsum, mais il n'a pas encore un système de familles morphologiques complètes qui coordonne simultanément les différentes régions du nez.

Problème D — Les nouveaux axes structurels ne sont pas tous activés dans le générateur anatomique principal.

drawStructure() ajoute des variations pour les parois, les dômes, les sillons, la base, la columelle et le philtrum.

Mais ce tirage est conditionné par options.structure.

Autrement dit, il faut distinguer :
- Le générateur anatomique de base.
- Le générateur structurel optionnel.
- Les archétypes nasaux optionnels.
Ces trois mécanismes ne doivent pas être confondus.
2.3 Le point le plus important : le générateur ne possède pas encore une véritable grammaire des nez
Je distingue trois niveaux de génération :
Niveau 1 — Variation paramétrique
Présent

Modifier largeur, hauteur, courbure, projection, rondeur, évasement, etc.
Niveau 2 — Familles morphologiques
Partiel

Construire des familles complètes avec des relations cohérentes entre racine, dorsum, pointe, ailes et base.
Niveau 3 — Génération morphologique conditionnelle
À développer

Générer des nez dont les caractéristiques sont coordonnées par une morphologie globale, puis introduire des variations individuelles, des asymétries et des particularités locales.
Le troisième niveau est essentiel.

Un nez large n'est pas simplement un nez étroit dont on augmente nose.width. Sa base, ses ailes, ses dômes, ses parois et son rapport de projection doivent pouvoir évoluer de manière cohérente.

Le moteur doit donc apprendre à composer des morphologies, pas simplement à tirer des nombres.

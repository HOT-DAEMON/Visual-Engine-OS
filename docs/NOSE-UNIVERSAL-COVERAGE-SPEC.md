# Spécification de couverture universelle — moteur de nez

- **Statut :** spécification de référence / travail de conception, pas déclaration de complétude.
- **Branche auditée :** `feat/hair-grammar`
- **Référence de branche consultée :** `6fbabdaf8dadd378fccf63d6e566c7339ae2b10a` (21 déc. 2026).
- **Périmètre cible :** nez humain, de la variation anatomique plausible aux déformations et stylisations graphiques extrêmes. Les nez animaux, extraterrestres, mécaniques ou hybrides doivent être ajoutés par des profils d'espèce / de construction compatibles avec la même grammaire, et non être présentés comme déjà couverts.
- **Règle absolue :** aucun élément ci-dessous n'est considéré comme implémenté parce qu'il figure dans cette spécification. Les statuts décrivent les preuves documentées dans le dépôt à la date de référence.

## 0. Objectif, vocabulaire et critères de vérité

Le moteur ne doit pas être une collection de générateurs « nez aquilin », « nez épaté », etc. Il doit composer un nez à partir d'un modèle structurel commun, de paramètres atomiques, de relations, de contraintes et d'un système de représentation indépendant.

L'universalité visée n'est pas « toutes les formes nommées dans une liste ». Elle est la capacité de composer, dans un domaine déclaré, des formes inédites et cohérentes, y compris des combinaisons qui n'ont pas servi à développer le moteur.

### 0.1 Définitions

- **Composant anatomique :** structure ou tissu ayant une identité, une fonction géométrique et des attaches.
- **Primitive géométrique :** outil de construction (courbe, surface, champ de distance, section, volume, ouverture, coque, etc.). Ce n'est pas une anatomie.
- **Paramètre atomique :** variable indépendante qui décrit une propriété mesurable et possède un domaine, une sémantique et des consommateurs identifiables.
- **Relation :** dépendance, attache, continuité, contrainte, influence ou occlusion entre deux composants ou paramètres.
- **Morphologie :** état composé de plusieurs paramètres. Une famille morphologique est un profil de valeurs/corrélations, pas un moteur distinct.
- **Style :** transformation de la géométrie et de ses attributs en langage graphique. Il ne doit pas falsifier la géométrie source.
- **Preuve géométrique :** mesure sur maillage, surface, topologie, distances ou contraintes.
- **Preuve visuelle :** rendu comparatif permettant de constater que la propriété est effectivement perceptible et correctement traduite.
- **Preuve de généralisation :** validation sur des combinaisons, graines, têtes, vues et styles non utilisés pour calibrer la fonctionnalité.

### 0.2 Statuts normalisés

Chaque exigence de cette spécification doit être étiquetée :
- **Présent et prouvé** : code identifié + test reproductible + preuve appropriée.
- **Présent, preuve partielle** : code identifié, mais couverture ou validation incomplète.
- **Présent, non prouvé visuellement** : paramètre ou fonction câblé sans preuve perceptible suffisante.
- **Absent** : aucune implémentation identifiée.
- **Inconnu / à tracer** : le consommateur réel ou le chemin d'exécution n'a pas encore été établi.
- **Hors périmètre explicite** : capacité volontairement exclue, avec raison et extension prévue.

Une documentation, une interface TypeScript, un champ Zod ou un test d'exécution isolé ne suffisent jamais à classer une propriété « présente et prouvée ».

## 1. Contrat général du moteur

Le moteur doit accepter une description de forme et produire une construction anatomique cohérente, indépendante de la caméra et du style.

### 1.1 Entrées logiques

1. Repère et échelle de la tête hôte.
2. Repères anatomiques du visage : nasion, glabelle, canthi internes, plan facial, sous-nasale, base, lèvre supérieure, joues.
3. Profil morphologique de base (largeur, longueur, projection, volume des tissus, proportions).
4. Paramètres atomiques locaux.
5. Asymétries gauche/droite.
6. Déformations et particularités.
7. Profil anatomique (humain par défaut ; extensions déclarées pour espèces / créatures).
8. Profil de style, séparé des paramètres anatomiques.
9. Caméra, éclairage et matériau, qui ne doivent pas muter la géométrie anatomique.

### 1.2 Sorties

- Graphe anatomique résolu et traçable.
- Géométrie 3D continue et topologiquement valide.
- Repères, surfaces, cavités, ouvertures et volumes par composant.
- Silhouettes et projections calculées depuis le même modèle.
- Attributs de matière / surface séparés de la forme.
- Explications des contraintes appliquées : valeur demandée, valeur effective, règle, motif.
- Diagnostics et métriques de validation.
- Rendu spécifique au style sans perte de l'identité de la géométrie source.

### 1.3 Invariants

- La caméra ne modifie jamais la géométrie.
- Le style ne modifie pas silencieusement les paramètres anatomiques.
- Une propriété gauche/droite doit être indépendante si elle est anatomiquement indépendante.
- Les ouvertures doivent être de vraies ouvertures géométriques quand le mode volumétrique le promet ; une tache peinte ne doit pas être qualifiée de cavité.
- Les surfaces doivent rester continues, orientables et exemptes de trous/non-manifold non intentionnels.
- Toute correction automatique est explicite, journalisée et testable.
- Une même graine + mêmes entrées donnent le même résultat.
- Ajouter un paramètre ou une étape ne doit pas déplacer les flux aléatoires indépendants déjà existants.
- Les chemins `veil`, `sculpted`, régions 3D et volume 3D doivent déclarer leurs différences de couverture ; ils ne doivent pas être confondus.

## 2. Inventaire anatomique de référence

Cet inventaire est le modèle cible. Il distingue les structures anatomiques réelles des abstractions géométriques actuellement utilisées par le dépôt.

### 2.1 Ancrage cranio-facial et racine

1. **Nasion / racine nasale** : position, hauteur, largeur, profondeur, courbure de l'angle naso-frontal.
2. **Glabelle et transition fronto-nasale** : continuité, creux, pente, asymétrie.
3. **Attaches supérieures** : continuité avec les os propres et les processus frontaux des maxillaires.
4. **Transitions orbitaires / naso-jugales** : parois latérales, sillons et raccords aux régions orbitaires.

### 2.2 Charpente ostéo-cartilagineuse

5. **Os propres du nez** : longueur, largeur, épaisseur, pente, convexité, concavité, asymétrie, limites et jonction.
6. **Cartilages latéraux supérieurs** : largeur, longueur, angle, épaisseur, divergence, jonction avec les os et les cartilages inférieurs.
7. **Septum nasal** : partie cartilagineuse et osseuse, épaisseur, hauteur, déviation, courbure, continuité dorsale et caudale.
8. **Cartilages accessoires / sésamoïdes** : présence, taille, position et rôle dans les transitions latérales (niveau de détail activable).
9. **Périchondre / enveloppes de transition** : couche de liaison à représenter si le niveau de réalisme l'exige.

### 2.3 Pointe et complexe alaire

10. **Dômes des cartilages alaires majeurs** : dôme gauche/droit, largeur, hauteur, projection, séparation, orientation, symétrie.
11. **Crus intermédiaires et médiaux** : courbure, longueur, section, continuité vers la columelle.
12. **Crus latéraux** : longueur, largeur, courbure, torsion, orientation, soutien de l'aile.
13. **Lobule / pointe externe** : taille, largeur, hauteur, profondeur, projection, rondeur, angularité, forme, cleft/bifidité, déviation.
14. **Supra-pointe** : volume, inflexion, sillon supra-pointe, transition vers le dorsum.
15. **Sous-pointe / région infratip** : angle lobule-columelle, cuvette, transition et pli.
16. **Ailes alaires** : aile gauche/droite, volume, épaisseur, largeur, hauteur, projection, contour, base d'attache, rotation et déformation.
17. **Lobules alaires fibro-adipeux** : volume, épaisseur, souplesse, continuité avec les crus latéraux et les joues.
18. **Rebord narinaire / alar rim** : arc, épaisseur, hauteur, forme, continuité, éversion/rétraction.
19. **Sillon alaire** : longueur, profondeur, courbure, largeur, départ/arrivée et raccord à la joue.
20. **Pli lobule-aile** : transition et séparation visuelle/structurelle du lobule et de l'aile.

### 2.4 Base, columelle et ouvertures

21. **Base nasale / plancher** : largeur, profondeur, inclinaison, courbure et épaisseur.
22. **Columelle** : largeur, longueur, projection, épaisseur, courbure, orientation et déviation.
23. **Pieds de columelle / crus médiaux** : attaches, écart, épaisseur et asymétrie.
24. **Narines gauche/droite** : contour, taille, hauteur, largeur, forme, axe, inclinaison, ouverture, visibilité, profondeur.
25. **Vestibules narinaires** : entrée, paroi, transition interne, profondeur et continuité.
26. **Plancher / seuil narinaire (sill)** : épaisseur, croissant, continuité et raccord à la columelle.
27. **Parois internes** : épaisseur minimale, courbure, limites et relation avec la cavité.
28. **Cavités** : volume, profondeur, orientation, asymétrie et absence de perforation.
29. **Cloison inter-narinaire** : épaisseur, forme, continuité et séparation des deux cavités.

### 2.5 Enveloppes, tissus mous et surface

30. **Couche fibro-adipeuse profonde** : répartition régionale, épaisseur et influence sur la pointe/ailes.
31. **Tissu sous-cutané** : épaisseur régionale, transitions et enveloppement du cartilage.
32. **Peau** : épaisseur régionale, lissage, tension, porosité/microrelief selon le niveau de détail.
33. **Unités de surface** : pointe, dorsum, ailes, racine, columelle et sillons ; rugosité et réponse lumineuse locales.
34. **Reliefs cutanés** : plis, sillons, bosses, irrégularités, cicatrices et aspérités, sans bruit aléatoire gratuit.

### 2.6 Interfaces avec le visage

35. Front / glabelle.
36. Orbites et canthi internes.
37. Maxillaires et joues.
38. Région naso-jugale.
39. Région nasolabiale et sillons nasogéniens.
40. Philtrum : colonnes, gouttière, largeur, profondeur et raccord à la lèvre.
41. Lèvre supérieure : distance, contact et occlusion.
42. Peau du visage : raccord sans couture, auto-intersection ni différence d'échelle.

**Important :** les composants 30–34 sont des couches tissulaires / apparence, les composants 35–42 sont des interfaces hôtes. Ils ne doivent pas être fusionnés avec la charpente cartilagineuse.

## 3. Catalogue des familles morphologiques

Les familles sont des profils de départ dans un espace de paramètres commun. Elles ne possèdent ni générateur, ni géométrie, ni règles de rendu propres. Chaque profil peut être combiné à des variations locales, une asymétrie et un style.

### 3.1 Familles de référence à couvrir

- Droit / rectiligne.
- Grec / racine haute et ligne dorsale continue.
- Aquilin.
- Busqué / bosse dorsale marquée.
- Concave / ensellé.
- Retroussé.
- Court / bouton.
- Long.
- Large / épaté / base large.
- Étroit / fin.
- Charnu / pointe bulbeuse.
- Tombant.
- Bifide / pointe à deux dômes.
- Dévié en C.
- Dévié en S.
- Cabossé / irrégulier.
- Plat / faible projection.
- Très projeté.
- Pointe carrée, triangulaire, ronde, angulaire ou émoussée.
- Ailes fines, épaisses, hautes, basses, rétractées, éversées ou très évasées.
- Narines rondes, ovales, en goutte, en fente, obliques, verticales, asymétriques ou très peu visibles.

Les catégories peuvent se chevaucher. Un nez peut être long, large, aquilin, charnu et asymétrique simultanément. Le catalogue n'est pas une partition exclusive.

### 3.2 Axes morphologiques continus

Au minimum :
- proportions globales : longueur, largeur, hauteur, profondeur ;
- largeur de racine, dorsum, pointe, base et ailes ;
- courbure dorsale et position de la bosse / du creux ;
- projection dorsale et de pointe ;
- rotation / chute / relèvement de pointe ;
- rondeur, angularité, aplatissement, bifidité ;
- évasement, hauteur, épaisseur et volume alaire ;
- taille, forme, axe, ouverture et visibilité des narines ;
- columelle et septum ;
- irrégularité et déviation ;
- épaisseur tissulaire / cutanée ;
- asymétrie locale indépendante.

Les familles actuelles du dépôt (14 profils dans `src/face/nose/grammar/families.ts`) constituent un premier échantillon, pas une preuve de couverture exhaustive.

## 4. Grammaire géométrique par composant

Chaque composant doit pouvoir être décrit par des fonctions de forme paramétriques, et non uniquement par des valeurs de largeur/hauteur.

### 4.1 Descripteurs géométriques obligatoires

Pour toute structure surfacique ou volumique :
- repère local, origine, axe principal et orientation ;
- dimensions principales et secondaires ;
- courbes de contour / lignes de crête / lignes de creux ;
- section transversale variable le long de l'axe ;
- courbures principales et variation de courbure ;
- épaisseur locale et gradient d'épaisseur ;
- position et continuité des attaches ;
- profondeur et relation à la surface faciale ;
- transitions de départ et d'arrivée ;
- zones de contact, recouvrement et occlusion ;
- côté gauche/droit ;
- tolérances géométriques et limites de déformation.

### 4.2 Primitives minimales

Le moteur doit disposer d'un vocabulaire de construction réutilisable :
1. Courbes 2D/3D contrôlées (Bezier, spline, Catmull-Rom ou équivalent avec continuité maîtrisée).
2. Sections paramétriques variables le long d'un axe.
3. Surfaces balayées / lofts avec contrôle des torsions.
4. Superellipsoïdes et volumes arrondis contrôlés.
5. Champs de distance signée et opérations booléennes robustes.
6. Coques à épaisseur variable.
7. Cavités avec parois et planchers explicites.
8. Congés / blends / transitions G0, G1 et G2 contrôlables.
9. Déformations locales par champs, cages ou coordonnées déformables.
10. Projection et extraction de silhouettes depuis la géométrie source.

Une primitive n'est retenue que si elle apporte une capacité distincte et testable. Les doublons paramétriques doivent être identifiés.

### 4.3 Construction par région

| Région | Géométrie attendue | Contrôles spécifiques |
|---|---|---|
| Racine | volume d'attache au front et aux orbites | hauteur, largeur, profondeur, angle, concavité |
| Os propres | paire de surfaces / volume de dorsum supérieur | longueur, largeur, épaisseur, arête, asymétrie |
| Cartilages latéraux supérieurs | surfaces raccordées aux os et au septum | divergence, épaisseur, angle, largeur |
| Dorsum | axe + sections + surface dorsale | profil, courbure locale, déviation, irrégularité |
| Parois latérales | deux surfaces latérales indépendantes | pente, concavité, épaisseur, raccord orbitaire/joue |
| Pointe | volume lobulaire continu | rx/ry/rz, superellipse, rotation, cleft, projection |
| Dômes | volumes gauche/droite attachés aux crus | séparation, hauteur, rayon, orientation |
| Ailes | volumes avec section et contour par côté | volume, épaisseur, arc, flare, attache |
| Sillon alaire | courbe de creux et champ de profondeur | longueur, profondeur, largeur, profil |
| Base | surface / plancher tridimensionnel | largeur, profondeur, inclinaison, courbure |
| Columelle | structure médiane avec section variable | longueur, épaisseur, courbure, torsion |
| Narines | ouvertures topologiques dans le volume | contour, axe, seuil, parois, profondeur |
| Septum | structure médiane indépendante | épaisseur, déviation, courbure, continuité |
| Tissus | enveloppes et champs d'épaisseur | distribution régionale, fondu, asymétrie |
| Peau | surface finale continue | épaisseur, tension, rugosité et microrelief |

### 4.4 Continuité et transitions

Les jonctions suivantes sont des objets à part entière, pas des effets d'ombre :
- front ↔ racine ↔ os propres ;
- os propres ↔ cartilages latéraux supérieurs ;
- dorsum ↔ supra-pointe ↔ dômes ;
- dômes ↔ lobule ;
- lobule ↔ ailes ;
- lobule ↔ infratip ↔ columelle ;
- crus latéraux ↔ lobules alaires ↔ rebords ;
- ailes ↔ joues ;
- columelle ↔ base ↔ philtrum ;
- septum ↔ dorsum ↔ columelle ;
- cavité ↔ paroi ↔ seuil ↔ rebord narinaire.

Chaque jonction doit déclarer le type de continuité requis (position, tangente, courbure), sa plage de variation et ses règles de dégradation en style simplifié.

## 5. Graphe des relations et dépendances

Le graphe doit être stocké ou généré sous une forme vérifiable. Une simple liste de commentaires n'est pas suffisante.

### 5.1 Nœuds

- structures anatomiques ;
- paramètres atomiques ;
- primitives géométriques ;
- repères / landmarks ;
- contraintes ;
- sorties de silhouette ;
- attributs de matériau ;
- règles de style ;
- vues et métriques.

### 5.2 Types d'arêtes

- `attaches_to` : attache anatomique.
- `continuous_with` : continuité de surface / tissu.
- `contains` : inclusion spatiale.
- `supports` : soutien structurel.
- `deforms` : déformation induite.
- `constrains` : limite admissible.
- `compensates` : compensation d'une autre variable.
- `occludes` : occlusion dépendante de la caméra.
- `contributes_to` : contribution à une silhouette / mesure.
- `shades` : contribution d'apparence uniquement.
- `projects_to` : projection vers une vue.
- `stylizes_to` : traduction graphique.

Chaque arête doit préciser direction, portée, condition d'activation, intensité/plage si pertinente et preuve.

### 5.3 Relations structurantes minimales

- Le nasion ancre le dorsum à la tête ; la glabelle et les orbites déterminent le contexte, sans dicter arbitrairement la forme du nez.
- Le dorsum relie la racine à la supra-pointe et transmet les variations de profil et de déviation.
- Les os et cartilages latéraux supérieurs contribuent différemment au tiers supérieur et moyen.
- Le septum sépare les cavités et soutient la ligne médiane ; sa déviation ne doit pas être confondue avec une simple translation de la columelle.
- Les dômes contribuent à la forme de la pointe ; leur séparation est bornée par le volume lobulaire.
- Les crus latéraux, tissus alaires et ailes déterminent ensemble le contour externe, mais doivent rester réglables séparément.
- Les ailes portent les rebords et contiennent les ouvertures narinaires.
- La narine est une ouverture dans une enveloppe, pas une ellipse sombre posée sur la peau.
- Le plancher, la columelle, le septum et les deux cavités doivent former un système cohérent.
- La pointe, les ailes et la base influencent la silhouette de face, de dessous et de trois-quarts différemment.
- Les tissus mous et la peau enveloppent les structures sans effacer les transitions lorsque leur épaisseur est faible.
- Les interfaces joue/orbite/lèvre doivent suivre la géométrie faciale hôte et la profondeur réelle.

### 5.4 Détection d'orphelins

Pour chaque paramètre : au moins un consommateur géométrique ou visuel, un test de sensibilité, et une preuve d'effet dans les conditions où il est censé être visible. Si le paramètre n'a pas d'effet, il doit être :
- supprimé ;
- fusionné avec un doublon ;
- redéfini ;
- ou explicitement marqué comme réservé / non actif.

Un paramètre purement esthétique ne doit pas être présenté comme anatomique. Un paramètre d'anatomie ne doit pas n'être lu que par le shader si la géométrie est censée changer.

## 6. Registre des paramètres atomiques et consommation

### 6.1 Format obligatoire du registre

Une ligne par paramètre, avec les colonnes :
`id`, `nom`, `définition`, `unité`, `domaine demandé`, `valeur neutre`, `valeur effective`, `structure cible`, `consommateurs directs`, `consommateurs indirects`, `chemins de rendu`, `vues sensibles`, `relations`, `contraintes`, `preuve géométrique`, `preuve pixel`, `statut`, `décision`.

Les plages du schéma sont des limites techniques, pas des plages anatomiquement validées. Le registre doit distinguer domaine autorisé, domaine plausible, domaine stylisé et domaine extrême.

### 6.2 Paramètres existants à inventorier

Le schéma actuel `src/schema/face-nose.ts` expose notamment :
- globaux : `length`, `width`, `nostril`, `bridge` ;
- racine : `root.height`, `root.depth`, `root.width` ;
- dorsum : `dorsum.shape`, `dorsum.width`, `dorsum.curvature`, `dorsum.deviation` ;
- pointe : `tip.width`, `tip.roundness`, `tip.projection`, `tip.rotation`, `tip.alarBlend`, `tip.highlight` ;
- ailes : `alae.thickness`, `alae.volume`, `alae.flare`, `alae.attachment` ;
- narines : `nostrils.shape`, `nostrils.tiltDeg`, `nostrils.asymmetry`, `nostrils.columella`, `nostrils.visibility`, `nostrils.opening`, `nostrils.rim` ;
- raccords : `junction.glabella`, `junction.orbital`, `junction.cheek`, `junction.nasolabial` ;
- régions : `sidewall.*`, `domes.*`, `groove.*`, `base.*`, `columella.*`, `philtrum.*` ;
- morphologie : `morph.bridge.*`, `morph.tip.*`, `morph.alae.*`, `morph.nostril.*`, `morph.columella.*` ;
- volume : `volume.skin`, `volume.depth`, `volume.septum`, `volume.gloss`, `volume.shadow`, `volume.depthSkew`, `volume.columella.thickness`, `volume.vault.bone`, `volume.vault.cartilage`, `volume.alarRim`, `volume.infratip`, `volume.sill`, `volume.material.*`.

Cette liste est un index de départ. Le schéma complet doit être lu automatiquement pour obtenir tous les champs imbriqués, unions, valeurs nullables, valeurs par défaut et domaines. Aucun consommateur n'est présumé à partir du nom.

### 6.3 Familles / axes génératifs existants

Le compositeur actuel utilise quatre facteurs globaux `B` (largeur), `P` (projection), `L` (longueur), `S` (chair), une table `NOSE_AXES`, 14 profils de famille, trois amplitudes (`natural`, `wide`, `extreme`) et des degrés d'asymétrie. Il existe déjà des corrélations et des arbitrages dans `src/face/nose/grammar/compose.ts`.

L'audit doit toutefois vérifier, axe par axe :
- tiré ou non ;
- consommé ou non ;
- consommé dans chaque chemin (`veil`, `sculpted`, régions 3D, volume 3D, profil, relief) ;
- visible dans chaque vue ;
- écrasé par un plancher/plafond ou une contrainte ;
- doublonné par un autre axe ;
- variation de la silhouette, du volume et du rendu ;
- stabilité sur petites et grandes morphologies.

### 6.4 Règle de preuve de sensibilité

Un test de sensibilité unitaire (valeur basse/haute) est nécessaire, mais insuffisant. Il faut aussi tester :
- sensibilité locale autour de la valeur neutre ;
- monotonie quand elle est attendue ;
- interactions par paires et par groupes ;
- effets de seuil ;
- effets masqués par une contrainte ;
- effet sur plusieurs graines, têtes, tons de peau, styles et vues ;
- effet visible au cadrage final, pas seulement en zoom.

## 7. Combinaisons, compensations et incompatibilités

Le moteur doit arbitrer les combinaisons sans uniformiser les résultats.

### 7.1 Types de règles

1. **Invariants anatomiques** : cavités dans les ailes, septum entre cavités, columelle entre les deux ouvertures, continuité des attaches.
2. **Bornes structurelles** : épaisseur minimale de paroi, absence d'auto-intersection, limites de déformation.
3. **Compensations souples** : une pointe plus large peut demander une base ou des dômes différents ; une forte projection peut nécessiter une transition de dorsum plus longue.
4. **Corrélations statistiques** : tendances de population, jamais obligations absolues.
5. **Incompatibilités contextuelles** : deux valeurs peuvent coexister mais pas à leur maximum simultanément.
6. **Règles de style** : simplifications et exagérations permises, distinctes des contraintes anatomiques.

### 7.2 Règles minimales à formaliser

- Pointe très relevée ↔ longueur disponible, visibilité narinaire, plancher et columelle.
- Pointe tombante ↔ projection, infratip, columelle, visibilité des ouvertures.
- Pointe large ↔ séparation des dômes, largeur dorsale, volume alaire.
- Pointe bifide ↔ deux dômes réellement séparés, reflet et ombrage cohérents, pas de cassure parasite.
- Ailes très évasées ↔ largeur de base, position des narines, raccords aux joues.
- Ailes très fines ↔ épaisseur minimale, hauteur et volume alaire compatibles.
- Narines grandes ↔ base et ailes capables de contenir l'ouverture et sa paroi.
- Narines très profondes ↔ épaisseur de paroi et visibilité depuis les vues inférieures.
- Septum dévié ↔ déplacement cohérent du dorsum caudal, de la columelle et des cavités ; ne pas réduire la déviation à un simple décalage de peinture.
- Dorsum très concave/convexe ↔ continuité des sections et raccords à la racine et à la pointe.
- Nez court ↔ espace disponible entre région interoculaire et lèvre.
- Nez très long ↔ raccords et proportions de tête, sans écrasement arbitraire.
- Asymétrie ↔ cohérence par côté, sans forcer toutes les régions à partager le même signe ou la même amplitude.
- Peau épaisse ↔ transitions plus fondues ; peau fine ↔ structures plus lisibles, sans percer la surface.
- Une contrainte ne doit jamais ramener silencieusement des combinaisons différentes vers le même nez.

### 7.3 Arbitrage

Chaque correction doit enregistrer :
- paramètres demandés ;
- paramètres résolus ;
- identifiant de règle ;
- écart introduit ;
- justification ;
- effet sur la silhouette ;
- possibilité de désactivation / mode artistique ;
- test de non-régression.

Les contraintes doivent être classées : anatomiques dures, géométriques dures, plausibilité souple, préférences stylistiques. Le mode « stylisation extrême » peut relâcher les deux dernières catégories, jamais produire de trous ou de maillages invalides.

## 8. Perspective, projection et déformation

### 8.1 Vues obligatoires

Chaque nez doit être inspecté au minimum :
- face ;
- trois-quarts gauche et droit ;
- profil gauche et droit ;
- dessous ;
- dessus ;
- arrière / vue de l'intérieur uniquement si le modèle prétend couvrir la structure complète ;
- angles intermédiaires continus entre ces vues.

### 8.2 Rotations

Balayer lacet, tangage et roulis indépendamment puis combinés. Les angles exacts du banc doivent être documentés ; inclure au minimum des vues frontales, 15°, 30°, 45°, 60°, 75°, 90° et leurs équivalents négatifs, plus des valeurs intermédiaires non entières. Les mêmes sommets source doivent être projetés : aucune reconstruction par dessin spécifique à la vue.

### 8.3 Déformations

À couvrir séparément de la rotation :
- compression latérale ;
- compression frontale ;
- pression sur la pointe ;
- pression sur une aile ;
- torsion du dorsum ;
- déplacement / déviation du septum ;
- asymétrie congénitale ou traumatique ;
- contact avec lunettes, masque, doigt ou autre objet ;
- déformation de peau et tissus mous par rapport aux structures de soutien.

Chaque déformation doit déclarer sa zone d'influence, son pivot, son atténuation, sa propagation aux structures liées, ses limites et ses effets sur les ouvertures. Une rotation de caméra n'est pas une déformation.

### 8.4 Occlusion et profondeur

- Calcul de profondeur réel pour les volumes.
- Ordre d'occlusion indépendant de l'ordre de dessin.
- Visibilité de chaque narine évaluée séparément.
- Masquage partiel par la pointe, les ailes, la columelle, les joues et les accessoires.
- Aucun trait de narine ne doit flotter à l'extérieur du volume.
- Pas de changement topologique imprévu lors d'un petit mouvement de caméra.

## 9. Traduction vers les styles graphiques

La géométrie anatomique est une source commune. Le style détermine ce qui est conservé, accentué, fusionné ou omis dans l'image.

### 9.1 Contrat du traducteur de style

Pour chaque style, définir :
- détails anatomiques conservés ;
- détails fusionnés ;
- détails supprimés ;
- exagérations permises ;
- représentation des cavités ;
- représentation des rebords et sillons ;
- contours visibles / cachés ;
- aplats, valeurs, ombres, reflets ;
- traitement des transitions et des occlusions ;
- échelle minimale de visibilité ;
- règles de cohérence entre vues.

Le style ne doit pas créer un nez anatomiquement différent à chaque angle. Les simplifications doivent être stables et dérivées de la même géométrie.

### 9.2 Matrice minimale

| Style | Géométrie | Contours | Ombres / valeurs | Détails |
|---|---|---|---|---|
| Réaliste | volume et tissus détaillés | contours issus de la lumière et de la silhouette | modelé continu, matériau régional | plis, pores/microrelief si résolution suffisante |
| Semi-réaliste | volumes conservés, détails réduits | contours sélectifs | plans d'ombre organisés | sillons et reflets hiérarchisés |
| Anime / manga | volumes simplifiés mais cohérents | traits choisis selon angle et style | aplats, ombres cel ou gradients contrôlés | marques de nez minimales, cavités stylisées |
| Cel 2/3 tons | même géométrie source | bords nets | bandes de valeurs discrètes, sans flou si contrat cel | aucun artefact de lissage |
| Cartoon | proportions et volumes exagérables | silhouette expressive | masses d'ombre simples | ouverture et pointe lisibles |
| Caricature | déformation contrôlée et traçable | silhouette prioritaire | modelé adapté | exagération de propriétés sélectionnées |
| Minimaliste | géométrie conservée en interne | peu de traits | indice de volume minimal | détails supprimés selon seuil |
| Stylisation extrême | déformations artistiques autorisées | règles propres au style | libre mais cohérent | anatomie source conservée comme base modifiable |

Les styles réaliste, semi-réaliste, anime/manga, cel, cartoon, caricature et minimaliste doivent être testés sur les mêmes morphologies, et pas sur des exemples séparés.

## 10. Validation, corpus et critères d'acceptation

### 10.1 Quatre couches de validation

**A. Validation de structure**
- chaque structure attendue existe ;
- attaches et continuités vérifiées ;
- aucune structure orpheline ;
- séparation anatomie / matière / style.

**B. Validation géométrique**
- maillage fini, orientable, manifold ;
- absence de trous et morceaux détachés non intentionnels ;
- épaisseur minimale des parois ;
- cavités réellement ouvertes et contenues ;
- absence d'auto-intersections ;
- sections et silhouettes cohérentes ;
- contraintes résolues et tracées.

**C. Validation visuelle**
- chaque paramètre a un effet visible lorsqu'il est censé être visible ;
- différence mesurée au cadrage final ;
- absence de points noirs, couronnes, éclats, artefacts, aplats écrasés ou contours dentelés ;
- contraste approprié à différentes valeurs de peau ;
- transitions lisibles sous plusieurs éclairages.

**D. Validation de généralisation**
- familles connues ;
- combinaisons inédites ;
- valeurs extrêmes ;
- asymétries indépendantes ;
- différentes morphologies de tête ;
- différentes tailles d'image ;
- tous les styles et toutes les vues ;
- graines non utilisées pendant le réglage.

### 10.2 Corpus de test à construire

Le corpus ne doit pas être seulement une galerie de 14 familles. Il doit être organisé en ensembles indépendants :

1. **Références anatomiques** : face, profils, trois-quarts, dessous ; repères mesurables et source documentée.
2. **Références morphologiques** : variations de proportions, dorsum, pointe, ailes, base, narines.
3. **Cas limites** : extrêmes anatomiquement plausibles et extrêmes artistiques séparés.
4. **Combinaisons inédites** : mélanges de propriétés jamais utilisés dans les calibrations.
5. **Asymétries** : chaque côté contrôlé séparément, asymétries combinées et inversées.
6. **Têtes hôtes** : largeur, hauteur, âge stylisé, structure faciale et proportions variées (sans inférer des catégories humaines à partir d'une apparence).
7. **Styles** : mêmes entrées morphologiques dans chaque style.
8. **Lumières / matériaux** : lumière gauche/droite, frontale, dessus, dessous, peaux claires à très foncées, rugosité et brillance.
9. **Accessoires / contacts** : lunettes, masque, main, objet touchant le nez.
10. **Régressions** : images de référence figées, métriques, maillages et configurations reproductibles.

### 10.3 Matrice de campagne minimale

- 100 % des paramètres : sensibilité unitaire + consommateur identifié.
- 100 % des structures : test d'attache et de continuité.
- Toutes les familles de référence : face, trois-quarts, profil, dessous.
- Toutes les combinaisons critiques : tests de paires et de groupes.
- Au moins 3 niveaux de morphologie : natural, wide, extreme, avec seuils explicitement définis.
- Plusieurs graines indépendantes par configuration ; le nombre est déterminé par la variance mesurée, pas choisi pour faire joli.
- Tous les styles cibles sur un sous-corpus commun.
- Tests automatisés de rotations et de déformations.
- Tests de défauts injectés pour chaque règle de vérification.
- Régression image + métriques géométriques + inspection humaine des cas de référence.

### 10.4 Seuils et décisions

Ne pas inventer un seuil universel de pixels ou une proportion anatomique universelle. Chaque seuil doit être :
- associé à une métrique ;
- justifié par une référence ou une décision de style ;
- mesuré sur plusieurs échelles ;
- calibré sur un ensemble de validation distinct ;
- documenté comme canon artistique si non biométrique.

Un test « vert » prouve uniquement ce qu'il mesure. Il ne prouve pas la qualité esthétique globale.

## 11. État initial du dépôt et écarts connus

Cette section est un état de référence, non une approbation des limites actuelles. Les détails doivent être revalidés au moment de chaque lot.

### 11.1 Architecture déjà présente

Le dépôt contient plusieurs chemins complémentaires :
- `src/face/nose/` : géométrie faciale 2D, régions, morphologie, contraintes et grammaire ;
- `src/render/face/nose/` : rendu 2D, dont le fini sculpté ;
- `src/head-turntable/nose-regions3d.ts`, `nose-mesh3d.ts` et les régions : traduction de la géométrie vers la tête 3D ;
- `src/head-turntable/nose-volume/` : champ de distance, cavités, maillage, matière, lumière et vérification ;
- `src/schema/face-nose*.ts` : contrats et domaines de paramètres ;
- `src/verify/`, `tests/`, `scripts/nose-*` : vérifications, campagnes et artefacts.

La géométrie 2D et le volume 3D partagent certaines données, mais les modes de rendu ne sont pas équivalents. Le mode volumétrique est opt-in ; le mode `veil` n'utilise pas cette construction volumétrique.

### 11.2 Capacités documentées comme présentes

- Géométrie de racine, dorsum, pointe, ailes et narines gauche/droite.
- Régions 2D : parois, dômes, sillons, base, columelle, ouvertures narinaires, philtrum.
- Grammaire de 14 familles, axes continus, facteurs globaux, asymétrie et amplitudes.
- Contraintes géométriques avec corrections documentées.
- Fini `sculpted` et géométrie 3D par régions.
- Volume SDF avec deux cavités, parois, base, columelle, ailes, lobule, peau comme épaisseur et raccord à la joue.
- Paramètres de matière, éclairage, ombre, certaines propriétés de voûte et d'asymétrie.
- Tests de géométrie, transitions, vues, lumière et campagnes de familles.

Ces capacités ne prouvent pas encore la couverture universelle.

### 11.3 Lacunes explicitement documentées dans le dépôt

1. **Septum indépendant incomplet** : la cloison sépare les cavités, mais n'a pas encore son relief / sa construction anatomique propre ; septum dorsal fusionné dans le champ ostéo-cartilagineux.
2. **Cartilages accessoires absents** et couches fibro-adipeuses non séparées en champs propres.
3. **Peau non régionale** dans le volume : épaisseur principalement globale.
4. **Columelle** : asymétrie propre non démontrée ; pieds asymétriques essayés puis retirés faute d'effet visuel convaincant.
5. **Transitions** : pli lobule-aile et transitions détaillées de la cloison restent incomplets ; infratip et sill sont récents, opt-in et leurs effets restent discrets au cadrage tête entière.
6. **Asymétrie** : certains leviers n'ont pas été rejoués sur toutes les familles ; certains effets sont seulement visibles en gros plan.
7. **Petites morphologies** : certaines propriétés de pointe sont peu ou pas perceptibles à l'échelle de la tête entière.
8. **Rotation / vues** : des campagnes existent, mais la validation complète sur autres graines, morphologies de crâne, angles combinés et occultations reste incomplète.
9. **Styles** : le style `soft` n'a pas été suffisamment inspecté ; les styles cel et réalistes n'ont pas une couverture visuelle exhaustive ; les traductions stylistiques restent partielles.
10. **Matières** : microreliefs / textures anatomiquement organisés non faits ; rugosité régionale partielle ; comportement sur peaux très foncées et modèle d'ombre à réévaluer.
11. **Généralisation** : les campagnes récentes ne remplacent pas une validation de toutes les familles × graines × styles × vues × têtes.
12. **Comparaison de références** : les références morphologiques et planches ne sont pas toutes reliées à des mesures de validation indépendantes.
13. **Chemins historiques** : `veil` conserve des limites et défauts documentés, dont des croisements de silhouette historiques ; les améliorations de `sculpted` ne les corrigent pas automatiquement.
14. **Projection** : incohérences historiques entre plages de projection de la grammaire et canon du moteur de crâne à arbitrer.
15. **Visibilité** : plusieurs paramètres sont faibles, invisibles dans certains chemins ou non tirés par la grammaire ; chaque cas doit être vérifié avec les chemins et les consommateurs réels.

Références de l'état existant :
- `docs/NOSE-GRAMMAR.md`
- `docs/NOSE-GRAMMAR-REMAINING.md`
- `docs/NOSE-VISIBILITY-AUDIT.md`
- `docs/NOSE-3D-REGIONS.md`
- `docs/NOSE-VOLUME.md`
- `docs/NOSE-VOLUME-ANATOMY.md`
- `docs/NOSE-VOLUME-REMAINING.md`
- `docs/NOSE-VOLUME-ASYMMETRY.md`
- `docs/NOSE-PRINCIPLES-AUDIT.md`

### 11.4 Ce qui reste à auditer avant toute modification du moteur

- Extraction automatique de tous les paramètres Zod et des valeurs effectives.
- Traçage exact des consommateurs directs/indirects par chemin de rendu.
- Graphe des composants et des paramètres réellement câblé au code.
- Détection des paramètres sans effet, des doublons et des valeurs écrasées.
- Comparaison géométrique entre les chemins `veil`, `sculpted`, régions 3D et volume.
- Matrice des structures anatomiques présentes / fusionnées / absentes.
- Mesure des interactions, compensations et collisions de contraintes.
- Établissement d'un corpus de validation inédit, séparé des graines de développement.

## 12. Ordre de travail recommandé

Aucune nouvelle fonctionnalité de générateur ne doit être codée avant la fin des étapes 1 à 4.

### Phase A — Inventaire vérifiable (sans changement de générateur)
1. Extraire le schéma complet et créer le registre atomique des paramètres.
2. Tracer chaque paramètre jusqu'à ses consommateurs réels et sorties.
3. Cartographier les structures anatomiques réellement modélisées dans chaque chemin.
4. Construire le graphe des relations, contraintes et interfaces.

**Livrables :** registre CSV/JSON + graphe + matrice des chemins + rapport d'orphelins/doublons.

### Phase B — Écart spécification / code
5. Classer chaque exigence des sections 2–10 selon les statuts de §0.2.
6. Distinguer lacunes anatomiques, géométriques, combinatoires, visuelles, stylistiques et de validation.
7. Définir les dépendances et l'ordre de correction, sans implémenter.

**Livrable :** matrice de couverture complète, chaque ligne reliée à un fichier, un test ou une preuve, ou marquée absente.

### Phase C — Conception des corrections
8. Concevoir les structures manquantes et contrats d'interface.
9. Concevoir les règles de combinaison et d'arbitrage.
10. Définir les campagnes de validation avant d'écrire les fonctions.

**Livrable :** lots atomiques de changements avec fichiers autorisés, tests et preuves attendues.

### Phase D — Implémentation incrémentale
11. Une famille de composants ou une relation à la fois.
12. Tests géométriques avant réglage esthétique.
13. Rendus multi-vues et multi-styles.
14. Régression sur le corpus existant et le corpus inédit.
15. Mise à jour du registre : aucune ligne ne passe à « présent et prouvé » sans preuve correspondante.

## 13. Définition de « suffisamment universel »

Le moteur peut être déclaré **universel dans un périmètre déclaré** seulement lorsque :
- chaque structure requise par ce périmètre est modélisée ou explicitement simplifiée par style ;
- chaque paramètre est traçable et utile ;
- les combinaisons nouvelles respectent les invariants sans s'effondrer vers quelques formes canoniques ;
- les variations extrêmes prévues restent géométriquement valides ;
- les mêmes formes restent cohérentes sous rotation, déformation et changement de style ;
- les différences sont visibles au niveau de détail attendu ;
- les tests indépendants et l'inspection de références ne révèlent pas de lacune systémique.

Cette définition ne prétend pas démontrer mathématiquement la production de toute forme imaginable. Elle établit une couverture extensible, mesurable, falsifiable et honnête.

---

## Annexe A — Chemins du dépôt à inclure dans l'audit

- `src/schema/face-nose.ts`
- `src/schema/face-nose-regions.ts`
- `src/schema/face-nose-morph.ts`
- `src/schema/face-nose-volume.ts`
- `src/face/nose/`
- `src/render/face/nose/`
- `src/head-turntable/nose-regions3d.ts`
- `src/head-turntable/nose-mesh3d.ts`
- `src/head-turntable/nose-volume/`
- `src/relief/nose.ts`
- `src/verify/nose-*.ts`
- `tests/*nose*.test.ts`
- `scripts/nose-audit/`
- `scripts/nose-3d/`
- `scripts/nose-volume/`
- `scripts/nose-refs/`
- `scripts/diversity/nose-axes.ts`

## Annexe B — Règle de qualité documentaire

Toute mise à jour de cette spécification doit indiquer :
- date et commit audité ;
- fichiers effectivement lus ;
- commandes et tests exécutés ;
- graines, vues, styles et têtes couvertes ;
- résultats bruts et chemins des artefacts ;
- décisions de conception séparées des mesures ;
- inconnues restantes.

Ne jamais transformer « pas d'échec dans cette campagne » en « fonctionnement universel ». Ne jamais transformer « paramètre présent » en « paramètre fonctionnel ». Ne jamais transformer « géométrie valide » en « rendu convaincant ».

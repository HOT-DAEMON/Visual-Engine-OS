# Spécification exhaustive de couverture — système oculaire universel

> Statut : spécification d'audit et critères d'acceptation. Ce document ne certifie pas que les exigences sont implémentées.
> Branche de référence : `feat/hair-grammar`.
> Principe : aucune capacité n'est déclarée terminée sur la seule présence d'un type, d'un champ, d'une fonction ou d'un preset. Il faut une preuve de consommation, d'effet dans le SVG/PNG final, de comportement combinatoire et d'intégration dans le pipeline.

## 0. Objectif et règles de preuve

Le système oculaire doit être audité comme un système anatomique, géométrique, optique, matériel, expressif et intégré au personnage entier.

Chaque constat doit être classé :

- **Prouvé** : code courant identifié, chemin d'exécution suivi, effet mesuré, test ou artefact reproductible.
- **Partiel** : effet observé, mais plage, morphologies, orientations ou intégration incomplètes.
- **Déclaré / non prouvé** : schéma ou fonction présent, mais effet final non établi.
- **Absent** : aucune implémentation identifiée après recherche ciblée.
- **Historique / à rejouer** : affirmation issue d'une ancienne passe, non rejouée sur la révision auditée.
- **Non applicable** : justification explicite.

Toute preuve doit porter le commit SHA ou la référence de branche, les paramètres exacts, la graine, le script de génération, les dimensions de sortie et l'artefact.

Ne jamais transformer une absence de preuve en preuve d'absence. Ne jamais transformer une valeur de schéma en plage visuellement exploitable.

## 1. Périmètre du système

Le périmètre couvre au minimum :

1. œil individuel ;
2. paire d'yeux et compositions multi-yeux ;
3. orbite et anatomie périoculaire ;
4. sourcils et glabelle ;
5. nez, racine du nez et raccords ;
6. joue, tempe, front, région latérale et oreille ;
7. tête, crâne et pose ;
8. scène, hôtes, ancres et expansion ;
9. personnage complet et pipeline de rendu final ;
10. animation, transitions, niveaux de détail et résolutions finales.

Les composants ne doivent pas être audités seulement dans leur module. Ils doivent être suivis depuis leur définition jusqu'à leur visibilité dans l'image finale.

## 2. Inventaire anatomique obligatoire

### 2.1 Œil et globe

- ouverture palpébrale et contour supérieur/inférieur ;
- canthus interne et externe ;
- commissures, caroncule, plica semilunaris, lac lacrymal ;
- sclère, limbe, iris, pupille, cornée ;
- film lacrymal, ménisque, ligne humide, crête lacrymale ;
- reflets primaires et secondaires ;
- cils supérieurs, inférieurs, groupes et mèches ;
- liner et traits de bord ;
- paupières supérieure et inférieure, marges, épaisseur, tarse ;
- plis supérieurs et inférieurs, plis de compression ;
- sourcil, poils, groupes, implantation et arcade.

### 2.2 Région périoculaire

- arcade sourcilière et région supra-orbitaire ;
- rebord orbitaire supérieur, médial, latéral et inférieur ;
- région glabellaire ;
- racine et dos nasal ;
- sillon naso-orbitaire / vallée des larmes ;
- région sous-orbitaire ;
- région malaire et pommette ;
- raccord paupière-joue ;
- région temporale ;
- région latérale orbitaire ;
- patte-d'oie et rides périoculaires ;
- région pré-auriculaire et raccord vers l'oreille ;
- peau, tissu sous-cutané, volumes, plis, sillons, rides et taches liés à l'âge.

### 2.3 Tête et personnage

- crâne, front, tempes, occiput, mâchoire et pommettes ;
- oreilles et leurs points d'ancrage ;
- cou et raccords ;
- peau partagée et matériau commun ;
- cheveux, barbe et autres éléments qui peuvent masquer la zone ;
- caméra, éclairage, résolution et transformations du personnage.

L'inventaire doit distinguer anatomie humaine, stylisations humaines, animaux, créatures, robots et formes fantastiques. Une variation non humaine ne doit pas être forcée dans des contraintes humaines inadaptées.

## 3. Catalogue morphologique

Les familles ne doivent pas devenir des générateurs autonomes et incompatibles. Elles sont des configurations de paramètres et de relations d'une grammaire commune.

Pour chaque famille, documenter :

- silhouette globale ;
- proportions ;
- géométrie des surfaces ;
- implantation ;
- épaisseur et profondeur ;
- asymétrie ;
- courbures et transitions ;
- variations locales ;
- relations aux composants voisins ;
- limites anatomiques ou stylistiques ;
- paramètres partagés et paramètres spécifiques.

Les familles d'ouverture actuellement présentes dans le moteur doivent être inventoriées depuis le schéma et les résolveurs réels. Ne pas supposer que toutes disposent des mêmes degrés de liberté.

## 4. Grammaire géométrique et topologique

Pour chaque composant, documenter :

- primitives et courbes utilisées ;
- système de coordonnées et unités ;
- points d'ancrage ;
- repères locaux et monde ;
- surfaces, contours et volumes ;
- épaisseur et profil ;
- continuité de position, tangente et courbure ;
- orientation, torsion et projection ;
- intersections, containment et clearance ;
- règles de masquage et ordre de profondeur ;
- tolérances numériques ;
- dégénérescences possibles.

Les contrôles de courbes doivent mesurer les discontinuités et non seulement vérifier que les points sont finis.

Les projections approximatives doivent être comparées à une référence échantillonnée suffisamment dense. Mesurer erreur de position, tangente, courbure et aire visible.

## 5. Audit exhaustif des paramètres et de leurs plages

Pour chaque champ du schéma et chaque paramètre interne :

| Donnée obligatoire | Description |
|---|---|
| Identifiant | Chemin canonique, ex. `lids.crease.span` |
| Type | nombre, booléen, enum, objet, nullable |
| Domaine déclaré | min, max, valeurs discrètes, défaut |
| Domaine effectif | bornes après normalisation, clamp, conversion |
| Valeurs réellement générées | plage observée par presets, randomizers et compositions |
| Unité | px, fraction de largeur/hauteur, degré, couleur, etc. |
| Consommateurs | fichiers et fonctions qui le lisent |
| Transformations | conversions et facteurs appliqués |
| Effet géométrique | points, courbes, surfaces, position, taille, profondeur |
| Effet visuel | pixels, couleur, contraste, opacité, silhouette |
| Visibilité | fraction visible et seuil de perception selon contexte |
| Interactions | paramètres qui amplifient, neutralisent ou contraignent l'effet |
| Intégration | scène, hôte, visage, personnage, rendu final |
| Preuve | test, métrique, SVG/PNG et commit |

### 5.1 Ne pas confondre quatre plages

1. **Plage déclarée** : autorisée par le schéma.
2. **Plage consommée** : réellement transmise au calcul.
3. **Plage géométrique** : provoque une différence mesurable de géométrie.
4. **Plage visuellement exploitable** : différence perceptible et non masquée dans l'image finale.

Exemple : une ridule peut accepter une visibilité de 0 à 1, mais ne produire aucune différence perceptible à 24 px. Sa plage déclarée est alors plus large que sa plage visible dans ce contexte.

### 5.2 Mesures minimales

Pour chaque paramètre numérique, tester au minimum :

- minimum ;
- minimum + epsilon ;
- 10 %, 25 %, 50 %, 75 %, 90 % ;
- maximum - epsilon ;
- maximum ;
- défaut ;
- valeurs réellement produites par les générateurs.

Ajouter les points de rupture détectés dans le code (seuils LOD, branches conditionnelles, clamps, arrondis). Pour les enums, tester chaque valeur et chaque combinaison pertinente. Pour les booléens et nullables, tester absent, null, défaut et actif.

Les courbes de réponse doivent être mesurées. Une plage ne doit pas être qualifiée de riche si la majorité des valeurs produisent la même image.

## 6. Consommation réelle et traçabilité

Suivre chaque paramètre dans l'ordre :

`schema → validation → defaults/normalisation → archetype/expression → composition/placement → geometry → render → SVG → rasterisation → image finale`

Pour chaque étape, noter :
- lecture directe ou indirecte ;
- valeur transformée ;
- valeur écrasée ou ignorée ;
- fallback ;
- clamp ;
- condition d'activation ;
- dépendance à la scène ;
- consommation effective par le renderer ;
- vérificateur qui observe le même résultat que le renderer.

Un paramètre n'est pas « utilisé » si sa valeur est lue mais que son effet est ensuite annulé, écrasé, masqué ou exclu du chemin de rendu.

Rechercher aussi les paramètres orphelins, les doubles sources de vérité, les valeurs codées en dur et les chemins alternatifs qui contournent le schéma.

## 7. Visibilité réelle et preuve perceptuelle

Chaque composant doit être mesuré dans au moins ces contextes :

- rendu isolé ;
- paire d'yeux ;
- visage entier ;
- tête entière ;
- personnage entier ;
- pose frontale ;
- trois-quarts gauche et droit ;
- profil gauche et droit ;
- regard haut, bas et latéral ;
- expressions neutres et extrêmes ;
- lumière diffuse et directionnelle ;
- résolutions 16, 24, 32, 48, 64, 96, 128, 256 px pour la région oculaire, plus résolutions de sortie du personnage.

Pour chaque contexte, mesurer :
- aire de pixels attribuable au composant ;
- proportion visible après occlusion ;
- contraste local ;
- largeur de trait en pixels ;
- disparition par LOD ;
- chevauchement avec les autres composants ;
- lisibilité de la silhouette et de l'expression.

Le détail supprimé volontairement par LOD doit être classé « non visible à cette résolution par conception », pas « rendu visible ». Une fonction qui génère un SVG mais dont les pixels sont entièrement couverts n'est pas visuellement effective.

## 8. Utilisation dans le pipeline du personnage complet

Le pipeline doit être cartographié du point d'entrée à l'image exportée :

1. parsing et validation du personnage/scène ;
2. résolution des références, matériaux et presets ;
3. expansion des hôtes, ancres et placements ;
4. calcul des landmarks et de la géométrie du crâne ;
5. résolution de la pose et des transformations ;
6. composition du visage et de ses composants ;
7. résolution des yeux et des expressions ;
8. calcul de la lumière et des matériaux ;
9. compilation SVG des composants ;
10. ordre des couches, masques et occlusions ;
11. assemblage du personnage (tête, cou, corps, vêtements, cheveux, accessoires) ;
12. rasterisation, LOD final, export.

Pour chaque étape, fournir les fonctions et fichiers exacts, les objets transmis, les transformations, les appels réels et un test d'intégration. Si le dépôt ne possède pas encore un pipeline complet du personnage, le dire explicitement et auditer le point d'intégration actuellement disponible sans inventer un pipeline.

### 8.1 Contrôle d'utilisation

Pour chaque composant oculaire, produire une matrice :

| Contexte | Créé | Compilé | Présent dans SVG | Visible en pixels | Correctement transformé |
|---|---:|---:|---:|---:|---:|
| Œil isolé | | | | | |
| Paire | | | | | |
| Visage | | | | | |
| Tête | | | | | |
| Personnage complet | | | | | |

Une case vide signifie « non vérifié », pas « oui ».

## 9. Relations et contraintes

Construire un graphe orienté de dépendances avec :
- source et cible ;
- nature de la relation ;
- repère utilisé ;
- direction de propagation ;
- priorité ;
- comportement en conflit ;
- règle d'occlusion ;
- invariants ;
- preuve.

Relations minimales :
- globe ↔ paupières ;
- iris ↔ pupille ↔ cornée ;
- cils ↔ bord palpébral ;
- canthus ↔ caroncule ↔ plica ;
- sourcil ↔ arcade ↔ expression ;
- orbite ↔ crâne ;
- œil ↔ nez ↔ glabelle ;
- paupière inférieure ↔ joue ↔ vallée des larmes ;
- rides ↔ muscles / tensions / volumes / peau ;
- œil ↔ tête ↔ caméra ;
- yeux ↔ cheveux / lunettes / accessoires ;
- composants ↔ LOD / lumière / matériaux.

## 10. Expressions, animation et temps

Vérifier :
- expression par morphologie ;
- expressions hybrides ;
- asymétrie volontaire ;
- transitions continues ;
- clignement et fermeture complète ;
- regard mobile ;
- changement de taille pupillaire ;
- rides dynamiques ;
- conservation des ancrages ;
- absence de saut topologique ;
- stabilité des matériaux et des reflets.

Une expression doit être testée sur les morphologies extrêmes, et non uniquement sur un œil neutre de référence.

## 11. Invariants et cas adversariaux

Invariants à formaliser :
- canthi raccordés ;
- ouverture fermée sans fuite ;
- iris/pupille contenus selon les règles choisies ;
- cils attachés à la marge ;
- surfaces sans intersections invalides ;
- caroncule non masquée involontairement ;
- sourcil cohérent avec l'arcade ;
- orbite attachée au crâne ;
- profondeur cohérente ;
- transitions continues ;
- LOD préservant l'identité ;
- reproductibilité.

Cas adversariaux minimaux :
- œil très aplati + iris multiple + regard vers le haut ;
- œil rond extrême + paupière lourde + cils longs ;
- yeux asymétriques + tête en trois-quarts ;
- œil petit + microdétails maximaux ;
- expression forte + rides de vieillesse ;
- cornée active + paupière presque fermée ;
- sourcil bas + rides glabellaires profondes ;
- patte-d'oie longue + tempe tournée ;
- occlusion par cheveux, lunettes ou accessoires ;
- profil avec œil éloigné et nez masquant.

## 12. Livrables de l'audit

1. inventaire anatomique ;
2. catalogue morphologique ;
3. grammaire géométrique ;
4. registre des paramètres et plages ;
5. graphe de consommation ;
6. mesure d'effet géométrique ;
7. mesure de visibilité perceptuelle ;
8. cartographie du pipeline complet ;
9. graphe relationnel ;
10. matrice combinatoire ;
11. invariants, conflits et cas adversariaux ;
12. planches de rendu ;
13. tests et métriques reproductibles ;
14. tableau de comparaison aux exigences historiques.

## 13. Critères de clôture

L'audit n'est clôturé que lorsque :
- chaque paramètre découvert est inventorié ;
- chaque paramètre est suivi jusqu'au rendu final ou classé non consommé ;
- les plages déclarées, consommées, géométriques et visuelles sont séparées ;
- les composants sont suivis dans le pipeline réellement présent ;
- les zones périoculaires et rides sont incluses ;
- les interactions critiques ont des preuves ;
- les inconnues sont explicitement listées ;
- aucun statut « terminé » ne repose uniquement sur une documentation historique.

Aucune modification de générateur ne doit être entreprise au titre de cet audit avant la clôture de la spécification et l'établissement de la liste de défauts vérifiés.

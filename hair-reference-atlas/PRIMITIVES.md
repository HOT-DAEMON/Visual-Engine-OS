# Registre commun des primitives capillaires — synthèse transversale des références documentées

Ce document maintient le vocabulaire transversal de l'atlas. Il ne décrit pas l'état d'implémentation du moteur. **Présence dans le registre ≠ fonctionnalité implémentée.** Toute implémentation doit être confirmée par code, tests et rendus.

## 1. Règles anti-duplication

1. Une primitive représente une capacité générique, pas une coiffure.
2. Une référence peut réutiliser plusieurs primitives et proposer une extension.
3. Un nouveau nom n'est justifié que si la responsabilité est réellement distincte.
4. Un paramètre spécialisé doit être un assemblage, un preset ou une contrainte d'une primitive générique si possible.
5. Ne jamais confondre vocabulaire observé, modèle de données proposé et capacité réellement vérifiée.
6. Chaque primitive doit préciser entrée, sortie, invariants, relations, portée multi-échelle et tests.
7. Une même propriété doit avoir une seule représentation canonique. Les alias d'interface doivent pointer vers cette représentation.

## 2. Statuts

- **Fondation conceptuelle** : nécessaire à la grammaire ; implémentation non présumée.
- **Extension candidate** : responsabilité supplémentaire révélée par une référence.
- **À vérifier** : le dépôt peut déjà contenir une capacité équivalente ; audit du code requis.
- **Non déduit** : la référence ne fournit pas assez d'information.

## 3. Primitives génériques

| ID | Primitive / responsabilité | Définition canonique | Références |
|---|---|---|---|
| P01 | HairGraph | Graphe persistant de coiffure et identité des éléments | 01–11 |
| P02 | RegionMap | Régions anatomiques et zones de composition | 01–06, 10 |
| P03 | MassHierarchy | Hiérarchie coiffure → masse → groupe → sous-groupe → mèche | 01–06, 10–11 |
| P04 | RootAnchor | Ancrage racinaire, tangent et région de sortie | 01–06 |
| P05 | StrandPath | Trajectoire 3D persistante d'une mèche | 01–06, 10–11 |
| P06 | CurveProgram | Composition d'arcs, inflexions, vagues, torsions et transformations | 01–06, 10–11 |
| P07 | WidthSection | Largeur, épaisseur, section, aplatissement et effilement | 01–06, 10–11 |
| P08 | StrandRole | Rôle compositionnel : porteur, panneau, bordure, détail, échappée | 01–06, 10–11 |
| P09 | RelationGraph | Parenté, voisinage, convergence, croisement, contact et occlusion | 01–06, 10–11 |
| P10 | OcclusionIntervals | Relations avant / arrière locales le long des trajectoires | 01–06, 10–11 |
| P11 | NegativeSpaceField | Espaces vides, cavités, porosité et équilibre des masses | 01–03, 06–07, 10–11 |
| P12 | AppearanceStack | Pigment, valeurs, gradients, reflets, ombres, fibres et contours | 01–06, 10–11 |
| P13 | FiberField | Orientation, densité et distribution des fibres / stries sur la surface | 01–06, 10–11 |
| P14 | RestShape | Forme de repos persistante, distincte de la pose dynamique | 01–06, 10–11 |
| P15 | DynamicState | Vitesse, inertie, gravité, vent, amortissement et retour | 01–06, 10–11 |
| P16 | CollisionField | Contacts avec mèches, tête, visage, oreilles, cou, épaules et vêtements | 01–06, 10–11 |
| P17 | CameraInvariantGeometry | Géométrie indépendante de la projection et vues multiples | 01–06, 10–11 |
| P18 | BraidTopology | Entrelacement, ordre de passage, tension et continuité d'une tresse | 01, 09 |
| P19 | CurlProgram | Enroulement avec rayon, pas, phase, tours, orientation et sens | 03, 07, 10–11 |
| P20 | CurlMemory | Conservation / restauration de la forme de boucle | 03, 07, 10–11 |
| P21 | GatherOperation | Convergence de mèches vers une région cible distribuée | 04 |
| P22 | AttachmentConstraint | Maintien de sous-graphes par point, courbe, surface ou volume | 04 |
| P23 | TensionField | Distribution spatiale de tension et compression | 04 |
| P24 | WrapLayer | Enroulement de mèches / panneaux autour d'un noyau ou faisceau | 04 |
| P25 | SelectiveRelease | Libération d'un sous-graphe sans changer l'identité des mèches | 04 |
| P26 | EscapeStrand | Mèche qui émerge d'une région collectée et retrouve une liberté locale | 04 |
| P27 | PanelizedRegion | Région composée de panneaux / nappes avec subdivisions et recouvrement | 02, 04, 05, 06 |
| P28 | PartOpening | Séparation topologique de nappes et exposition locale du cuir chevelu | 04 |
| P29 | AccessoryAnchor | Objet externe attaché au graphe capillaire, avec matériau et dynamique | 04 |

## 4. Extensions de propriétés à examiner

Ces propriétés ne doivent être ajoutées aux schémas qu'après recherche des équivalents existants.

### Collecte / attache
- région source et région cible ;
- surface / volume d'attache ;
- champ de convergence ;
- plage de transition ;
- fraction retenue / fraction libre ;
- tension et compression distribuées ;
- mobilité et friction ;
- identifiants des mèches affectées ;
- état de libération et transition temporelle.

### Chignon / enroulement
- noyau et repère local ;
- chemin d'enroulement ;
- couche et ordre ;
- sens d'enroulement ;
- chevauchement ;
- compression ;
- entrée et sortie de mèche ;
- silhouette du volume final.

### Frange en panneaux
- groupes de panneaux ;
- direction locale ;
- largeur et épaisseur ;
- profil de longueur des pointes ;
- séparation et recouvrement ;
- ombre portée et apparence héritée.

### Accessoires
- identité et géométrie ;
- matériau et apparence ;
- ancrage ;
- transformation locale ;
- occlusion ;
- collision ;
- inertie / mobilité ;
- détachement éventuel.

## 5. Vocabulaire de matière et d'apparence partagé

Les références 01–06 exigent un modèle d'apparence multi-échelle, non une simple couleur de mèche :

- **Pigment** : couleur intrinsèque, sous-ton, saturation, variation longitudinale.
- **Valeurs** : ombre, demi-teinte, diffuse, reflet, accent.
- **Surface** : rugosité, anisotropie, orientation, section, torsion.
- **Reflets** : larges bandes de masse, rubans de mèche, stries fines, rim light, éclats graphiques.
- **Ombres** : masse, sous-couche, contact, occlusion, portée.
- **Fibres** : densité, alignement, largeur, longueur, contraste, séparation.
- **Opacité** : surface, fibres, traits, pointes et effets ; ne pas simuler un vide géométrique par alpha.
- **Style** : contour, interruption, simplification, exagération contrôlée, seuils de détail.

Chaque couche doit être adressable par région, masse, groupe, mèche et intervalle de longueur.

## 6. Relations génériques normalisées

Réutiliser un vocabulaire relationnel commun :
- \`parentOf\`, \`childOf\`
- \`emergesFrom\`, \`continuesInto\`
- \`adjacentTo\`, \`sharesRootRegionWith\`
- \`flowsAlong\`, \`divergesFrom\`, \`convergesWith\`
- \`crossesOver\`, \`crossesUnder\`, \`overlaps\`
- \`occludes\`, \`occludedBy\`
- \`contacts\`, \`collidesWith\`, \`compressesAgainst\`
- \`gathersInto\`, \`heldBy\`, \`wrapsAround\`
- \`wrapsOver\`, \`wrapsUnder\`, \`releasesFrom\`, \`escapesFrom\`
- \`partedFrom\`, \`isPinnedAt\`, \`isCompressedBy\`
- \`inheritsAppearanceFrom\`, \`constrains\`

Une relation doit pouvoir préciser portée / intervalle, direction, priorité, confiance, temporalité et source de l'observation.

## 7. Apports distinctifs des références 01–07

| Référence | Apport distinctif | Réutilisation |
|---|---|---|
| 01 | Tresse, entrelacement, rubans / mèches longues, relations de passage | Topologie de croisement et tension réutilisable |
| 02 | Frange stratifiée, masses lisses, directions et apparence brillante | Panneaux, segmentation et apparence directionnelle |
| 03 | Boucles, spirales, anneaux, porosité et mémoire de forme | Programme de boucle 3D et espaces négatifs |
| 04 | Double collecte, chignon enroulé, attache distribuée, libération sélective, accessoires | Opérations de transformation d'un sous-graphe |
| 05 | Longue nappe continue, panneaux superposés, raie comme frontière de flux, apparence surfacique | Continuité de surface, gradients et reflets en repère local |
| 06 | Carré dégradé, franges rideau divergentes, couches latérales et courbures terminales retournées | Profils de longueur par région et courbure localisée des pointes |
| 07 | Chevelure volumineuse à boucles multi-échelles, spirales ouvertes, groupes denses et frisottis | Distribution corrélée des boucles, mémoire de forme et densité / espaces négatifs |
| 08 | Coiffure relevée, collecte supérieure, surface frontale dirigée et boucles périphériques | Flux de collecte continu, mèches à états mixtes et boucles liées à des sous-graphes collectés |

## 8. Apport de la référence 05 — consolidation sans nouvelle primitive

La référence 05 (longue chevelure cuivrée à raie latérale et grande nappe balayée) ne justifie **aucune primitive autonome supplémentaire**. Elle met à l'épreuve et précise les primitives existantes :

- P02 `RegionMap` : raie comme frontière entre distributions racinaires et champs de direction ;
- P03 `MassHierarchy` et P27 `PanelizedRegion` : grande nappe continue subdivisée en panneaux sans perdre sa continuité ;
- P05 `StrandPath` et P07 `WidthSection` : trajectoires longues, courbure et largeur variable ;
- P10 `OcclusionIntervals` : profondeur locale autour de l'oreille, de la nuque et du corps ;
- P12 `AppearanceStack` et P13 `FiberField` : gradients, bandes de reflets et accents spéculaires en repère surfacique ;
- P14–P17 : forme de repos, dynamique, collisions corporelles et géométrie indépendante de la caméra.

Précisions transversales à conserver : continuité de nappe malgré la subdivision, raie topologique plutôt que trait peint, apparence liée aux coordonnées locales de surface, détail adaptatif selon la distance et collisions avec le corps. La couleur cuivre reste un preset d'apparence, pas une primitive.

## 9. Apport de la référence 06 — carré dégradé et pointes retournées

La référence 06 ne justifie **aucune primitive autonome**. Elle combine des capacités déjà représentées dans le registre :

- P02 `RegionMap` et P03 `MassHierarchy` : couronne, frange rideau, couches latérales et terminaisons ;
- P05 `StrandPath`, P06 `CurveProgram` et P07 `WidthSection` : trajectoires courtes, profils de largeur et courbures variables ;
- P19 `CurlProgram` : C, S, crochet et boucle ouverte, appliqués localement aux extrémités ;
- P10 `OcclusionIntervals` et P11 `NegativeSpaceField` : couches superposées et espaces entre les pointes ;
- P12 `AppearanceStack` et P13 `FiberField` : palette châtain, ombres chocolat, reflets caramel et orientation des fibres ;
- P14–P17 : forme de repos, inertie, collisions et multi-vues.

Précisions transversales à examiner avant tout changement de schéma :

1. Courbure terminale localisée, indépendante de la courbure principale.
2. Profils de longueur et de volume par région anatomique.
3. Deux panneaux frontaux divergents depuis une séparation commune, mais avec trajectoires indépendantes.
4. Couplage dynamique entre pointe et panneau parent.
5. Espaces négatifs réels entre les terminaisons.
6. Adaptation du carré à la tête, aux oreilles, à la mâchoire, au cou et aux épaules.

Ne pas créer `BobGenerator`, `CurtainBangGenerator` ou `OutwardFlipGenerator`. Ce sont des assemblages de primitives et de paramètres locaux.

## 10. Apport de la référence 07 — boucles volumineuses multi-échelles

La référence 07 ne justifie **aucune primitive autonome**. Elle met à l'épreuve des primitives déjà présentes :

- P01–P05 : identité persistante, régions, hiérarchie et trajectoires racinaires ;
- P06 `CurveProgram` et P19 `CurlProgram` : spirales, boucles ouvertes, arcs, S et variations locales de rayon / pas ;
- P20 `CurlMemory` et P14 `RestShape` : forme de repos et restauration après contrainte ;
- P03 `MassHierarchy`, P08 `StrandRole` et P09 `RelationGraph` : groupes de boucles, mèches principales, mèches fines et frisottis ;
- P10 `OcclusionIntervals` et P11 `NegativeSpaceField` : croisements, cavités et porosité ;
- P12 `AppearanceStack` et P13 `FiberField` : pigment cuivré, gradients, reflets courbes, ombres et stries ;
- P15–P17 : dynamique, collisions et cohérence multi-caméra.

Précisions transversales à examiner avant tout changement de schéma :

1. Distribution multi-échelle de rayon, pas, phase et ouverture par région.
2. Corrélation directionnelle des boucles voisines sans répétition mécanique.
3. Paramètres de boucle variables le long d'une même trajectoire.
4. Mémoire de forme distincte de la géométrie dynamique.
5. Densité volumique et espaces négatifs contrôlés à plusieurs échelles.
6. Frisottis fins hiérarchisés et rattachés à leurs groupes parents.
7. Reflets et fibres attachés aux surfaces 3D, non aux coordonnées écran.

Ne pas créer `CurlyHairGenerator`, `RingletGenerator` ou `FrizzGenerator`. Les boucles et frisottis sont des configurations et rôles de trajectoires génériques.

## 11. Apport de la référence 08 — collecte supérieure et boucles périphériques

La référence 08 ne justifie **aucune primitive autonome**. Elle combine des responsabilités déjà présentes :

- P01–P05 : identité persistante, régions, hiérarchie, ancrages racinaires et trajectoires ;
- P06–P10 : courbes, sections, rôles, relations et occlusions ;
- P14–P17 : forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P19–P20 : boucles et mémoire de forme ;
- P21–P23 : collecte, attache distribuée et tension ;
- P25–P26 : libération sélective et mèches échappées.

Précisions transversales à examiner avant toute modification de schéma :

1. Champ de flux continu depuis plusieurs régions racinaires vers une zone de collecte.
2. Mèche à états mixtes : portion collectée, transition courbe et portion bouclée libre.
3. Boucles périphériques dépendantes d'un groupe collecté, mais conservant une mobilité locale.
4. Contraintes d'attache applicables à des intervalles de trajectoire et à plusieurs points.
5. Conservation de RestShape et des identifiants pendant la collecte et la libération.
6. Distribution corrélée des tailles / orientations de boucles avec asymétrie contrôlée.
7. Continuité de l'apparence entre surface lissée, transition et boucle.

Ne pas créer `UpdoGenerator`, `CurlyUpdoGenerator`, `PuffGenerator` ou `GatheredCurlGenerator`. La coiffure est un assemblage générique de collecte, boucles, contraintes et apparence.

## 12. Apport de la référence 09 — tresses plaquées, couronne tressée et longues tresses

La référence 09 ne justifie **aucune primitive autonome supplémentaire**. Elle met fortement à l'épreuve P18 BraidTopology, en combinaison avec les primitives génériques déjà listées :

- P01–P05 : identité persistante, régions, hiérarchie, ancrages et trajectoires ;
- P06–P10 : courbes, sections, rôles, relations et occlusions ;
- P12–P17 : apparence, fibres, forme de repos, dynamique, collisions et géométrie multi-caméra ;
- P18 : brins constitutifs, ordre de passage, croisements, tension et continuité ;
- P21–P29 : collecte, attache, tension, enroulement, libération, panneaux et accessoires.

**Exigences transversales révélées :**

1. Tresse plaquée dont la trajectoire est définie sur une surface anatomique.
2. Transition continue entre portion plaquée et portion libre, sans perte de topologie.
3. Assemblage de plusieurs tresses enroulées / superposées autour d'une région de composition.
4. Jonction progressive de mèches ou brins dans une tresse, avec conservation de leurs identifiants.
5. Dynamique couplée des brins et de la tresse assemblée.
6. Distinction stricte entre libération d'une attache et dé-tressage topologique.
7. Relations de profondeur et collisions avec oreilles, cou, épaules, torse et vêtements.
8. Apparence attachée aux surfaces de chaque brin et aux contacts de croisement.

Ces exigences doivent être confrontées au modèle et au rendu réels avant d'ajouter des champs. Ne pas créer CornrowGenerator, BoxBraidGenerator, BraidedBunGenerator, FeedInBraidGenerator ou un générateur dédié à cette référence. Ce sont des configurations et assemblages de BraidTopology, de trajectoires et de contraintes.

## 13. Apport de la référence 10 — chevelure libre volumineuse et boucles composites

La référence 10 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce et combine les capacités existantes :

- P01–P05 : identité persistante, régions, hiérarchie, ancrages et trajectoires ;
- P06–P08 : courbes composites, sections variables et rôles des mèches ;
- P09–P11 : relations, occlusions et espaces négatifs multi-échelles ;
- P12–P13 : apparence et fibres attachées aux surfaces locales ;
- P14–P17 : forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P19–P20 : boucles et mémoire de forme.

**Exigences transversales révélées ou renforcées :**

1. Courbes composites mélangeant vagues, S, C et boucles ouvertes sur une même mèche.
2. Paramètres de courbure variables par intervalle de trajectoire.
3. Distribution multi-échelle des rayons, amplitudes, phases et ouvertures.
4. Corrélation directionnelle des mèches voisines avec asymétrie contrôlée.
5. Hiérarchie entre mèches porteuses, secondaires et filaments périphériques.
6. Espaces négatifs contrôlés à l'échelle des boucles, groupes et masses.
7. Sections rubanées / aplaties avec torsion locale.
8. Distinction entre mèches de contour, fibres et accents graphiques.
9. Séparation du pigment, de l'éclairage coloré et du color grading.
10. Forme de repos et dynamique séparées pour rotation, gravité et vent.

Ne pas créer WildHairGenerator, MessyHairGenerator, VoluminousHairGenerator ou FlyawayGenerator. Ces apparences sont des assemblages de courbes, rôles, relations, sections, espaces et paramètres d'apparence / dynamique.

## 14. Anti-patterns à interdire

- Un générateur séparé par nom de coiffure.
- Un booléen global \`isTied\` pour une coiffure pouvant être partiellement attachée.
- Un seul point d'attache pour une collecte distribuée.
- Un chignon représenté par une sphère avec des lignes décoratives.
- Une frange représentée par une plaque unique.
- Une symétrie miroir obligatoire.
- Des mèches libres sans identité persistante.
- Des accessoires peints dans la texture plutôt qu'ancrés.
- Des reflets en coordonnées écran.
- Une transformation attaché / détaché qui remplace les mèches au lieu de contraindre les mêmes.
- L'ajout de champs redondants sans audit du schéma canonique.

## 15. Prochaine tâche d'architecture recommandée

Après quelques références supplémentaires, effectuer un audit ciblé du graphe réel de composition :
1. inventorier les types et schémas existants ;
2. mapper chaque primitive P01–P29 vers les types / fonctions existants ;
3. classer : couvert, partiel, absent, redondant, mal intégré ;
4. tracer les données depuis le profil jusqu'au rendu final ;
5. vérifier par tests et images si la capacité est visible ;
6. proposer uniquement les extensions minimales nécessaires.

**Aucune primitive de ce registre ne doit être déclarée implémentée sur la seule base de sa présence dans ce document.**


## 15. Apport de la référence 11 — rubans sculpturaux et halo de filaments

La référence 11 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce plusieurs responsabilités génériques déjà présentes :

- P03 \`MassHierarchy\` et P08 \`StrandRole\` : distinguer rubans porteurs, mèches secondaires, mèches fines autonomes, fibres surfaciques et accents de rendu ;
- P05 \`StrandPath\`, P06 \`CurveProgram\` et P07 \`WidthSection\` : trajectoires composites, sections rubanées, largeur / épaisseur indépendantes et torsion locale ;
- P09 \`RelationGraph\`, P10 \`OcclusionIntervals\` et P11 \`NegativeSpaceField\` : croisements, profondeurs locales, cavités de boucles et ouvertures du halo ;
- P12 \`AppearanceStack\` et P13 \`FiberField\` : reflets larges sur les rubans, détails fins sur les surfaces, ombres de contact et séparation pigment / éclairage ;
- P14–P17 : forme de repos, dynamique différenciée, collisions anatomiques et géométrie spatiale indépendante de la caméra ;
- P19–P20 : boucles ouvertes, retours, spirales partielles et mémoire de forme.

**Exigences transversales révélées / renforcées :**

1. Double contour : enveloppe des masses principales et halo de filaments, avec densités et budgets séparés.
2. Taxonomie des détails fins : mèche autonome avec trajectoire, fibre attachée à une surface, ou accent graphique de rendu.
3. Sections rubanées non circulaires avec largeur, épaisseur, orientation et torsion indépendantes.
4. Courbes composites sculpturales mélangeant arcs, C, S, boucles ouvertes et retours sur une même trajectoire.
5. Variations corrélées entre boucles d'un groupe sans répétition mécanique.
6. Dynamique différenciée entre rubans porteurs, boucles secondaires et filaments fins.
7. Apparence attachée aux surfaces locales : reflets larges, traits fins, ombres de contact et pigment distinct de l'éclairage.
8. Halo réellement 3D, dont les trajectoires restent cohérentes en rotation et multi-caméra.

Ne pas créer \`SculpturalCurlGenerator\`, \`HaloHairGenerator\`, \`FlyawayHaloGenerator\`, \`RibbonCurlGenerator\` ou \`DollHairGenerator\`. Ces résultats doivent être composés à partir des primitives génériques.



## 16. Apport de la référence 13 — volumes lobés compacts et régimes de forme mixtes

La référence 13 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce des responsabilités génériques :

- P02 \`RegionMap\` : distribution régionale de densité et séparation des régimes front / côtés ;
- P03 \`MassHierarchy\` : enveloppe, groupes volumétriques, amas et unités de surface ;
- P05–P07 : trajectoires et sections de la nappe frontale et des mèches échappées ;
- P08 \`StrandRole\` : volume compact, unité lobée, panneau lisse et mèche échappée ;
- P09–P11 : voisinage, recouvrement, occlusion et espaces négatifs ;
- P12–P13 : apparence stylisée et détails surfaciques ;
- P14–P17 : forme de repos, cohésion dynamique, collisions et géométrie multi-caméra ;
- P19–P20 : courbure et mémoire de forme si une représentation détaillée des unités bouclées est nécessaire ;
- P29 \`AccessoryAnchor\` : accessoire externe séparé du graphe capillaire.

**Exigences transversales révélées / renforcées :**

1. Volume lobé multi-échelle : enveloppe, groupes compacts, unités de surface et mèches échappées.
2. Distribution corrélée des unités : tailles, orientation, compacité et chevauchement gouvernés par les groupes, non par du bruit indépendant.
3. Topologie microscopique non présumée : une apparence bouclée stylisée ne prouve pas une hélice complète pour chaque lobe.
4. Régimes de forme mixtes : volume compact, panneau lisse et mèches fines libres dans une même coiffure.
5. Cohésion dynamique hiérarchique : masses collectives et déformations locales, sans simulation indépendante de chaque unité.
6. Espaces négatifs structurés : creux irréguliers produits par les volumes et leurs occlusions.
7. Accessoire externe ancré : géométrie, matériau, profondeur et ancrage séparés du graphe de mèches.

Ne pas créer \`AfroGenerator\`, \`CloudHairGenerator\`, \`CoilClusterGenerator\`, \`PuffHairGenerator\` ou un générateur propre à cette image. Ces résultats doivent provenir de la composition des primitives génériques et de profils de paramètres.

**Limite de preuve :** les formes lobées sont observées, mais leur topologie microscopique réelle reste indéterminée. Ne pas transformer une hypothèse de représentation en fait anatomique.


## 17. Apport de la référence 14 — boucles serrées et accessoires dynamiques indépendants

La référence 14 ne justifie **aucune primitive capillaire autonome supplémentaire**. Elle constitue un cas de validation renforcé pour :

- P03, P05–P07 : hiérarchie, trajectoires enroulées et sections des boucles serrées ;
- P09–P11 : relations, occlusions et cavités entre boucles ;
- P12–P13 : reflets localisés, ombres profondes et détails surfaciques ;
- P14–P17 : forme de repos, cohésion des groupes, collisions et géométrie multi-caméra ;
- P29 \`AccessoryAnchor\` : ancrages d'accessoires externes.

**Exigence architecturale à expliciter : séparer les systèmes attachés.**

1. Le graphe capillaire contient les régions, masses, groupes et boucles.
2. Les assemblages d'accessoires capillaires (fleurs, feuillages, épingles, chaînes perlées) sont des objets indépendants, ancrés à la tête ou à des éléments capillaires.
3. Les bijoux du cou et les ornements de vêtement appartiennent au graphe du corps / vêtement, pas au graphe capillaire.
4. Chaque système conserve son matériau, ses collisions et sa dynamique. Une chaîne perlée pend comme une chaîne ; elle ne doit pas hériter du comportement d'une mèche.
5. Les boucles doivent être individuellement lisibles sans répétition mécanique, avec densité et variations corrélées par groupe.

**Ne pas créer** de générateur floral, perlé ou propre à cette coiffure. Les objets décoratifs doivent réutiliser un système d'accessoires et d'ancrages générique, tandis que les cheveux utilisent la grammaire commune.

**Limite de preuve :** la vue est frontale et monochrome. Couleurs réelles, structure arrière, racines exactes, fixation précise des fleurs et propriétés physiques ne sont pas déductibles.


## 18. Apport de la référence 15 — composition attachée par rassemblement, repli et maintien

La référence 15 ne justifie pas un générateur spécialisé de double chignon. Elle renforce les capacités génériques P02–P03, P05–P07, P09–P12, P14–P17 et P29.

**Exigence de composition à rendre explicite :** représenter le passage de mèches sources à une coiffure attachée au moyen de relations et contraintes explicites :
- \`flowsToward\` : direction des nappes vers une zone de rassemblement ;
- \`gathersAt\` : convergence de plusieurs groupes ;
- \`wrapsAround\` : enroulement autour d'un noyau ;
- \`foldsOver\` : repli avec continuité de la mèche ;
- \`crossesOver\` / \`crossesUnder\` : ordre spatial des croisements ;
- \`compressedBy\` : compression locale par une attache ;
- \`anchoredAt\` : ancrage et maintien.

La transformation libre → attaché doit préserver les identités, racines, propriétés de matière et formes de repos des mèches. La transformation inverse libère les contraintes et restaure progressivement une forme de repos plausible. La référence ne révèle pas la forme détachée exacte : elle ne doit pas être inventée comme fait observé.

Les rubans textiles sont des accessoires indépendants (P29), avec géométrie, matériau, tension, plis, ancrages et collisions propres. Ils ne doivent pas être peints sur les cheveux.

Ne pas créer \`DoubleBunGenerator\`, \`TwinBunGenerator\` ou une exception propre à cette référence. Les deux chignons doivent émerger de la composition commune.

**Limite de preuve :** les volumes internes, les fixations cachées, la géométrie arrière et la réponse physique réelle ne sont pas visibles dans cette vue.


## 19. Apport de la référence 16 — section capillaire orientée non circulaire

La référence 16 renforce P03, P05–P07, P09–P12 et P14–P17. Elle met en évidence une exigence générique importante pour la représentation des mèches :

**Une mèche doit pouvoir être une surface balayée à section orientée, et non uniquement une courbe épaissie par un tube circulaire.**

Le modèle doit pouvoir distinguer :
- ligne médiane 3D ;
- largeur et épaisseur variables ;
- profil de section ;
- orientation locale de section ;
- torsion de section ;
- courbure de trajectoire ;
- faces, bords et normales de surface ;
- continuité de surface et profil de pointe.

La trajectoire de boucle et la rotation de la section sont deux degrés de liberté distincts. Une mèche peut s'enrouler sans tourner sa section, ou tourner sa section sans former une boucle.

Les boucles sculpturales révèlent également le rôle des espaces négatifs : les cavités doivent résulter de la géométrie, de la profondeur, des occlusions et de la lumière, et non d'aplats sombres peints.

**Primitive / capacité à valider :** surface capillaire à section orientée variable le long d'un chemin 3D. Cette capacité est transversale aux mèches rubanées, replis, volutes, boucles et torsions ; elle ne justifie pas un générateur propre à la référence.

Ne pas créer \`SculpturalCurlGenerator\`, \`BlondeCrownGenerator\` ou un générateur par type de boucle.

**Limite de preuve :** la vue frontale ne révèle pas la profondeur arrière, les racines exactes, les sections cachées ni la technique certaine de la bande segmentée temporale. Les propriétés dynamiques restent à tester.


## 20. Apport de la référence 17 — distribution hiérarchique multi-échelle des boucles

La référence 17 renforce les capacités de silhouette, de hiérarchie des masses, de trajectoire, de section, de densité, d'occlusion et d'apparence. Elle apporte un cas de validation pour les coiffures courtes très volumineuses, construites par boucles de tailles et de rôles différents.

**Règle de composition à expliciter :** distribuer les unités capillaires à plusieurs échelles selon leur fonction :
- grandes mèches directrices qui établissent la silhouette et les flux dominants ;
- boucles / groupes moyens qui construisent le volume ;
- petites boucles qui enrichissent localement et remplissent certains intervalles ;
- détails fins éventuels, subordonnés à la lecture des masses.

Cette distribution doit rester non uniforme, contrôlée et déterministe. Elle dépend de la silhouette cible, de la densité régionale, des trajectoires et des relations spatiales. Elle ne doit pas devenir une hiérarchie rigide propre aux cheveux bouclés courts.

Les spirales, anneaux, boucles ouvertes, courbes en S et balayages restent des configurations de chemins et de sections communes ; ils ne justifient pas des générateurs autonomes par forme.

Ne pas créer \`CopperCurlyBobGenerator\`, \`RingletHairGenerator\` ou une exception propre à la référence 17.

**Limite de preuve :** la vue ne révèle pas les racines individuelles, la structure arrière, la nature certaine de l'élément sombre en arc ni le comportement dynamique réel.


## 21. Apport de la référence 18 — volumes lobés cohérents et validation multi-vues

La référence 18 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce les capacités déjà présentes :

- P02 `RegionMap` et P03 `MassHierarchy` : segmentation régionale, grandes masses, groupes et unités lobées ;
- P05–P07 : trajectoires et sections si certaines unités doivent être représentées comme mèches explicites ;
- P09–P11 : voisinage, recouvrement, occlusion et espaces négatifs entre les lobes ;
- P12–P13 : apparence picturale, variations de valeur et détails surfaciques ;
- P14–P17 : forme de repos, cohésion dynamique, collisions et géométrie indépendante de la caméra ;
- P29 `AccessoryAnchor` : bande / textile de tête, fleurs et ornements séparés du graphe capillaire.

**Exigences transversales révélées ou renforcées :**

1. Cohésion hiérarchique entre grandes masses, groupes lobés et unités locales ; éviter une juxtaposition de sphères indépendantes.
2. Distribution multi-échelle, corrélée et non uniforme des tailles, orientations, espacements et recouvrements.
3. Espaces négatifs issus de la géométrie et des occlusions, et non de traits sombres peints.
4. Séparation entre apparence lobée observée et topologie microscopique supposée : ne pas imposer une boucle hélicoïdale à chaque unité.
5. Séparation du graphe capillaire et des accessoires de tête, avec ancrages, matériaux, motifs, collisions et occlusions propres.
6. Validation multi-vues depuis un même graphe spatial : silhouette, profondeur, accessoires et ombrage doivent rester cohérents en face, profil et trois-quarts.
7. Distinguer les vraies vues d'un même modèle des variantes de design dans une planche composite ; ne pas traiter toutes les vignettes comme des caméras calibrées.

Ne pas créer `TurquoiseAfroGenerator`, `CloudHairGenerator`, `LobedHairGenerator` ou `HeadwrapHairGenerator`. La référence constitue un cas de validation multi-vues et multi-échelles, pas une nouvelle famille de générateurs.

**Limite de preuve :** la topologie des lobes, la structure arrière complète, les racines, la fixation exacte du textile et la continuité stricte entre vignettes restent inconnues.



## 22. Apport de la référence 20 — mèches de contour, ombres projetées et éclairage traversant

La référence 20 ne justifie **aucune primitive capillaire autonome supplémentaire**. Elle constitue surtout un cas de validation pour l'interaction entre géométrie des mèches, profondeur, lumière et peau :

- P02–P03 : régions visibles et hiérarchie entre masse principale, groupes latéraux, mèches de contour et éléments fins ;
- P05–P08 : trajectoires ondulées, sections effilées et distinction des rôles ;
- P09–P11 : occlusions locales, croisements et espaces négatifs entre mèches ;
- P12–P13 : séparation pigment / éclairage / ombre / color grading, reflets anisotropes et détails surfaciques ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions anatomiques et géométrie indépendante de la caméra.

**Exigences transversales révélées ou renforcées :**

1. Taxonomie stricte entre mèche autonome (trajectoire et pointe propres), fibre attachée à une surface et accent graphique de rendu.
2. Ombres portées des cheveux sur la peau et sur les autres mèches, cohérentes avec la géométrie et la source lumineuse.
3. Ordre d'occlusion variable le long d'une même trajectoire, et non seulement ordre global de calques.
4. Apparence calculée en repère local de surface : reflets, anisotropie et fibres ne doivent pas glisser avec la caméra.
5. Séparation entre pigment intrinsèque, lumière chaude, ombres profondes et color grading ; une zone sombre ou dorée dans une illustration fortement éclairée ne prouve pas une teinture différente.
6. Continuité des trajectoires hors du cadre caméra, sans fermeture artificielle au bord de l'image.
7. Gestion distincte de l'opacité de surface, des fibres et des traits de rendu.
8. Simulation hiérarchique : masses porteuses, mèches secondaires et filaments ne requièrent pas le même budget dynamique.

Ne pas créer `SunlitBlondeHairGenerator`, `GoldenHairGenerator`, `BacklitHairGenerator` ou `AnimeHairShadowGenerator`. Ce sont des cas de composition et d'éclairage de la grammaire commune.

**Limite de preuve :** l'image est un gros plan statique sous lumière chaude très directionnelle. La couleur de base exacte, les racines, l'arrière de la coiffure, la géométrie complète et le mouvement ne sont pas déterminables. Les exigences ci-dessus ne prouvent aucune implémentation existante.


## 23. Apport de la référence 19 — ondulations longues, volume racinaire et filaments périphériques

La référence 19 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce et combine les responsabilités existantes :

- P02 `RegionMap` et P03 `MassHierarchy` : couronne soulevée, distribution asymétrique des masses et hiérarchie entre enveloppe, groupes et mèches ;
- P05–P08 : trajectoires composites en S/C, sections variables, rôles distincts des mèches porteuses, secondaires et périphériques ;
- P09–P11 : croisements, occlusions locales, relations avec le visage et espaces négatifs entre mèches ;
- P12–P13 : reflets multi-échelles, anisotropie, fibres orientées et séparation pigment / lumière / ombre ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions avec le corps et géométrie indépendante de la caméra.

**Exigences transversales révélées ou renforcées :**

1. Séparer le soulèvement des racines et de la couronne du volume des longueurs pendantes.
2. Distribuer les flux depuis la raie de façon asymétrique et continue.
3. Autoriser les courbes composites S/C, les inflexions et les retours avec paramètres variables le long d'une même mèche.
4. Préserver la cohésion des groupes sans fusionner les mèches en une masse unique.
5. Distinguer mèche autonome, fibre attachée à une surface et accent graphique.
6. Calculer reflets et ombres de contact à plusieurs échelles dans le repère local des surfaces.
7. Donner aux filaments périphériques une identité, une trajectoire et un budget de rendu distincts.
8. Valider les contacts avec joues, oreilles, cou, épaules et vêtements, ainsi que les rotations multi-caméra.

Ne pas créer `LongWavyBrownHairGenerator`, `VoluminousBrunetteGenerator`, `SwoopyHairGenerator` ou `FlyawayGenerator`. La référence est un assemblage de capacités génériques, pas une nouvelle famille de générateurs.

**Limite de preuve :** l'image est une vue statique stylisée. La géométrie arrière, les racines cachées, le nombre exact de mèches, la topologie des ondulations et la réponse dynamique ne sont pas déterminables. Les exigences ne prouvent aucune implémentation existante.


## 24. Apport de la référence 21 — collecte arrière avec groupes frontaux libres

La référence 21 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce les responsabilités existantes de collecte, de contrainte, de trajectoire et de composition hiérarchique :

- P02–P03 : régions et hiérarchie entre nappes de couronne, chignon, frange, mèche temporale et filaments ;
- P04–P07 : ancrages racinaires, trajectoires persistantes, courbes composites et sections variables ;
- P08–P10 : rôles distincts, croisements et occlusions locales ;
- P12–P17 : apparence, fibres, forme de repos, dynamique, collisions et cohérence multi-caméra ;
- P21–P26 : convergence, attache distribuée, tension, enroulement, libération sélective et mèches échappées ;
- P29 : accessoires externes indépendants du graphe capillaire.

**Exigence transversale mise en évidence : contrainte partielle le long d'une trajectoire.**

1. Une mèche peut être retenue dans une région et libre dans une autre.
2. La transition entre partie contrainte et partie libre doit être continue, paramétrable et temporellement stable.
3. Les groupes frontaux / temporaux peuvent rester libres pendant que les nappes de couronne sont collectées.
4. Le rassemblement et le chignon doivent préserver les identifiants des mèches, leurs sections et leurs propriétés d'apparence.
5. Les replis et croisements du chignon exigent un ordre de profondeur local, et non un empilement global de calques.
6. Les filaments périphériques doivent conserver leur identité et une dynamique plus légère que les masses porteuses.
7. Les bijoux et autres objets externes restent dans leurs systèmes propres, avec ancrage et collisions inter-systèmes.

Cette exigence doit être confrontée au modèle de contraintes existant avant d'ajouter des champs : ne pas créer un booléen global `isTied` ni dupliquer l'état attaché dans chaque générateur.

Ne pas créer `MintBunGenerator`, `AnimeUpdoGenerator`, `BangsAndBunGenerator` ou un générateur dédié à cette référence. La coiffure est une composition générique de collecte, de contraintes locales, de replis et de sous-graphes libres.

**Limite de preuve :** la vue ne révèle ni les racines cachées, ni l'ordre complet des croisements, ni la fixation exacte du chignon, ni la géométrie arrière. La dynamique et l'implémentation moteur ne sont pas démontrées.

## 25. Apport de la référence 22 — chevelure sombre brillante et accessoires multi-systèmes

La référence 22 ne justifie **aucune primitive capillaire autonome supplémentaire**. Elle renforce les responsabilités existantes :
- P02–P03 : régions, masses, frange stratifiée, mèches temporales et groupes latéraux ;
- P05–P11 : trajectoires persistantes, sections, rôles, relations, occlusions et espaces négatifs ;
- P12–P13 : pigment sombre, reflets multi-échelles, anisotropie, fibres et séparation stricte entre couleur intrinsèque et éclairage chaud ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions et géométrie indépendante de la caméra ;
- P29 `AccessoryAnchor` : ancrage d'accessoires externes, à étendre par composition hiérarchique d'objets et relations inter-systèmes.

**Exigence transversale majeure : composer plusieurs graphes indépendants dans une même scène.**
1. Graphe capillaire : masses, panneaux de frange, mèches latérales, filaments et trajectoires.
2. Graphe d'accessoires attachés : support de tête, fleurs, gemmes, pièces métalliques, chaînes et éléments décoratifs.
3. Graphe du corps / vêtement : anatomie, bijoux corporels et ornements vestimentaires.
4. Graphe de scène : papillons ou autres éléments qui peuvent être en vol et indépendants du personnage.

La proximité visuelle ne crée pas de parentage. Chaque système conserve son identité, son matériau, ses transformations, ses collisions, ses occlusions et sa dynamique. Les liens entre graphes sont explicites : ancrage, contact, occlusion, collision ou suivi de transformation.

**Exigences d'apparence renforcées :**
- reflets larges sur les masses et accents fins sur les mèches, calculés dans le repère local des surfaces ;
- séparation pigment / éclairage chaud / ombre / rim light / color grading ;
- distinction entre opacité capillaire, opacité des filaments et transmission éventuelle des ailes ;
- matériaux propres aux cheveux, fleurs, métaux, gemmes, chaînes et ailes.

**Ne pas créer** `BlackGlossyHairGenerator`, `ButterflyHairGenerator` ou `FloralHeadpieceGenerator`. La coiffure utilise la grammaire commune ; les objets décoratifs utilisent un système d'accessoires générique ; les éléments volants appartiennent au graphe de scène.

**Limite de preuve :** la structure arrière, les racines, les fixations exactes et le statut de chaque papillon ne sont pas déterminables depuis cette vue. Cette référence ne prouve aucune implémentation ni aucun comportement dynamique.

## 26. Apport de la référence 23 — chevelure aérienne, filaments et contre-jour

La référence 23 ne justifie **aucune primitive capillaire autonome supplémentaire**. Elle renforce :
- P02–P03 : silhouette irrégulière, couronne soulevée et hiérarchie multi-échelle ;
- P05–P08 : courbes composites, sections rubanées / fines et rôles distincts des nappes, mèches et filaments ;
- P09–P11 : croisements locaux, occlusions variables et espaces négatifs entre trajectoires ;
- P12–P13 : apparence blanc ivoire / argent, reflets multi-échelles, fibres et séparation pigment / contre-jour / ombre / rim light ;
- P14–P17 : forme de repos, inertie hiérarchique, collisions et cohérence multi-caméra ;
- P29 et le graphe de scène : séparation entre accessoires attachés et éléments flottants externes.

**Exigence transversale renforcée : coexistence de plusieurs niveaux de représentation capillaire.**
1. Nappes ou masses porteuses qui établissent le volume.
2. Mèches secondaires rubanées qui construisent les plis et les boucles.
3. Filaments périphériques très fins qui prolongent la silhouette et peuvent former de grandes boucles ouvertes.
4. Fibres et accents graphiques qui décrivent la surface ou la lumière sans être nécessairement des mèches autonomes.

La classification entre mèche, fibre et accent doit pouvoir rester incertaine lorsque l'image ne révèle pas la géométrie. Une ligne visible ne doit pas être automatiquement promue en objet 3D indépendant.

**Exigences d'apparence :** le contre-jour peut effacer localement les séparations sans rendre la chevelure globalement transparente. Il faut séparer pigment clair, demi-teintes froides, ombres de repli, reflets larges, accents fins et rim light. Les espaces entre mèches doivent rester géométriques et ne pas être simulés par une baisse globale d'alpha.

**Séparation des systèmes de scène :** plumes, fleur tenue, ornements vestimentaires et particules lumineuses ne sont pas des cheveux. Ils conservent leurs graphes, matériaux, attaches, collisions et dynamiques propres. La proximité ou la similitude de couleur ne crée pas de parentage.

Ne pas créer `WhiteAerialHairGenerator`, `FlyawayHairGenerator`, `BacklitHairGenerator` ou un générateur propre à cette illustration. La référence est un cas de validation combinant géométrie capillaire multi-échelle, rendu lumineux et objets de scène indépendants.

**Limite de preuve :** l'image est statique et fortement éclairée. Les racines cachées, la structure arrière, le nombre exact de mèches, le vent, les paramètres physiques et la couleur sous lumière neutre restent inconnus. Cette entrée ne prouve aucune implémentation ni aucun rendu du moteur.


## 27. Apport de la référence 32 — couronne sculpturale et côtés très courts

La référence 32 ne justifie **aucune primitive autonome supplémentaire**. Elle combine des responsabilités existantes :
- P02 `RegionMap` : régions capillaires avec longueurs, densités et régimes de représentation distincts ;
- P03 `MassHierarchy` et P08 `StrandRole` : enveloppe supérieure, groupes directeurs, rubans secondaires, détails de surface et région latérale courte ;
- P04–P07 : ancrages, trajectoires courbes, sections rubanées, largeur et effilement ;
- P09–P11 : chevauchements locaux, occlusions, espaces négatifs et cohérence de silhouette ;
- P12–P13 : pigment platine, sous-tons, éclairage rose, ombres, reflets et stries surfaciques ;
- P14–P17 : forme de repos, dynamique différenciée, collisions anatomiques et géométrie indépendante de la caméra ;
- P29 : séparation des bijoux et autres accessoires externes.

**Exigence transversale nouvelle à expliciter : coexistence de régimes régionaux différents dans une même coiffure.** La couronne peut être composée de mèches / rubans sculpturaux explicites tandis que les côtés sont représentés comme une couche courte, dense et proche du cuir chevelu. Le système ne doit ni transformer les côtés en petites copies des mèches du dessus, ni fusionner toute la coiffure en un seul volume uniforme.

À valider :
1. transition de longueur et de densité entre couronne, tempes et régions latérales ;
2. continuité des racines et attache au crâne en rotation ;
3. hiérarchie des pointes et des rubans supérieurs ;
4. section orientée et torsion distinctes de la courbure de trajectoire ;
5. ordre d'occlusion local entre mèches ;
6. séparation pigment platine / éclairage rose / ombres mauves / reflets ;
7. budget dynamique différent entre mèches supérieures et cheveux courts latéraux.

Ne pas créer `PlatinumPixieGenerator`, `WhiteHairGenerator`, `UndercutGenerator` ou `SculptedShortHairGenerator`. Cette référence est un cas de validation pour la composition régionale de la grammaire commune.

**Limite de preuve :** la vue ne révèle pas la géométrie arrière, les racines cachées, la coupe exacte ni le mouvement. Le registre ne prouve aucune implémentation existante.


## 28. Apport de la référence 33 — coexistence de topologies de tressage

La référence 33 ne justifie **aucune primitive autonome supplémentaire**. Elle met fortement à l'épreuve P18 `BraidTopology`, en combinaison avec :
- P01–P03 : identité persistante, régions du cuir chevelu et hiérarchie des groupes ;
- P04–P07 : racines, trajectoires, courbes et sections ;
- P09–P11 : relations, croisements, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie multi-caméra ;
- P21–P26 : collecte, attache distribuée, tension, enroulement et libération ;
- P29 : accessoires externes attachés aux tresses ou au corps.

**Exigence transversale renforcée : plusieurs régimes topologiques dans une même coiffure.** La référence semble combiner tresses plaquées au cuir chevelu, tresses libres pendantes, unités torsadées et groupes relevés / repliés sur la couronne. La distinction exacte entre certaines torsades et tresses reste à confirmer par des vues supplémentaires.

À auditer dans P18 avant toute évolution de schéma :
1. nombre et identité persistante des brins constitutifs ;
2. ordre de passage, phase et sens des croisements ;
3. tresse plaquée sur une surface anatomique et transition vers une portion libre ;
4. tresse libre avec cohésion dynamique de l'ensemble et déformation locale des brins ;
5. distinction entre tresse multi-brins et torsade hélicoïdale ;
6. repli / collecte d'une tresse sans perdre ses identifiants ni sa topologie ;
7. occlusion variable le long des trajectoires ;
8. collision avec tête, oreilles, cou, épaules, vêtements et autres tresses ;
9. reflets, ombres de contact et anisotropie liés aux surfaces et aux croisements ;
10. accessoires positionnés le long d'une tresse dans un graphe indépendant.

Ne pas créer `CornrowGenerator`, `BoxBraidGenerator`, `RopeTwistGenerator` ou `BraidedBunGenerator`. Ce sont des configurations de topologie, de trajectoires et de contraintes génériques.

**Limite de preuve :** la vue statique ne révèle pas les racines cachées, la structure arrière, le nombre exact de brins, la topologie de toutes les unités ni le comportement dynamique. Cette entrée ne prouve aucune implémentation existante.


## 29. Apport de la référence 34 — noyau volumique, groupes rayonnants et frange latérale

La référence 34 ne justifie **aucune primitive autonome supplémentaire**. Elle renforce la composition multi-régime de la grammaire commune :
- P02–P03 : coexistence de régions courtes et longues, noyau dense, groupes divergents et frange ;
- P04–P08 : ancrages, trajectoires composites, sections rubanées, effilement et rôles hiérarchisés ;
- P09–P11 : croisements locaux, occlusions par intervalles et espaces négatifs géométriques ;
- P12–P13 : pigment ivoire, demi-teintes, reflets multi-échelles, anisotropie, fibres et ombres de contact ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions anatomiques et géométrie multi-caméra.

**Exigence transversale renforcée : une chevelure peut associer un noyau dense, des groupes rayonnants à longue portée, des rubans secondaires croisés, des filaments périphériques et une frange retombante.** Chaque niveau conserve son identité, sa section, sa profondeur et son budget dynamique. La région latérale courte ne doit pas être convertie en petites copies des mèches supérieures.

À vérifier :
1. divergence corrélée mais non uniforme depuis les régions racinaires ;
2. continuité des trajectoires hors du cadre ;
3. courbure du chemin et torsion de section indépendantes ;
4. ordre de profondeur local et variable le long des mèches ;
5. transition entre masse, ruban et filament ;
6. séparation pigment ivoire / éclairage coloré / ombres / color grading ;
7. occlusion correcte de la frange sur le visage ;
8. stabilité des racines en rotation et inertie différenciée des groupes.

Ne pas créer `WhiteSpikyHairGenerator`, `StarburstHairGenerator`, `WindblownAnimeHairGenerator` ou `PlatinumFringeGenerator`. Il s'agit d'un cas de composition et de validation de primitives existantes.

**Limite de preuve :** une image statique ne révèle ni les racines cachées, ni la structure arrière, ni les forces, ni la dynamique réelle. Cette entrée ne prouve aucune implémentation ou aucun rendu moteur.


## 30. Apport de la référence 37 — boucles serrées brillantes et parure florale indépendante

La référence 37 ne justifie **aucune primitive capillaire autonome supplémentaire**. Elle combine et met à l'épreuve :
- P01–P03 : identité persistante, régions et hiérarchie entre enveloppe, masses, groupes bouclés et unités locales ;
- P04–P08 : racines, trajectoires, courbes composites, sections variables et rôles des boucles porteuses / secondaires / périphériques ;
- P09–P11 : voisinage, croisements, occlusions locales et cavités entre boucles ;
- P12–P13 : pigment sombre, reflets gris argentés, anisotropie, fibres, ombres de contact et séparation pigment / éclairage ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions anatomiques et géométrie multi-caméra ;
- P19–P20 : spirales, boucles serrées / ouvertes et mémoire de forme ;
- P29 : ancrage d'accessoires externes dans un graphe distinct.

**Exigences transversales renforcées :**
1. Distribution multi-échelle des rayons, ouvertures, phases et orientations de boucles, corrélée par groupe sans répétition mécanique.
2. Coexistence de boucles porteuses, boucles secondaires, mèches de contour et fibres / accents surfaciques.
3. Courbure de trajectoire, orientation et torsion de section indépendantes.
4. Ordre d'occlusion variable le long des boucles et espaces négatifs issus de la géométrie.
5. Reflets argentés calculés sur les surfaces locales, distincts du pigment noir, des ombres et des fibres.
6. Ombres de contact entre boucles et ombres portées sur la peau.
7. Graphe de parure indépendant : fleurs, pièces métalliques, perles, chaînes et pendants ont leurs matériaux, ancrages, collisions et dynamiques propres.
8. Validation conjointe de la chevelure, du visage, des oreilles, du cou, des vêtements et des accessoires en rotation multi-caméra.

Ne pas créer `BlackRingletHairGenerator`, `GlossyCurlyHairGenerator` ou `GoldenFlowerHairGenerator`. Les boucles sont des configurations des primitives communes ; les ornements relèvent d'un système générique d'accessoires.

**Limite de preuve :** la vue fixe ne révèle ni les racines et la topologie arrière, ni la fixation exacte de la parure, ni le pigment sous lumière neutre, ni la dynamique réelle. Cette entrée ne prouve aucune implémentation ou capacité de rendu du moteur.

## 31. Apport de la référence 38 — rubans ondulés turquoise et filaments périphériques

La référence 38 ne justifie **aucune primitive capillaire autonome supplémentaire**. Elle combine les responsabilités existantes :
- P01–P03 : graphe persistant, régions et hiérarchie masses → groupes → rubans → mèches → filaments ;
- P04–P08 : racines, trajectoires longues, courbes ondulées, sections aplaties et rôles compositionnels ;
- P09–P11 : croisements, occlusions locales et espaces négatifs ;
- P12–P13 : pigment turquoise, gradients longitudinaux, reflets directionnels, fibres et ombres ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions et géométrie multi-caméra ;
- P29 : système d'accessoires séparé, uniquement en cas d'attache explicite.

**Exigences transversales renforcées :**
1. Coexistence de rubans larges, mèches secondaires et filaments fins dans un même graphe hiérarchique.
2. Courbure de trajectoire, orientation et torsion de section indépendantes.
3. Ondulations non périodiques, inflexions et courbures terminales localisées.
4. Occlusion variable le long d'une même trajectoire.
5. Séparation stricte entre pigment, gradient longitudinal, éclairage, reflets et accents graphiques.
6. Reflets multi-échelles liés aux surfaces 3D, non aux coordonnées écran.
7. Distinction entre filament autonome, fibre surfacique, trait esquissé et espace vide.
8. Continuité des mèches au-delà du cadrage et cohérence lors des rotations de caméra.
9. Dynamique hiérarchique : les filaments restent liés au comportement de leurs groupes parents.

Ne pas créer `TurquoiseHairGenerator`, `LongWavyHairGenerator` ou `WindblownHairGenerator`. Cette référence est un cas de composition et de validation de la grammaire commune.

**Limite de preuve :** la vue fixe ne révèle ni les racines cachées, ni la topologie arrière, ni les forces qui produisent le mouvement apparent. Cette entrée ne prouve aucune implémentation ou capacité de rendu du moteur.


## 32. Apport de la référence 39 — chevelure rouge-rose brillante et frange stratifiée

La référence 39 ne justifie **aucune primitive autonome supplémentaire**. Elle combine et met à l'épreuve :
- P01–P03 : identité persistante, régions et hiérarchie entre couronne, masses latérales, panneaux de frange, mèches et filaments ;
- P04–P08 : ancrages, trajectoires convergentes, courbes longues, sections rubanées, effilement et rôles ;
- P09–P11 : relations de voisinage, croisements, occlusions locales et espaces négatifs ;
- P12–P13 : pigment rouge saturé, gradients longitudinaux, reflets spéculaires multi-échelles, ombres et fibres ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions anatomiques et géométrie multi-caméra ;
- P29 et les graphes externes : séparation des cheveux, lunettes, bijoux, vêtements et effets de scène.

**Exigences transversales renforcées :**
1. Reflets spéculaires larges, étroits et ponctuels distribués sur des échelles distinctes, attachés aux surfaces 3D.
2. Séparation du pigment rouge / magenta, des gradients, de l'éclairage coloré, des ombres et des accents graphiques.
3. Couronne à flux convergents, sans symétrie radiale forcée.
4. Frange composée de panneaux et mèches indépendants, avec pointes effilées et profondeur variable.
5. Coexistence de nappes porteuses, rubans, mèches fines, filaments et fibres surfaciques.
6. Relations de collision et d'occlusion avec visage, lunettes, oreilles, cou et vêtements, sans déduire d'attache de la proximité.
7. Validation de la matière et de la géométrie sous plusieurs éclairages et angles de caméra.

Ne pas créer RedGlossyHairGenerator, RubyHairGenerator ou LongRedHairGenerator. La référence est un cas de composition et de validation des primitives communes.

**Limite de preuve :** l'image fixe ne révèle ni les racines cachées, ni la topologie arrière, ni la rugosité réelle, ni les forces et la dynamique. Cette entrée ne prouve aucune implémentation ou capacité de rendu du moteur.


## 33. Apport de la référence 41 — couronne texturée et longues tresses frontales

La référence 41 ne justifie **aucun générateur capillaire propre au personnage**. Elle renforce la composition de plusieurs régimes dans un même graphe persistant :
- P01–P03 : enveloppe, régions et hiérarchie couronne → masses latérales → groupes porteurs → tresses → mèches périphériques ;
- P04–P08 : ancrages, trajectoires, courbes, sections et rôles des groupes ;
- P09–P11 : croisements, ordre avant/arrière, occlusions locales et espaces négatifs ;
- P12–P13 : pigment brun-noir, reflets chauds, ombres profondes et accents surfaciques ;
- P14–P17 : forme de repos, dynamique hiérarchique, collisions anatomiques et validation multi-caméra ;
- P19–P20 et P33 : structures bouclées, tressage, identité des brins et transitions entre régions.

**Exigences transversales renforcées :**
1. Coexistence d'une couronne volumique irrégulière et de longues structures tressées plus compactes.
2. Transition explicite entre masse capillaire, groupes porteurs et brins tressés sans inventer les racines cachées.
3. Identité persistante des brins à travers les croisements.
4. Paramétrage indépendant de l'axe de la tresse, des trajectoires de brins, de leur section, torsion, phase et compression.
5. Ordre d'occlusion local à chaque croisement, conservé lors des rotations.
6. Variation contrôlée de largeur et d'épaisseur le long de chaque tresse.
7. Coexistence de volumes de couronne, boucles libres, mèches périphériques et tresses descendantes.
8. Liens ou anneaux de maintien représentés comme accessoires indépendants, avec attache explicite et collisions propres.
9. Séparation pigment sombre / reflets chauds / ombres / accents graphiques.
10. Validation des tresses devant les oreilles, les épaules et les vêtements, en vues frontale, trois-quarts, profil et arrière.

Ne pas créer `DarkTwinBraidsGenerator`, `Character41HairGenerator` ou un générateur spécialisé par style. La tresse est une topologie configurable du graphe capillaire commun ; la couronne et les mèches libres sont des configurations de masses, groupes et trajectoires.

**Limite de preuve :** la vue frontale ne révèle pas les racines, la topologie arrière, le nombre exact de brins ni le comportement dynamique. Cette entrée ne prouve aucune implémentation ou capacité de rendu du moteur.


## 34. Apport de la référence 42 — tresses plaquées, tresses libres et variantes multi-vues

La référence 42 ne justifie **aucune primitive autonome supplémentaire**. Elle met en évidence plusieurs régimes qui doivent rester composables dans le graphe commun :
- P01–P03 : identité persistante, régions anatomiques et hiérarchie entre enveloppe de couronne, groupes compacts, groupes porteurs, tresses et mèches périphériques ;
- P04–P07 : racines, trajectoires, sections, torsion et effilement ;
- P09–P11 : relations, croisements, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et cohérence multi-caméra ;
- P18 : topologie persistante des brins et ordre de passage ;
- P21–P26 : collecte, attache distribuée, tension, enroulement et libération ;
- P27–P28 : régions en panneaux et séparation des nappes / expositions locales du cuir chevelu ;
- P29 : accessoires externes indépendants.

**Exigences transversales renforcées :**
1. Distinguer les tresses guidées sur la surface du crâne des tresses libres pendantes.
2. Modéliser la transition plaquée → libre comme une variation de contrainte sur un intervalle, sans perdre l'identité ni la topologie des brins.
3. Conserver un chemin directeur de tresse distinct des trajectoires individuelles des brins.
4. Paramétrer phase, ordre avant/arrière, section, torsion, compression et largeur variable le long de chaque tresse.
5. Faire coexister une couronne compacte et texturée, des tresses structurées et des mèches périphériques libres.
6. Permettre plusieurs configurations de collecte et d'accessoires sans les coder comme des coiffures distinctes.
7. Exploiter les vues complémentaires uniquement lorsque la correspondance entre les éléments est établie ; une planche multi-vues n'est pas automatiquement un jeu de vues 3D calibrées.
8. Valider les relations avec le crâne, les oreilles, le visage, le cou, les épaules et les vêtements.

Ne pas créer `BraidedStyle42Generator`, `CornrowGenerator`, `BoxBraidGenerator` ou un générateur par variante. Les différences doivent être exprimées par la topologie, les trajectoires, les contraintes, les sections et les assemblages génériques.

**Limite de preuve :** les vues ne révèlent pas toutes les racines ni les topologies cachées, et certaines variantes peuvent représenter des arrangements différents. Cette fiche n'établit aucune implémentation existante.


## 35. Apport de la référence 43 — doubles masses bouclées et zone frontale structurée

La référence 43 ne nécessite pas une primitive propre à une coiffure. Elle renforce la composition de capacités existantes et met en évidence la coexistence de plusieurs régimes de représentation :

- P01–P03 : enveloppe globale, régions et hiérarchie persistante masse → groupe → boucle → mèche ;
- P04–P08 : ancrages, trajectoires, chemins courbes/spiralés, sections et effilement ;
- P09–P11 : relations, ordre d'occlusion local et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et cohérence caméra ;
- P19–P20 : courbes bouclées, volutes et groupes de boucles ;
- P21–P26 : collecte, contraintes, tension et libération sélective ;
- P29 : accessoires externes indépendants.

**Exigences transversales renforcées :**
1. Composer deux masses collectées hautes, chacune constituée de groupes bouclés de tailles et orientations variées.
2. Distinguer le cœur dense de la masse, les boucles périphériques et les mèches échappées.
3. Décrire les boucles par un chemin central et une section indépendants ; rayon, pas, ouverture, torsion, compression et effilement varient sans répétition mécanique.
4. Permettre une zone frontale plus compacte, constituée de mèches larges ramenées vers les régions de collecte.
5. Ne pas assimiler automatiquement les mèches frontales à une tresse : choisir une topologie de tressage uniquement si les croisements de brins sont observables.
6. Préserver les espaces négatifs et les auto-occlusions qui donnent leur silhouette aux volumes bouclés.
7. Séparer pigment brun-noir, reflets chauds, ombres profondes et accents graphiques.
8. Garder les accessoires orange dans un graphe indépendant ; ne créer une relation d'attache que si le contact est établi.
9. Valider la cohérence en vues frontale, trois-quarts, profil et arrière ; la référence elle-même ne fournit qu'une projection.

**Anti-duplication :** ne pas créer `TwinPuffGenerator`, `AfroBunGenerator` ou `CurlyPuff43Generator`. Les volumes sont des assemblages de masses collectées, groupes bouclés, mèches périphériques, contraintes et accessoires.

**Limite de preuve :** l'image ne révèle ni les racines et attaches cachées, ni la géométrie arrière, ni la topologie certaine des mèches frontales. Elle n'établit aucune implémentation du moteur.


## 36. Apport de la référence 44 — coupe asymétrique, mèches dressées et région temporale structurée

La référence 44 ne justifie **aucune primitive autonome supplémentaire**. Elle met à l'épreuve la composition de capacités déjà représentées :
- P01–P03 : graphe persistant, régions anatomiques et hiérarchie masses → groupes → panneaux/mèches → filaments ;
- P04–P08 : ancrages, trajectoires, courbes composites, sections variables, effilement et rôles ;
- P09–P11 : relations, ordre d'occlusion local et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie multi-caméra ;
- P18 : uniquement si la région temporale révèle effectivement des croisements de brins ;
- P21–P28 : contraintes locales, cheveux plaqués, transitions, panneaux et libération ;
- P29 : accessoires externes indépendants.

**Exigences transversales renforcées :**
1. Coexistence de groupes supérieurs dressés, panneaux frontaux, masses latérales effilées et filaments périphériques dans une hiérarchie unique.
2. Courbure du chemin, torsion de section, largeur et effilement contrôlés indépendamment.
3. Asymétrie régionale sans symétrie miroir imposée.
4. Transitions locales entre portions plaquées et portions libres, sans perte d'identité.
5. Distinction entre véritables croisements de tresse, bandes juxtaposées et accents graphiques.
6. Séparation pigment argenté / ombres froides / reflets blancs / lumière magenta-cyan / color grading.
7. Occlusion locale de la frange devant le front et les yeux, et continuité en rotation multi-caméra.
8. Filaments liés dynamiquement à leurs groupes parents plutôt que dispersés par bruit indépendant.

Ne pas créer `SilverAnimeHairGenerator`, `AsymmetricPixieGenerator` ou `SideBraid44Generator`. La référence est un cas de composition et de validation des primitives génériques.

**Limite de preuve :** la vue ne révèle ni les racines cachées, ni la géométrie arrière, ni la topologie certaine de la zone temporale, ni la dynamique. Les accents colorés peuvent mêler pigment, éclairage et effets graphiques. Cette entrée ne prouve aucune implémentation ou capacité de rendu du moteur.


## 37. Apport de la référence 45 — nappes fines, longues mèches et filaments entrecroisés

La référence 45 ne justifie **aucune primitive autonome supplémentaire**. Elle met à l'épreuve les responsabilités existantes :
- P01–P03 : identité persistante, régions et hiérarchie entre nappes, groupes, panneaux, mèches et filaments ;
- P04–P08 : ancrages, trajectoires longues, sections variables, courbes et rôles ;
- P09–P11 : relations, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie multi-caméra ;
- P27 : nappes / panneaux subdivisés sans perdre leur continuité ;
- P29 : accessoires externes dans des graphes distincts.

**Exigences transversales renforcées :**
1. Distinguer formellement mèche géométrique, fibre surfacique et trait illustratif ; ne pas convertir chaque ligne visible en objet 3D.
2. Composer des nappes fines et longues, des panneaux plus larges, des mèches secondaires et des filaments périphériques dans une hiérarchie persistante.
3. Conserver des trajectoires qui traversent plusieurs régions anatomiques et peuvent sortir du cadre.
4. Définir les relations de profondeur par intervalles locaux, y compris aux intersections avec oiseaux, fleurs et vêtement.
5. Séparer pigment argenté, ombres froides, reflets blancs, lumières cyan / rose et accents graphiques.
6. Préserver les espaces négatifs ; ne pas utiliser l'alpha comme substitut à la géométrie manquante.
7. Garder les systèmes oiseaux, botanique, textile et accessoires indépendants du graphe capillaire.

Ne pas créer `SilverLongHairGenerator` ni un générateur par référence. Cette image est un cas de validation de la grammaire commune.

**Limite de preuve :** une image fixe ne révèle ni les racines cachées, ni l'arrière, ni la topologie exacte des mèches, ni les forces et le mouvement. Cette entrée ne prouve aucune implémentation.


## 38. Apport de la référence 46 — frange longue stratifiée et mèches frontales croisées

La référence 46 ne justifie **aucune primitive autonome supplémentaire**. Elle met à l'épreuve la composition de responsabilités déjà représentées :
- P01–P03 : graphe persistant, régions et hiérarchie entre couronne, masses latérales, panneaux frontaux, mèches et filaments ;
- P04–P08 : ancrages, trajectoires, courbes, sections rubanées, effilement et rôles ;
- P09–P11 : croisements, occlusions locales et espaces négatifs ;
- P12–P13 : pigment rose-pêche / corail, ombres chaudes, reflets clairs, fibres et accents graphiques ;
- P14–P17 : forme de repos, dynamique, collisions anatomiques et géométrie multi-caméra ;
- P27 : nappes subdivisées en panneaux sans perte de continuité.

**Exigences transversales renforcées :**
1. Composer une frange non uniforme à partir de panneaux et de mèches secondaires de longueurs, largeurs et orientations différentes.
2. Permettre des mèches frontales longues qui traversent plusieurs régions du visage, avec profondeur et occlusion variables le long de leur trajectoire.
3. Séparer le chemin 3D, la section rubanée, la torsion, la largeur et l'effilement.
4. Préserver les espaces négatifs entre pointes et les zones de peau visibles ; ne pas simuler leur absence par alpha.
5. Distinguer mèche géométrique, fibre surfacique, reflet et trait illustratif.
6. Séparer pigment rose-cuivré, gradient, éclairage chaud, ombre de contact, reflet et accent graphique.
7. Valider les contacts avec front, sourcils, paupières, joues et oreilles en vues frontale, trois-quarts et profil.
8. Coupler dynamiquement les mèches fines à leurs groupes parents sans bruit indépendant.

Ne pas créer `PinkHairGenerator`, `AnimeFringe46Generator` ou un générateur dédié à cette image. La référence constitue un cas de composition et de validation de la grammaire commune.

**Limite de preuve :** l'image ne révèle ni les racines exactes, ni la géométrie arrière, ni le pigment sous lumière neutre, ni les paramètres physiques ou la dynamique. Elle ne prouve aucune implémentation du moteur.


## 39. Apport de la référence 47 — frange en panneaux, mèches latérales longues et volumes relevés

La référence 47 ne justifie **aucune primitive capillaire autonome ni aucun générateur spécialisé**. Elle renforce la composition de responsabilités communes :
- P01–P03 : graphe persistant, régions et hiérarchie entre couronne, frange, mèches latérales, volumes postérieurs et filaments ;
- P04–P08 : racines, trajectoires, courbes, sections variables, effilement et rôles ;
- P09–P11 : relations, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie multi-caméra ;
- P21–P29 : collecte, contraintes, panneaux et accessoires, uniquement si leurs relations sont établies.

**Exigences transversales renforcées :**
1. Composer dans un même graphe une frange frontale très segmentée, des mèches latérales longues et des volumes postérieurs relevés.
2. Conserver des panneaux frontaux de largeurs, trajectoires, courbures et longueurs de pointes indépendantes.
3. Définir les relations avant/arrière localement entre panneaux, plutôt que par un ordre global unique.
4. Représenter la transition entre couronne, région supérieure contrainte et volumes relevés sans inventer les racines ni la topologie arrière.
5. Permettre des volumes postérieurs dont la topologie reste paramétrable : boucle, faisceau, queue repliée ou assemblage de panneaux ne sont pas départagés par l'image.
6. Distinguer les mèches géométriques, les fibres surfaciques, les contours et les traits graphiques.
7. Garder les éléments dorés et la structure quadrillée dans des graphes d'accessoires distincts ; ne créer des contraintes d'attache que si elles sont explicitement établies.
8. Gérer les collisions des mèches descendantes avec les oreilles, le cou, les épaules et le vêtement.
9. Séparer pigment ivoire / argent, ombres froides, reflets clairs, accents chauds et contours.
10. Valider la coiffure en vues frontale, trois-quarts, profil et arrière ; les vues non fournies par la référence doivent être signalées comme reconstructions hypothétiques.

**Anti-duplication :** ne pas créer WhiteUpdoGenerator, TwinBunGenerator, SegmentedFringe47Generator ou un générateur par référence. Les volumes et panneaux sont des assemblages de régions, masses, trajectoires, sections et contraintes génériques.

**Limite de preuve :** la vue frontale ne révèle pas la topologie arrière, les racines exactes, la nature de la structure quadrillée, les points de fixation des ornements ni la dynamique. La présence du motif quadrillé ne prouve pas une tresse ; P18 BraidTopology ne doit pas être invoquée sans entrelacement de brins observable. Cette entrée ne prouve aucune implémentation du moteur.


## 40. Apport de la référence 48 — coiffure relevée volumineuse et mèches périphériques

La référence 48 ne justifie **aucune primitive autonome ni aucun générateur spécialisé**. Elle met à l'épreuve la composition de responsabilités existantes :

- P01–P03 : graphe persistant, régions et hiérarchie entre masses collectées, panneaux balayés, mèches et filaments ;
- P04–P08 : ancrages, trajectoires, sections variables, courbes composites et rôles ;
- P09–P11 : relations, occlusions locales et espaces négatifs internes aux volumes ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P21–P26 : collecte, attache distribuée, tension et libération, seulement si la topologie est confirmée ;
- P29 : accessoires décoratifs indépendants.

**Exigences transversales renforcées :**
1. Coexistence d'une grande masse supérieure collectée, de panneaux frontaux/latéraux balayés et de mèches périphériques fines dans un graphe unique.
2. Volumes relevés composés de lobes et de replis sans imposer une topologie de chignon, boucle ou torsade qui n'est pas visible.
3. Transition continue entre régions frontale, latérale et supérieure.
4. Préservation des creux et espaces négatifs qui séparent les lobes.
5. Identité persistante des mèches qui émergent des masses collectées.
6. Séparation du chemin 3D, de la section, de la torsion, de la largeur et de l'effilement.
7. Distinction entre mèches géométriques, fibres surfaciques, reflets et traits illustratifs.
8. Séparation du pigment sombre, des reflets chauds, des ombres profondes et des accents rouges.
9. Accessoires dans des graphes externes ; ne créer les relations d'attache qu'avec une preuve de contact.
10. Validation des collisions et occlusions avec crâne, front, tempe, oreille, joue, nuque, cou et vêtement.

Ne pas créer `HighBun48Generator`, `DarkUpdoGenerator` ou `LoopedBunGenerator`. La référence constitue un cas de composition et de validation de la grammaire commune.

**Limite de preuve :** la vue ne révèle ni les racines, ni la topologie arrière, ni la structure exacte des lobes, ni la nature de toutes les formes rouge-corail. Elle ne prouve aucune implémentation du moteur.

## 41. Apport de la référence 50 — longue chevelure sombre, frange segmentée et reflets froids

La référence 50 ne justifie **aucune primitive autonome supplémentaire ni aucun générateur spécialisé**. Elle met à l'épreuve la composition des responsabilités existantes :

- P01–P03 : graphe persistant, régions et hiérarchie entre enveloppe, masses, panneaux frontaux/latéraux, mèches et fibres ;
- P04–P08 : ancrages, trajectoires longues, courbes, sections rubanées, largeur variable, effilement et rôles ;
- P09–P11 : relations, croisements, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P27 : nappes subdivisées en panneaux sans perte de continuité ;
- P29 : accessoire externe avec attache explicite uniquement si elle est établie.

**Exigences transversales renforcées :**
1. Distinguer enveloppe capillaire, masse porteuse, panneau, mèche géométrique, fibre surfacique et trait illustratif.
2. Composer une frange dense non uniforme avec des panneaux de largeurs, longueurs, courbures et pointes indépendantes.
3. Maintenir des nappes longues qui traversent plusieurs régions anatomiques et peuvent continuer hors cadre.
4. Séparer chemin 3D, section rubanée, largeur, épaisseur, torsion et effilement.
5. Conserver des relations d'occlusion locales entre panneaux, visage, oreille, cou et vêtement.
6. Attacher les reflets larges, étroits et les stries fines aux surfaces et à leur orientation, pas aux coordonnées écran.
7. Séparer pigment noir / brun-noir / bleu-noir, éclairage cyan, reflets froids, ombres profondes et accents graphiques.
8. Garder l'accessoire rouge-noir dans un graphe indépendant ; ne pas inventer son mécanisme d'attache.
9. Valider la cohérence en vues frontale, trois-quarts, profil et arrière, ainsi que sous plusieurs éclairages.
10. Préserver l'identité et la continuité des mèches pendant les rotations et l'animation.

**Anti-duplication :** ne pas créer `LongBlackHairGenerator`, `AnimeFringe50Generator`, `CyberHairGenerator` ou un générateur dédié à cette image. Il s'agit d'un cas de composition et de validation de la grammaire commune.

**Limite de preuve :** une seule projection ne révèle ni les racines, ni la raie exacte, ni la géométrie arrière, ni le pigment sous lumière neutre, ni la fixation de l'accessoire. Les bandes cyan peuvent relever des reflets ou d'accents graphiques ; elles ne prouvent pas une coloration. Cette entrée ne prouve aucune implémentation du moteur.


## 42. Apport de la référence 53 — couronne sombre irrégulière, groupes ondulés et filaments libres

La référence 53 ne justifie **aucune primitive capillaire autonome ni aucun générateur spécialisé**. Elle renforce la composition de responsabilités communes :

- P01–P03 : graphe persistant, régions et hiérarchie enveloppe → masses → groupes → mèches → filaments ;
- P04–P08 : ancrages, trajectoires 3D, courbes composites, sections variables, largeur, torsion et effilement ;
- P09–P11 : relations, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et projection multi-caméra ;
- P27 : nappes / panneaux subdivisés sans perte de continuité ;
- P29 : séparation des accessoires et de leurs relations d'attache.

**Exigences transversales renforcées :**
1. Construire une enveloppe capillaire volumineuse mais poreuse, dont le contour est animé par des mèches isolées et des arcs périphériques.
2. Composer des directions dominantes locales par région, puis des écarts contrôlés ; ne pas produire une agitation indépendante et bruitée de chaque courbe.
3. Faire coexister grandes masses porteuses, groupes ondulés, panneaux frontaux de largeur variable, mèches latérales longues et filaments fins.
4. Préserver les ouvertures négatives entre les mèches et la séparation nette entre silhouette principale et accents périphériques.
5. Distinguer courbe centrale 3D, section, largeur, épaisseur, torsion, courbure et effilement.
6. Garder l'enveloppe et le volume crédibles lorsque les filaments et détails surfaciques sont désactivés.
7. Gérer localement les relations avec lunettes, branches, oreilles, cou, épaules et équipement ; une mèche peut alterner avant / arrière le long de sa trajectoire.
8. Séparer pigment noir / brun-noir / bleu-noir, reflets froids, lumière de contour, ombres profondes et traits illustratifs.
9. Attacher les reflets à la surface et à son orientation, sans les figer dans l'espace écran.
10. Valider la silhouette sur fond contrasté et non contrasté, en vignette, en niveaux de gris, et en vues frontale, trois-quarts, profil et arrière.

**Anti-duplication :** ne pas créer `MessyBlackHair53Generator`, `CyberPunkHairGenerator` ou un générateur par référence. La référence est un cas de composition et de validation de la grammaire commune.

**Limite de preuve :** l'image ne révèle ni les racines, ni la topologie arrière, ni le nombre réel de mèches, ni la physique ou la dynamique. Les accents bleus ne prouvent pas une teinture. Cette entrée ne prouve aucune implémentation du moteur.


## 43. Apport de la référence 54 — masses bleu-noir, mèches aériennes et intégration botanique

La référence 54 ne justifie **aucune primitive capillaire autonome ni aucun générateur spécialisé**. Elle renforce la composition de responsabilités existantes :
- P01–P03 : graphe persistant, régions et hiérarchie enveloppe → masses → groupes → panneaux / mèches → filaments ;
- P04–P08 : ancrages, trajectoires 3D, courbes composites, sections variables, torsion, effilement et rôles ;
- P09–P11 : relations, occlusions locales et espaces négatifs multi-échelles ;
- P12–P17 : apparence, fibres, forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P27 : nappes et panneaux subdivisés sans perte de continuité ;
- P29 : objets externes et accessoires avec graphe et ancrages distincts.

**Exigences transversales renforcées :**
1. Coexistence de masses porteuses denses, de groupes ondulés et de filaments très fins sans que le détail porte le volume.
2. Trajectoires aériennes longues qui dépassent l'enveloppe, avec courbure du chemin distincte de la torsion de section.
3. Corrélation directionnelle des mèches au sein d'un groupe, sans bruit indépendant ni répétition mécanique.
4. Frange discontinue composée de panneaux / mèches aux largeurs, longueurs, courbures et pointes distinctes.
5. Espaces négatifs conservés entre mèches, notamment sur le contour et devant le visage.
6. Relations d'occlusion variables le long d'une même mèche, y compris avec les fleurs, feuilles, visage, oreilles et vêtement.
7. Séparation pigment bleu-noir, lumière froide, reflets cyan, ombres profondes et accents illustratifs.
8. Reflets attachés aux surfaces et à leur orientation, non aux coordonnées écran.
9. Graphe botanique indépendant ; proximité d'une fleur et d'une mèche ne prouve pas une attache.
10. Lumière feuillagée projetée traitée comme interaction lumière / ombre, non comme pigment permanent de peau ou de cheveux.
11. Validation des masses sans filaments ni fleurs, puis ajout progressif des couches de détail et des éléments botaniques.

**Anti-duplication :** ne pas créer `FlowerHairGenerator`, `BlueHair54Generator` ou un générateur de mèches aériennes dédié. Les exigences relèvent de HairGraph, MassHierarchy, StrandPath, CurveProgram, WidthSection, RelationGraph, OcclusionIntervals, AppearanceStack, DynamicState et AccessoryAnchor.

**Limite de preuve :** l'image ne révèle ni racines, ni raie, ni géométrie arrière, ni attache exacte des fleurs, ni physique ou mouvement. Les zones cyan ne prouvent pas une teinture. Cette entrée ne prouve aucune implémentation du moteur.


## 44. Apport de la référence 55 — tresses plaquées, unités structurées et longues retombées

La référence 55 ne justifie **aucune primitive autonome supplémentaire ni aucun générateur spécialisé**. Elle met à l'épreuve la composition de responsabilités existantes :

- P01–P03 : graphe persistant, régions et hiérarchie entre chemins racinaires, masses de couronne, unités structurées, brins et mèches libres ;
- P04–P08 : ancrages, trajectoires 3D et trajectoires sur surface, courbes, sections variables, torsion, compression et rôles ;
- P09–P11 : relations, croisements, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P18 `BraidTopology` : entrelacement et ordre de passage, seulement pour les unités dont la structure tressée est démontrée ;
- P21–P26 : collecte, attache, tension, libération et mèches échappées, si la structure observée les requiert ;
- P29 `AccessoryAnchor` : liens ou ornements externes, uniquement si leur nature et leur attache sont établies.

**Exigences transversales renforcées :**
1. Définir les chemins plaqués dans un repère de surface du cuir chevelu, avec continuité de position, tangente et section.
2. Préserver l'identité des brins lors de la transition entre portion plaquée et portion libre.
3. Composer dans un même graphe des tresses, torsades, faisceaux, boucles et mèches libres sans imposer BraidTopology à toutes les unités.
4. Distinguer l'entrelacement réel d'une torsion, d'un relief segmenté ou d'un motif graphique.
5. Faire varier largeur, épaisseur, section, torsion et compression le long des unités structurées ; éviter les tubes uniformes.
6. Maintenir les croisements et l'ordre avant / arrière sur des intervalles locaux.
7. Préserver les espaces négatifs du cuir chevelu et les creux entre les volumes de couronne.
8. Coupler les mèches secondaires et filaments à leur groupe parent sans bruit indépendant.
9. Traiter les bandes colorées ambiguës comme une hypothèse de matériau distincte : pigment surfacique, objet externe ou accent graphique.
10. Valider la continuité topologique, les collisions et les attaches pendant rotation et animation des longues retombées.

**Anti-duplication :** ne pas créer `CornrowGenerator`, `BlueBraidGenerator`, `LongBraidsGenerator` ou un générateur par référence. Les cas relèvent des trajectoires de surface, de BraidTopology, des sections, des contraintes et de l'apparence génériques.

**Limite de preuve :** la référence ne permet pas d'établir la topologie de chaque unité, la nature des segments bleus, les racines cachées ou la géométrie arrière. Cette entrée ne prouve aucune implémentation.


## 45. Apport de la référence 56 — chevelure bicolore, frange en panneaux et flux latéraux

La référence 56 ne justifie **aucune primitive autonome supplémentaire ni aucun générateur spécialisé**. Elle renforce la composition des responsabilités existantes :

- P01–P03 : graphe persistant, régions et hiérarchie enveloppe → masses → panneaux → mèches → fibres ;
- P04–P08 : ancrages, trajectoires 3D, courbes, sections variables, largeur, torsion, effilement et rôles ;
- P09–P11 : relations, occlusions locales et espaces négatifs ;
- P12–P17 : apparence multi-échelle, fibres, forme de repos, dynamique, collisions et géométrie indépendante de la caméra ;
- P27 : nappes subdivisées en panneaux sans perte de continuité ;
- P29 : accessoires externes, avec attaches explicites uniquement si elles sont établies.

**Exigences transversales renforcées :**
1. Une frontière chromatique doit pouvoir traverser un graphe géométrique sans le scinder artificiellement.
2. Une région géométrique doit pouvoir porter plusieurs champs de pigment, gradients et éclairages.
3. Frange et nappes latérales doivent combiner continuité de masse et segmentation en panneaux.
4. Le système doit gérer une frange dense qui masque partiellement les yeux avec des occlusions par intervalle.
5. Les reflets doivent être liés aux surfaces et aux normales, pas aux coordonnées écran.
6. La silhouette doit rester lisible sans fibres, bijoux ni accents lumineux.
7. Les longues mèches doivent conserver leur identité et leur continuité hors cadre et sous rotation.
8. Les accessoires capillaires doivent rester dans un graphe externe ; proximité ne signifie pas attache.

**Anti-duplication :** ne pas créer `TwoToneHairGenerator`, `TurquoiseGoldHairGenerator`, `AnimeFringe56Generator` ou un générateur par référence. Les propriétés bicolores, les panneaux et les flux latéraux sont des assemblages de capacités génériques.

**Limite de preuve :** une seule vue ne révèle pas la raie, les racines, la topologie arrière, la continuité entre les deux zones chromatiques, les attaches des ornements ni la dynamique. Cette entrée ne prouve aucune implémentation du moteur.

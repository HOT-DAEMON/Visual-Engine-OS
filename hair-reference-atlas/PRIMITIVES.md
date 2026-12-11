# Registre commun des primitives capillaires — références 01 à 05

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
| P01 | HairGraph | Graphe persistant de coiffure et identité des éléments | 01–05 |
| P02 | RegionMap | Régions anatomiques et zones de composition | 01–05 |
| P03 | MassHierarchy | Hiérarchie coiffure → masse → groupe → sous-groupe → mèche | 01–05 |
| P04 | RootAnchor | Ancrage racinaire, tangent et région de sortie | 01–05 |
| P05 | StrandPath | Trajectoire 3D persistante d'une mèche | 01–05 |
| P06 | CurveProgram | Composition d'arcs, inflexions, vagues, torsions et transformations | 01–05 |
| P07 | WidthSection | Largeur, épaisseur, section, aplatissement et effilement | 01–05 |
| P08 | StrandRole | Rôle compositionnel : porteur, panneau, bordure, détail, échappée | 01–05 |
| P09 | RelationGraph | Parenté, voisinage, convergence, croisement, contact et occlusion | 01–05 |
| P10 | OcclusionIntervals | Relations avant / arrière locales le long des trajectoires | 01–05 |
| P11 | NegativeSpaceField | Espaces vides, cavités, porosité et équilibre des masses | 01–03 |
| P12 | AppearanceStack | Pigment, valeurs, gradients, reflets, ombres, fibres et contours | 01–05 |
| P13 | FiberField | Orientation, densité et distribution des fibres / stries sur la surface | 01–05 |
| P14 | RestShape | Forme de repos persistante, distincte de la pose dynamique | 01–05 |
| P15 | DynamicState | Vitesse, inertie, gravité, vent, amortissement et retour | 01–05 |
| P16 | CollisionField | Contacts avec mèches, tête, visage, oreilles, cou, épaules et vêtements | 01–05 |
| P17 | CameraInvariantGeometry | Géométrie indépendante de la projection et vues multiples | 01–05 |
| P18 | BraidTopology | Entrelacement, ordre de passage, tension et continuité d'une tresse | 01 |
| P19 | CurlProgram | Enroulement avec rayon, pas, phase, tours, orientation et sens | 03 |
| P20 | CurlMemory | Conservation / restauration de la forme de boucle | 03 |
| P21 | GatherOperation | Convergence de mèches vers une région cible distribuée | 04 |
| P22 | AttachmentConstraint | Maintien de sous-graphes par point, courbe, surface ou volume | 04 |
| P23 | TensionField | Distribution spatiale de tension et compression | 04 |
| P24 | WrapLayer | Enroulement de mèches / panneaux autour d'un noyau ou faisceau | 04 |
| P25 | SelectiveRelease | Libération d'un sous-graphe sans changer l'identité des mèches | 04 |
| P26 | EscapeStrand | Mèche qui émerge d'une région collectée et retrouve une liberté locale | 04 |
| P27 | PanelizedRegion | Région composée de panneaux / nappes avec subdivisions et recouvrement | 02, 04, 05 |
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

Les références 01–05 exigent un modèle d'apparence multi-échelle, non une simple couleur de mèche :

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

## 7. Apports distinctifs des références 01–05

| Référence | Apport distinctif | Réutilisation |
|---|---|---|
| 01 | Tresse, entrelacement, rubans / mèches longues, relations de passage | Topologie de croisement et tension réutilisable |
| 02 | Frange stratifiée, masses lisses, directions et apparence brillante | Panneaux, segmentation et apparence directionnelle |
| 03 | Boucles, spirales, anneaux, porosité et mémoire de forme | Programme de boucle 3D et espaces négatifs |
| 04 | Double collecte, chignon enroulé, attache distribuée, libération sélective, accessoires | Opérations de transformation d'un sous-graphe |

## 8. Apport de la référence 05 — consolidation sans nouvelle primitive

La référence 05 (longue chevelure cuivrée à raie latérale et grande nappe balayée) ne justifie **aucune primitive autonome supplémentaire**. Elle met à l'épreuve et précise les primitives existantes :

- P02 `RegionMap` : raie comme frontière entre distributions racinaires et champs de direction ;
- P03 `MassHierarchy` et P27 `PanelizedRegion` : grande nappe continue subdivisée en panneaux sans perdre sa continuité ;
- P05 `StrandPath` et P07 `WidthSection` : trajectoires longues, courbure et largeur variable ;
- P10 `OcclusionIntervals` : profondeur locale autour de l'oreille, de la nuque et du corps ;
- P12 `AppearanceStack` et P13 `FiberField` : gradients, bandes de reflets et accents spéculaires en repère surfacique ;
- P14–P17 : forme de repos, dynamique, collisions corporelles et géométrie indépendante de la caméra.

Précisions transversales à conserver : continuité de nappe malgré la subdivision, raie topologique plutôt que trait peint, apparence liée aux coordonnées locales de surface, détail adaptatif selon la distance et collisions avec le corps. La couleur cuivre reste un preset d'apparence, pas une primitive.

## 9. Anti-patterns à interdire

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

## 10. Prochaine tâche d'architecture recommandée

Après quelques références supplémentaires, effectuer un audit ciblé du graphe réel de composition :
1. inventorier les types et schémas existants ;
2. mapper chaque primitive P01–P29 vers les types / fonctions existants ;
3. classer : couvert, partiel, absent, redondant, mal intégré ;
4. tracer les données depuis le profil jusqu'au rendu final ;
5. vérifier par tests et images si la capacité est visible ;
6. proposer uniquement les extensions minimales nécessaires.

**Aucune primitive de ce registre ne doit être déclarée implémentée sur la seule base de sa présence dans ce document.**

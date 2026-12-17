# Mouth System — spécification consolidée et audit de l'existant

- Dépôt : \`HOT-DAEMON/Visual-Engine-OS\`
- Branche auditée : \`feat/hair-grammar\`
- Révision auditée : \`c5c20604e2b692926b4e794dbd1902ab84260912\`
- Portée : spécification, cartographie et audit documentaire/code. Aucun générateur n'est ajouté par ce document.
- Statut d'exécution : les sources et tests ont été inspectés ; les commandes de tests, le typecheck et les rendus n'ont pas été exécutés pendant cet audit.

## 0. Règles de lecture et de preuve

Chaque exigence est classée selon ce que le code observé démontre :

- **IMPLEMENTED** : contrat, calcul et rendu existent ; le comportement est couvert par une preuve pertinente.
- **PARTIAL** : une partie du comportement existe, mais la couverture, le réalisme, l'intégration ou les cas demandés manquent.
- **ABSENT** : aucune implémentation correspondante n'a été identifiée dans les fichiers inspectés.
- **MISINTEGRATED** : la capacité existe dans un sous-système mais n'est pas correctement reliée à l'autre voie de rendu ou aux composants dépendants.
- **REDUNDANT** : deux contrôles semblent piloter la même responsabilité sans contrat de priorité suffisamment clair.
- **UNVERIFIED** : le code suggère une capacité, mais il manque une preuve de rendu ou une exécution de test.

Un nom de paramètre, un type ou un test unitaire ne suffit pas à prouver une qualité artistique. Une exigence visuelle est validée seulement par :
1. une variation géométrique mesurable ;
2. une différence visible dans le rendu final ;
3. une cohérence sur plusieurs morphologies, expressions et angles ;
4. un rejeu déterministe avec seed connu ;
5. l'absence de régression sur les cas de référence.

Ne pas élargir arbitrairement les plages des paramètres pour fabriquer de la diversité. Il faut démontrer que les valeurs atteignent le rendu, puis que les combinaisons produisent une variété visible et cohérente.

---

## 1. Objectif du système

Le sous-système Mouth doit générer une bouche universelle, intégrée au visage, articulée, expressive, stylisable et rendable en 2D structurée comme en tête 3D tournée.

Il doit couvrir plusieurs registres :
- anatomie humaine crédible ;
- stylisation anime/manga ;
- caricature ;
- morphologies et dentitions atypiques ;
- expressions extrêmes ;
- représentation graphique minimaliste ;
- matériaux et éclairages variés ;
- animation et articulation temporelle.

Le moteur ne doit pas imposer un seul modèle de lèvres, de dents ou de cavité. Il doit composer des primitives et des relations réutilisables.

## 2. Architecture fonctionnelle cible

Le système doit séparer les responsabilités suivantes, sans imposer prématurément les noms de fichiers :

1. **Anatomical anchors** : maxillaire, mandibule, menton, commissures, philtrum, joues, région péri-orale.
2. **Mouth morphology** : largeur, hauteur, projection, volume, asymétrie, proportions des lèvres.
3. **Lip geometry** : lèvre supérieure, lèvre inférieure, vermillon, bords, tubercules, reliefs et sillons.
4. **Oral cavity** : ouverture, profondeur, palais, plancher, gencives, langue, occlusion.
5. **Dental system** : arcades, dents individuelles, familles morphologiques, espacement et occlusion.
6. **Articulation** : mandibule, attaches, pivot condylien, glissement, ouverture, fermeture et contacts.
7. **Expression system** : déformations coordonnées des lèvres, joues, menton, plis et cavité.
8. **Visibility and intensity** : visibilité géométrique, visibilité graphique et visibilité lumineuse par élément.
9. **Style representation** : anatomie détaillée, contours complets, contours partiels, ligne unique, double trait, rendu manga.
10. **Surface and material** : texture, microrelief, pigmentation, couleur, rugosité, humidité, brillance.
11. **Lighting and occlusion** : lumière diffuse, reflets, ombres propres, ombres portées, occlusion et contact.
12. **Pose and projection** : rotations locales et globales, vues, perspective et cohérence multi-angle.
13. **Animation** : interpolation, poses temporelles, phonèmes/visèmes, parole et transitions.

Les données de morphologie, d'articulation, d'expression, de représentation et de matériau doivent rester séparées. Une simplification manga ne doit pas détruire la géométrie anatomique sous-jacente.

---

## 3. Spécification anatomique et relations avec le visage

### 3.1 Ancrages et dépendances

La bouche est attachée au référentiel facial. Les composants supérieurs et inférieurs ne partagent pas le même os de référence.

| Composant | Attache / dépendance attendue |
|---|---|
| Lèvre supérieure | Maxillaire et tissus péri-oraux supérieurs |
| Arcade dentaire supérieure | Maxillaire |
| Palais | Maxillaire |
| Lèvre inférieure | Mandibule, avec attache progressive vers les commissures |
| Arcade dentaire inférieure | Mandibule |
| Langue | Plancher buccal ; mobilité propre et relation mandibulaire |
| Gencives supérieures | Maxillaire |
| Gencives inférieures | Mandibule |
| Menton | Mandibule et tissus mous mentonniers |
| Commissures | Zone de transition lèvres/joues ; elles ne doivent pas suivre intégralement la mandibule |
| Plis péri-oraux | Tissus mous, commissures, joues et menton |

### 3.2 Relations à préserver

- L'ouverture mandibulaire entraîne les éléments inférieurs, sans déplacer artificiellement le maxillaire.
- Le menton suit la mandibule mais conserve sa morphologie et ses tissus propres.
- Les commissures sont des zones de transition et ne doivent pas subir une translation uniforme.
- Les joues se compriment ou s'étirent selon le sourire, la grimace, la parole et la mastication.
- Le philtrum, la lèvre supérieure et la base du nez doivent conserver des raccords cohérents.
- La largeur de la bouche doit être compatible avec le contour du visage, sans être limitée à un simple clamp qui écrase les formes.
- Les transformations de la bouche doivent rester cohérentes avec les mentons courts/longs, larges/étroits, projetés/reculés et les mâchoires carrées/effilées.

### 3.3 Articulation mandibulaire

Le modèle cible doit distinguer :
- rotation autour des condyles ;
- translation/glissement associé ;
- abaissement de la symphyse ;
- protrusion et rétrusion ;
- déviation latérale ;
- serrage/clenching ;
- déformation des tissus péri-oraux ;
- contacts et occlusion des arcades.

Une simple translation verticale pondérée n'est pas équivalente à une rotation mandibulaire autour des articulations temporo-mandibulaires. Les deux peuvent coexister, mais le pivot et les relations géométriques doivent être explicites.

---

## 4. Spécification complète des lèvres

### 4.1 Morphologie générale

Chaque lèvre doit avoir ses paramètres propres :
- largeur ;
- hauteur/épaisseur ;
- volume et densité volumétrique apparente ;
- projection avant/arrière ;
- courbure globale ;
- convexité/concavité ;
- asymétrie gauche/droite ;
- rapport lèvre supérieure / lèvre inférieure ;
- proportion du vermillon ;
- aplatissement ou bombement ;
- transitions vers la peau.

Les variations doivent être réellement visibles : lèvre supérieure dominante, inférieure dominante, deux lèvres fines, deux lèvres épaisses, lèvres plates, lèvres charnues, lèvres asymétriques, etc.

La « densité » doit être définie sans ambiguïté : elle ne doit pas être confondue avec l'épaisseur, la pigmentation ou la visibilité du trait. Elle peut décrire la plénitude volumétrique perçue et/ou la distribution des reliefs ; ces dimensions doivent être séparées dans le contrat.

### 4.2 Bords et anatomie locale

À individualiser :
- bord vermillon supérieur et inférieur ;
- transition peau/vermillon ;
- arc de Cupidon : pics, creux, largeur et profondeur ;
- tubercule médian supérieur ;
- tubercules latéraux ;
- relief central de la lèvre inférieure ;
- bords internes au contact de la cavité ;
- bords externes et transitions vers la peau ;
- plis verticaux et sillons du vermillon.

Les bords peuvent être nets, doux, irréguliers, diffus, asymétriques, accentués ou presque invisibles.

### 4.3 Commissures et fente labiale

Chaque commissure doit pouvoir varier indépendamment :
- hauteur gauche/droite ;
- orientation ;
- courbure locale ;
- tension ;
- pincement ;
- étirement ;
- profondeur du pli ;
- transition vers les joues.

La fente labiale doit disposer de contrôles indépendants :
- largeur ;
- hauteur centrale ;
- ouverture latérale ;
- profil de courbure ;
- forme de l'ouverture ;
- asymétrie ;
- épaisseur apparente ;
- continuité et irrégularité du contour.

Les courbures de commissures doivent pouvoir être positives, négatives ou neutres, avec une asymétrie indépendante. Le sourire ne doit pas être le seul moyen de produire une commissure relevée.

### 4.4 Affaissement et reliefs sous-labiaux

Prévoir :
- affaissement léger/modéré/fort de la lèvre inférieure ;
- relâchement du bord inférieur ;
- projection ou rétraction locale ;
- sillon mentolabial ;
- relief central sous-labial ;
- deux reliefs latéraux sous la lèvre inférieure, indépendants ;
- asymétrie de ces deux reliefs ;
- transition vers le menton ;
- ombre de contact et ombrage du relief.

Les reliefs doivent pouvoir être géométriques et recevoir ensuite un ombrage. Ne pas les réduire à une tache sombre peinte.

### 4.5 Visibilité et intensité

Chaque élément doit disposer de contrôles distincts :
- visibilité géométrique ;
- visibilité du contour/encrage ;
- visibilité du relief ;
- visibilité de la texture ;
- visibilité de la pigmentation ;
- visibilité des reflets ;
- intensité de l'effet.

Échelle de référence : invisible, trace, très faible, faible, modérée, forte, très forte, extrême. La valeur numérique doit être calibrée par composant et par style, pas imposée uniformément à toutes les propriétés.

La présence géométrique, la visibilité graphique et la visibilité lumineuse sont trois dimensions différentes.

### 4.6 Modes de représentation graphique

Le moteur doit pouvoir représenter la même morphologie par :
- un seul trait ;
- un trait long et un trait inférieur court ;
- une ligne de fermeture seule ;
- des commissures sans contour complet ;
- un contour supérieur uniquement ;
- un contour inférieur uniquement ;
- contours partiels ;
- contours complets ;
- lèvres volumétriques ;
- représentation manga/anime hybride.

La simplification graphique ne doit pas supprimer la morphologie sous-jacente. Une lèvre volumineuse peut être représentée par un trait minimaliste ; une lèvre plate peut être accentuée par l'encrage.

### 4.7 Surface, microstructure et texture

Prévoir plusieurs textures :
- lisse ;
- fine/granuleuse ;
- irrégulière ;
- sèche ;
- humide ;
- satinée ;
- micro-sillons ;
- sillons verticaux fins ou profonds ;
- sillons courts/longs ;
- sillons denses/espacés ;
- zones de texture différentes sur une même lèvre.

Chaque texture doit contrôler indépendamment densité, taille, orientation, profondeur, contraste, irrégularité et visibilité. Les sillons doivent suivre la surface et réagir à la lumière ; ils ne doivent pas être des traits décoratifs plaqués sans relation au relief.

### 4.8 Pigmentation, couleur et matériaux

Distinguer :
- couleur de base ;
- pigmentation naturelle ;
- rouge à lèvres ;
- dégradé ;
- contour pigmenté ;
- teinte centrale/périphérique ;
- différence de teinte entre lèvre supérieure et inférieure ;
- rugosité ;
- brillance ;
- humidité ;
- reflet spéculaire ;
- vernis/clearcoat ;
- opacité.

Palettes à couvrir : nudes, roses, pêches, corails, rouges, rouges profonds, bordeaux, prunes, bruns, noirs, violets, bleus et couleurs fantaisie. Le système doit accepter des couleurs libres, pas seulement des presets.

Finitions à couvrir : naturelle, mate, veloutée, satinée, gloss, très brillante, humide, métallisée/fantaisie. Couleur, luminosité et brillance ne doivent pas être confondues.

---

## 5. Spécification de la cavité buccale

La cavité est un volume intérieur composé, pas une simple zone sombre.

Éléments :
- ouverture et profondeur ;
- paroi antérieure/postérieure ;
- palais dur et palais mou ;
- plancher buccal ;
- gencives supérieures et inférieures ;
- langue : pointe, corps, côtés, dos, sillon médian, mobilité ;
- zones de contact avec les dents ;
- occlusion et zones masquées ;
- ombres propres et ombres portées.

États :
- fermée : pas de cavité visible, contact labial cohérent ;
- entrouverte ;
- ouverture moyenne ;
- ouverture maximale ;
- ouverture asymétrique ;
- formes stylisées (ovale, triangulaire, étirée, etc.).

La cavité doit changer avec l'ouverture, l'angle, l'expression, l'éclairage et la pose. Les éléments intérieurs ne doivent pas apparaître au travers des lèvres fermées.

---

## 6. Spécification du système dentaire

### 6.1 Architecture anatomique

Chaque arcade est un système indépendant :
- arcade supérieure attachée au maxillaire ;
- arcade inférieure attachée à la mandibule ;
- géométrie de l'arcade ;
- nombre de dents ;
- implantation et orientation ;
- gencives ;
- contacts et occlusion.

Chaque dent doit être une entité identifiable et paramétrable, pas seulement une partie d'un polygone collectif.

### 6.2 Morphologie par dent

Paramètres individuels :
- hauteur de couronne ;
- largeur mésio-distale ;
- épaisseur/profondeur ;
- longueur visible ;
- forme de la couronne ;
- angles et arrondis ;
- pointe ou bord plat ;
- courbure ;
- inclinaison ;
- rotation ;
- position et enfoncement gingival.

Familles : incisives centrales/latérales, canines, prémolaires, molaires. Pour les styles anime/fantaisie, des familles stylisées peuvent déformer ces catégories sans les confondre avec la dentition anatomique de base.

### 6.3 Styles de dentition

Le moteur doit pouvoir composer :
- dentition humaine régulière ;
- dents carrées ;
- dents arrondies ;
- dents triangulaires ;
- dents pointues ;
- canines allongées ;
- dents de requin ;
- dents serrées sans espace visible ;
- dents espacées ;
- dents chevauchées ;
- dents irrégulières ;
- tailles et hauteurs très différentes ;
- dentition caricaturale ou fantastique.

Les « dents continues » doivent être une option de représentation/espacement : les dents peuvent rester des objets indépendants alors que les séparations sont graphiquement masquées ou minimisées.

### 6.4 Densité et espacement

Séparer :
- nombre de dents anatomiques ;
- densité d'implantation ;
- largeur de l'arcade ;
- distance entre couronnes ;
- contact réel ;
- chevauchement ;
- séparation graphique visible ;
- nombre de dents visibles selon la pose et l'ouverture.

### 6.5 Occlusion et visibilité

Les dents supérieures restent liées au maxillaire ; les inférieures suivent la mandibule. Les couronnes ne doivent pas traverser les lèvres, les gencives ou l'arcade opposée de façon accidentelle. L'expression et la rotation doivent changer la portion visible des dents.

---

## 7. Expressions et déformations

Séparer morphologie de repos, articulation et expression.

Expressions à couvrir explicitement :
- sourire fermé ;
- sourire avec dents ;
- rire ;
- sourire carnassier ;
- tristesse ;
- pleurs ;
- colère ;
- peur ;
- surprise ;
- dégoût ;
- mépris/dédain ;
- doute ;
- douleur ;
- grimace ;
- moue ;
- bouche en O ;
- parole/phonèmes ;
- expressions caricaturales.

Chaque expression doit préciser ses effets sur :
- commissures ;
- lèvre supérieure ;
- lèvre inférieure ;
- fente labiale ;
- joues ;
- menton ;
- plis péri-oraux ;
- mandibule ;
- dents visibles ;
- cavité et langue.

Les expressions doivent se combiner sans écraser la morphologie du personnage. Il faut documenter les combinaisons autorisées, les conflits et leur résolution.

---

## 8. Rotation et cohérence multi-angle

### 8.1 Couverture exigée

Pour chacun des axes X, Y, Z : angles de −90° à +90° par pas de 10°, avec retour inverse et contrôles de continuité. Ajouter des rotations composées X+Y, X+Z, Y+Z et X+Y+Z.

Distinguer impérativement :
- rotation globale de la tête ;
- rotation locale de la bouche ;
- rotation/articulation de la mandibule ;
- rotation de la caméra ;
- rotation de la lumière.

Une rotation de caméra n'est pas une rotation anatomique de la tête.

### 8.2 Vérifications

À chaque angle :
- silhouette de la bouche ;
- projection des lèvres ;
- profondeur de la cavité ;
- visibilité des dents et de la langue ;
- occlusion des arcades ;
- raccord avec joues et menton ;
- cohérence des expressions ;
- ombres et reflets ;
- absence d'intersections et de disparition soudaine.

Tester aussi plusieurs ouvertures, expressions, morphologies et styles à des angles représentatifs. Les vues frontale, trois-quarts, profil et arrière doivent être contrôlées ; la cavité intérieure n'a pas à rester visible lorsqu'elle est naturellement occultée.

---

## 9. Éclairage, ombrage et matériaux de la cavité

Les calculs doivent être liés à la géométrie et à la lumière.

### 9.1 Cavité
- profondeur perçue et gradient intérieur ;
- ombres propres ;
- occlusion ambiante ;
- ombres portées par les lèvres, les dents et la langue ;
- lumière indirecte ;
- variation avec ouverture et orientation.

### 9.2 Dents
- éclairage par face ;
- ombres entre dents ;
- occlusion gingivale ;
- reflets contrôlés ;
- différences entre dents supérieures et inférieures ;
- pas de simple bande blanche uniforme.

### 9.3 Lèvres
- ombre du bord supérieur ;
- ombre de contact de la fente ;
- modelé du vermillon ;
- reflets selon la rugosité et l'humidité ;
- ombres des sillons ;
- variations de luminosité selon la forme et la lumière.

### 9.4 Conditions lumineuses
Frontal, latéral gauche/droit, supérieur, inférieur, contre-jour, diffus, dur et dramatique. La bouche fermée et ouverte doivent être testées séparément et en transition.

---

## 10. Audit de l'existant sur la révision indiquée

### 10.1 Contrat et géométrie 2D structurée

Fichiers inspectés :
- \`src/schema/face.ts\`
- \`src/face/mouth/geometry.ts\`
- \`src/face/mouth/types.ts\`
- \`src/face/deform/skin.ts\`
- \`src/face/deform/expression.ts\`
- \`src/render/face/structure/mouth.ts\`
- \`src/render/face/structure/index.ts\`

Constats :
- **IMPLEMENTED** — lèvres supérieure et inférieure comme polygones séparés.
- **IMPLEMENTED** — paramètres de plénitude séparés \`mouth.upperLip\` et \`mouth.lowerLip\`.
- **IMPLEMENTED** — arc de Cupidon et tubercule contrôlables.
- **IMPLEMENTED** — commissures gauche/droite et asymétrie.
- **IMPLEMENTED** — largeur, adaptation à la largeur faciale, courbure de fermeture et ondulation.
- **IMPLEMENTED** — cavité, dents supérieures/inférieures, gencives et langue sous forme de polygones.
- **IMPLEMENTED** — lèvre inférieure et dents inférieures déplacées par le modèle de skinning mandibulaire ; dents supérieures fixes dans le repère supérieur.
- **PARTIAL** — relation avec les joues et le menton via landmarks, contour, plis et champ de tissus ; pas encore une simulation complète de continuité de surface.
- **PARTIAL** — ouverture mandibulaire par déplacements pondérés ; pas de pivot condylien complet démontré.
- **PARTIAL** — expressions : huit axes existent (\`smile\`, \`grimace\`, \`anger\`, \`surprise\`, \`disgust\`, \`disdain\`, \`ooh\`, \`caricature\`) mais pas une grammaire exhaustive de toutes les expressions et de la parole.
- **PARTIAL** — visibilité de certains groupes via paramètres de cavité, dents, gencives et langue ; pas de visibilité/intensité indépendante pour tous les sous-éléments.
- **ABSENT dans les fichiers inspectés** — géométrie indépendante des reliefs bilatéraux sous la lèvre inférieure.
- **ABSENT dans les fichiers inspectés** — paramètres indépendants de courbure locale de chaque commissure et de la forme complète de la fente.
- **ABSENT dans les fichiers inspectés** — grammaire complète des bords vermillon, densité des sillons et microrelief.

Point d'attention : \`mouthGeometry\` construit une lèvre supérieure et une lèvre inférieure, mais la lèvre inférieure est définie autour de la ligne de fermeture et d'une épaisseur globale ; cela ne suffit pas à représenter toutes les formes locales demandées.

### 10.2 Rendu 2D structuré

Fichier : \`src/render/face/structure/mouth.ts\`

Constats :
- **PARTIAL** — dégradé vertical simple pour chaque lèvre.
- **PARTIAL** — reflet sur la lèvre inférieure et reflets localisés sur l'arc de Cupidon/tubercule.
- **PARTIAL** — teinte de lèvre configurable via une couleur générale.
- **PARTIAL** — cavité sombre, dents en blanc cassé, langue et gencives avec couleurs fixes/mélangées.
- **ABSENT dans ce renderer** — texture de surface, sillons, rugosité par région, humidité, matériau lipstick et contrôle indépendant des brillances.
- **ABSENT dans ce renderer** — séparation de couleur et de matériau entre lèvre supérieure et inférieure.
- **PARTIAL** — intensité de quelques reflets dépend de l'éclairage global et du niveau de détail, mais pas d'un contrat de matériau labial.
- **PARTIAL** — ombres aux commissures, mais pas un modèle complet d'occlusion de la cavité et de ses éléments internes.
- **ABSENT dans ce renderer** — modes explicites « un trait », « trait long + trait court », contours partiels paramétrables.

Les matériaux génériques existent dans \`src/materials/\` (surface, specular, gloss), mais le renderer de bouche inspecté ne les applique pas aux lèvres comme des surfaces matérielles dédiées. L'existence du système générique ne prouve donc pas son intégration au Mouth.

### 10.3 Dents

Fichiers : \`src/face/mouth/geometry.ts\`, \`src/face/mouth/types.ts\`, \`src/render/face/structure/mouth.ts\`

- **PARTIAL** — deux groupes géométriques : dents supérieures et inférieures.
- **ABSENT dans les fichiers inspectés** — dents individuelles avec identité, forme, dimensions, position et orientation.
- **ABSENT** — familles incisive/canine/prémolaire/molaire paramétrables.
- **ABSENT** — familles anime carrée, requin, triangulaire, continue, espacée, irrégulière.
- **ABSENT** — densité/espacement/chevauchement/contacts par dent.
- **PARTIAL** — visibilité générale des bandes dentaires dépend de l'ouverture et de l'expression, mais pas de la visibilité individuelle.

La géométrie actuelle produit des bandes/polygones dentaires simplifiés. Elle ne peut pas représenter une dentition universelle avec des dents de formes différentes.

### 10.4 Rotation et tête 3D

Fichiers :
- \`src/schema/face-pose.ts\`
- \`src/head-turntable/types.ts\`
- \`src/head-turntable/math.ts\`
- \`src/head-turntable/engines/nose-mouth.ts\`
- \`src/head-turntable/engines/face-parts.ts\`
- \`src/head-turntable/face-tex.ts\`
- \`src/head-turntable/parts.ts\`
- \`docs/HEAD-TURNTABLE.md\`
- \`docs/HEAD-TURNTABLE-REMAINING.md\`

Constats :
- **PARTIAL** — \`FaceHeadPose\` expose seulement \`yawDeg\`, borné à −75°…+75°.
- **PARTIAL** — head-turntable possède un lacet de tête, un roulis via \`roll\` et un tangage de caméra via \`pitch\`. Ce dernier n'est pas un tangage anatomique indépendant de la tête.
- **PARTIAL** — la tête complète tourne en 3D et le profil de bouche est converti en bosse sur la surface.
- **PARTIAL** — la bouche 3D utilise une bosse de lèvres et une texture peinte sur la surface de tête ; les polygones de cavité, dents et langue sont projetés dans cette texture.
- **ABSENT dans l'architecture inspectée** — cavité buccale entièrement volumétrique avec palais, langue et dents tridimensionnels.
- **ABSENT** — rotation anatomique indépendante de la bouche sur X/Y/Z avec matrice complète d'angles de −90° à +90° par pas de 10°.
- **UNVERIFIED** — cohérence des expressions sur toutes les rotations ; les documents du turntable indiquent explicitement l'absence d'expressions sur les têtes tournées.
- **MISINTEGRATED / PARTIAL** — la géométrie 2D structurée est réutilisée, mais la voie turntable en fait une bosse et une texture ; les détails de matériaux et de profondeur ne sont pas équivalents.

Important : le turntable documente un lacet de 0° à 360° pour la tête entière. Cela ne prouve pas les rotations anatomiques indépendantes sur les trois axes demandées. Le roulis existe, mais le tangage documenté est celui de la caméra.

### 10.5 Lumière et ombrage

Fichiers : \`src/render/face/structure/mouth.ts\`, \`src/schema/face-lighting.ts\`, \`src/head-turntable/paint.ts\`, \`src/head-turntable/face-tex.ts\`

- **PARTIAL** — ombrage et dégradés simples dans le renderer structuré.
- **PARTIAL** — la tête tournée utilise un pipeline général de profondeur, normales, peinture et ombrage.
- **PARTIAL** — le schéma de lumière du visage déclare des rim lights et ombres de contact pour \`mouth\`.
- **ABSENT / NON DÉMONTRÉ** — éclairage propre à chaque région de la cavité, ombres dynamiques des dents sur la langue et les gencives, occlusion détaillée qui évolue avec l'ouverture.
- **ABSENT / NON DÉMONTRÉ** — matériaux labiaux dont roughness, humidité, gloss et reflets sont reliés à la normale de surface.
- **PARTIAL** — palette du turntable comprend \`lip\` et \`mouthIn\`, mais ne constitue pas un matériau de lèvres par région.

### 10.6 Variété et génération combinatoire

Fichier : \`docs/FACE-VARIETY.md\` et générateur \`src/generation/face-variety.ts\`.

- **PARTIAL** — les axes de bouche existants sont composés avec des facteurs de largeur, chair et taille des traits.
- **PARTIAL** — la documentation de variété indique des axes de bouche figés et des paramètres visibles non tirés ; \`mouth.fit\`, \`mouth.gums\` et \`mouth.tongue\` sont notamment signalés comme non échantillonnés dans cette campagne.
- **ABSENT** — générateur combinatoire des familles de lèvres, styles graphiques, textures et matériaux définis dans cette spécification.
- **UNVERIFIED** — diversité visuelle de toutes les combinaisons demandées.

Il faut éviter d'augmenter simplement le nombre de seeds. Les tests doivent mesurer la diversité par attribut visible et détecter les doublons perceptuels.

### 10.7 Tests existants

Fichier : \`tests/face-mouth.test.ts\`.

Tests présents dans le code :
- présence des composants lorsque la bouche est ouverte ;
- absence de cavité/dents/langue lorsque la bouche est fermée ;
- variation de l'arc de Cupidon et du tubercule ;
- asymétrie des commissures ;
- ondulation de la ligne de fermeture ;
- épaisseur/aire indépendante des deux lèvres ;
- adaptation de largeur au visage ;
- suivi de la mandibule par la lèvre inférieure ;
- déplacement différentiel des dents inférieures/supérieures ;
- variation monotone de l'ouverture ;
- maintien d'aire lors de l'élargissement expressif.

Limites :
- ces assertions ne testent pas les familles de dents individuelles ;
- elles ne testent pas les textures, matériaux, couleurs indépendantes et brillances ;
- elles ne testent pas les modes de représentation minimalistes ;
- elles ne testent pas une matrice X/Y/Z de rotation ;
- elles ne valident pas la cavité volumétrique en profil ;
- elles ne démontrent pas à elles seules une qualité artistique.

Les tests ont été lus, mais pas exécutés dans le cadre de cet audit.

---

## 11. Matrice de couverture synthétique

| Domaine | État actuel | Écart principal |
|---|---|---|
| Ancrage bouche/visage | PARTIAL | dépendances anatomiques complètes et surfaces continues |
| Mandibule | PARTIAL | pivot condylien et cinématique complète |
| Lèvres sup./inf. | PARTIAL | richesse morphologique locale et paramètres indépendants |
| Commissures/fente | PARTIAL | courbure locale, ouverture et asymétrie complètes |
| Relief sous-labial | ABSENT | relief central et deux volumes latéraux |
| Visibilité/intensité | PARTIAL | contrôle par élément et par type de visibilité |
| Style de trait | PARTIAL | modes minimalistes et contours partiels |
| Texture labiale | ABSENT | microstructure et sillons |
| Matériau/couleur des lèvres | PARTIAL | matériaux régionaux, lipstick, gloss et humidité |
| Cavité | PARTIAL | volume, profondeur et occlusion dynamique |
| Dentition | PARTIAL | entités individuelles, familles, densité et styles |
| Expressions | PARTIAL | grammaire exhaustive, combinaisons, visèmes |
| Rotation X/Y/Z | PARTIAL | matrice de rotation anatomique et preuves multi-angles |
| Éclairage cavité | PARTIAL | lumière/ombres liées aux surfaces internes |
| Variété combinatoire | PARTIAL | échantillonnage et preuve de diversité visible |
| Animation | PARTIAL / UNVERIFIED | articulation temporelle et synchronisation labiale |

---

## 12. Ordre de travail recommandé — sans créer de générateurs prématurément

### Phase 0 — Stabiliser le contrat et les preuves
- Définir les repères locaux, unités, attaches et transformations.
- Cartographier les deux voies de rendu et leurs différences.
- Établir les invariants et les cas de référence.
- Identifier les paramètres redondants ou non consommés.
- Produire une matrice code → géométrie → renderer → test → artefact.

### Phase 1 — Compléter la géométrie des lèvres
- Morphologie supérieure/inférieure indépendante.
- Bords vermillon, commissures et fente.
- Affaissement de la lèvre inférieure.
- Relief sous-labial central et latéral.
- Visibilité et intensité par élément.
- Modes de trait manga/minimaliste.

### Phase 2 — Système dentaire individuel
- Arcades indépendantes.
- Dents individuelles.
- Familles anatomiques et stylisées.
- Dimensions, orientation, densité, espacement et chevauchement.
- Styles carrés, requin, continus, espacés, irréguliers.

### Phase 3 — Cavité et articulation
- Profondeur et volume intérieur.
- Palais, plancher, langue et gencives.
- Pivot mandibulaire et cinématique.
- Contacts, occlusion et déformations.

### Phase 4 — Expressions et composition
- Familles d'expressions explicites.
- Combinaisons et règles de résolution.
- Relations lèvres/joues/menton/dents/cavité.
- Visèmes et transitions temporelles.

### Phase 5 — Surface et rendu
- Textures et sillons.
- Matériaux des lèvres.
- Couleurs, pigments et rouges à lèvres.
- Reflets, brillance, humidité.
- Ombres de cavité et occlusion.

### Phase 6 — Rotation et intégration 3D
- Rotations anatomiques X/Y/Z.
- Rotation locale et globale.
- Cavité et dents volumétriques.
- Rendu de toutes les vues et expressions.

### Phase 7 — Variété et validation
- Échantillonnage contrôlé et combinatoire.
- Tests adversariaux.
- Tests de régression visuelle.
- Mesures de diversité perceptuelle.
- Artefacts de têtes entières et gros plans.

Ne pas commencer par écrire un générateur de dents ou un générateur de lèvres. Les contrats, repères, attaches, responsabilités de rendu et critères de validation doivent d'abord être approuvés et stabilisés.

---

## 13. Preuves et critères d'acceptation obligatoires

Chaque capacité ajoutée doit fournir :

1. le contrat/type correspondant ;
2. la fonction de géométrie qui le consomme ;
3. le renderer qui transforme cette géométrie en image ;
4. les tests unitaires et d'invariants ;
5. une planche de rendu avant/après ;
6. plusieurs seeds fixes ;
7. des vues frontale, trois-quarts et profil ;
8. des cas normaux, extrêmes et contradictoires ;
9. une vérification de non-régression ;
10. une note documentant les limites connues.

La campagne de validation doit être factorisée : toutes les combinaisons exhaustives ne sont pas nécessaires. Utiliser couverture pairwise, cas limites ciblés, seeds déterministes et échantillons adversariaux. Mesurer les différences de rendu, pas seulement les valeurs numériques.

## 14. Commandes à exécuter avant toute modification de moteur

À lancer depuis la racine du dépôt :

\`\`\`bash
npm test
npm run typecheck
\`\`\`

Puis lancer les scripts d'artefacts pertinents pour :
- diversité faciale et visibilité des paramètres ;
- géométrie de bouche ;
- rendu structuré ;
- tête en rotation ;
- comparaison de captures.

Les commandes exactes doivent être choisies après inspection des scripts réellement présents dans la révision de travail. Ne pas inventer de script ni déclarer une campagne exécutée sans ses sorties.

## 15. Conclusion de l'audit

La base actuelle est utile : elle possède déjà une bouche structurée, deux lèvres distinctes, une ligne de fermeture, un arc de Cupidon, une cavité simplifiée, des dents supérieures/inférieures, une langue, des gencives, des déformations expressives et un lien partiel avec la mandibule.

Mais elle n'est pas encore un moteur universel de bouche. Les écarts les plus structurants sont :
1. dentition individuelle et morphologies stylisées ;
2. géométrie locale et diversité avancée des lèvres ;
3. cavité volumétrique et articulation mandibulaire autour de ses pivots ;
4. matériaux/textures labiales et éclairage intérieur ;
5. rotations anatomiques X/Y/Z ;
6. intégration équivalente entre le renderer structuré et le turntable ;
7. génération combinatoire prouvée par les rendus.

**Décision :** conserver les moteurs existants comme fondation, ne pas créer de générateurs parallèles, et commencer par stabiliser les contrats anatomiques, géométriques et de rendu. Les nouveaux composants ne seront conçus qu'après cette cartographie et la définition des tests d'acceptation.

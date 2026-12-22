# État initial vérifié — audit de couverture et consommation du moteur oculaire

> Révision de travail : branche `feat/hair-grammar`, arbre observé au commit `3a210ab5853ec6aae2cb5084387f7d3c6a595c97`.
> Nature : inspection statique ciblée des sources, schémas, tests et scripts présents dans l'arbre GitHub.
> Important : les tests et scripts n'ont pas été exécutés dans cet environnement. Les résultats de tests décrits comme assertions sont des attentes codées dans le dépôt, pas des résultats d'exécution de cette inspection.

## 1. Verdict provisoire

Le dépôt dispose déjà d'une infrastructure sérieuse de traçabilité de paramètres et de mesure de différences raster. Le moteur oculaire n'est donc pas dépourvu d'audit.

Cependant, la couverture est fragmentée en trois niveaux qui ne doivent pas être confondus :

1. **Couverture de schéma / consommation SVG** : l'audit dynamique de la passe 20 parcourt les feuilles atomiques de `EyeSpec` et cherche un contexte dans lequel leur variation change le SVG.
2. **Couverture pixel** : les balayages manuels de `eye-param-sweeps.ts` mesurent les pixels rasterisés pour une liste de leviers sélectionnés.
3. **Intégration personnage** : la compilation de scène, l'hôte visage, la tête 3D et le corps possèdent des chemins de composition distincts. La présence d'un effet dans un rendu d'œil isolé ne prouve pas sa visibilité dans la tête ou la figure complète.

Conclusion : il serait incorrect de déclarer les 268+ feuilles « visuellement validées » sur la base du test de passe 20. Ce test vérifie la modification du SVG dans au moins un contexte, et non la visibilité dans tous les contextes ni dans le personnage complet.

## 2. Sources directement identifiées

### Schémas

- `src/schema/eye.ts` — composition de `EyeSpec`.
- `src/schema/eye-shape.ts`
- `src/schema/eye-lids.ts`
- `src/schema/eye-canthi-fold.ts`
- `src/schema/eye-iris-pupil.ts`
- `src/schema/eye-iris-layers.ts`
- `src/schema/eye-pupil-profile.ts`
- `src/schema/eye-gaze-expression.ts`
- `src/schema/eye-head-turn.ts`
- `src/schema/eye-eyebrow.ts`
- `src/schema/eye-lashes.ts`
- `src/schema/eye-microdetail.ts`
- `src/schema/eye-periocular.ts`
- `src/schema/eye-cornea.ts`

### Consommation et rendu

- `src/render/eye/eye.ts` — orchestrateur du rendu de l'œil.
- `src/render/eye/globe-inner.ts`
- `src/render/eye/micro-render.ts`
- `src/render/eye/periocular-render.ts`
- `src/render/eye/canthus-lines.ts`
- `src/render/eye/skin-relief-render.ts`
- `src/render/face/components.ts`
- `src/render/face/face.ts`
- `src/render/body.ts`
- `src/render/registry.ts`
- `src/compile.ts`
- `src/schema/scene.ts`

### Vérification et balayages

- `scripts/lib/eye-param-audit.ts`
- `scripts/lib/eye-param-sweeps.ts`
- `scripts/lib/verify-eye-render.ts`
- `scripts/eye-consume46.ts`
- `scripts/eye-headroom46.ts`
- `tests/eye-pass20-audit.test.ts`
- `tests/eye-params-consumed.test.ts`
- `tests/eye-pass20-verify.test.ts`
- tests spécialisés des passes 21 à 49, tests de cils, iris, microdétails, LOD, rotation, paire d'yeux et pipeline tête/corps.

Cette liste est un ensemble de points d'entrée confirmés, pas encore la matrice exhaustive de tous les consommateurs.

## 3. Inventaire initial des domaines déclarés

Les éléments ci-dessous sont extraits des schémas courants. Ils ne représentent pas encore les plages visuellement utiles.

| Domaine | Paramètres / plage déclarée identifiée | Remarque |
|---|---|---|
| Silhouette | largeur/hauteur 10–4000 ; inclinaison −30°…+30° ; upperFraction 0,4…0,8 ; openness 0,05…1,2 ; lowerPeak 0,3…0,75 | 12 styles enum ; toutes les combinaisons ne sont pas démontrées |
| Regard local | yaw −45°…+45° ; pitch −35°…+35° ; travel 0,3…1,5 | Globe / iris / pupille / reflets doivent rester cohérents |
| Rotation de tête de l'œil | yaw −75°…+75° ; pitch −60°…+60° ; azimuth −55°…+55° ; radiusFactor 1,5…8 ; modèles flat/sphere ; parallax booléen | Ce bloc est distinct de la pose globale de la tête |
| Canthi | caruncle 0…1,5 ; tilt −35°…+35° ; position −1…+1 ; roundness, relief, depth, visibility Unit | Plica et épicanthus conditionnent certains effets |
| Paupières | thickness 0,01…0,2 ; crease.height 0…0,6 ; crease.span 0,2…1 ; tension −1…+1 ; compression ; profils de bord ; liner | Nombreux paramètres conditionnels |
| Sourcil | gap 0…1 ; thickness 0,02…0,4 ; tilt −30°…+30° ; length 0,6…1,6 ; hairs 0…160 ; pinch −1…+1 | Le placement sur hôte peut changer le comportement |
| Cils | count borné selon groupe ; length 0,02…0,6 ; thickness 0,1…1,5 ; sweep 0…60° ; angle −45°…+45° ; dispersion, clump, bend −60°…+80°, span, rootFuse | Les groupes haut/bas et cils externes doivent être séparés |
| Microdétails | pores, ridules, vaisseaux, humidité, imperfections, textures, contact palpébral, LOD 8…8000 px | LOD peut réduire ou supprimer l'effet |
| Périoculaire | visibility, volume, transition ; cheekJoin shadow/lift ; orbit brow/malar/margin | Enveloppe et orbite anatomique sont des branches différentes |
| Cornée | curvature 0,3…1,1 ; depth 0,2…1,2 ; index 1,05…2 ; refraction 0…3 ; haze/projection Unit | Opt-in ; effet conditionné par présence du bloc |
| Iris/pupille | nombreux sous-paramètres de couches, fibres, motifs, profils, multiples, profondeur et réponse lumineuse | Le fichier `eye-iris-pupil.ts` est volumineux ; inventaire atomique complet restant à générer |

Les domaines `Unit` doivent être reliés à leur définition canonique dans `src/schema/primitives.ts` dans le registre détaillé. Ne pas recopier implicitement leur plage dans ce rapport.

## 4. Ce que les outils actuels prouvent réellement

### 4.1 Audit dynamique de la passe 20

`scripts/lib/eye-param-audit.ts` :
- construit récursivement les feuilles scalaires du schéma `EyeSpec` ;
- teste nombres, enums, booléens et chaînes ;
- génère plusieurs contextes qui activent des fonctionnalités conditionnelles ;
- compare les SVG compilés ;
- cherche parfois un paramètre frère qui active la condition d'une feuille ;
- classe les feuilles en `consumed`, `orphan` ou `exempt`.

`tests/eye-pass20-audit.test.ts` affirme dans son commentaire que le test couvre au moins 268 feuilles et exige zéro orphelin. Le test vérifie aussi les exemptions documentées et quelques relations `gatedBy`.

**Limites observées dans la conception :**
- la preuve est un changement de SVG, pas un changement de pixels ;
- un changement de quelques caractères SVG suffit à faire passer une feuille ;
- la consommation n'est prouvée que dans au moins un contexte du pool ;
- ce n'est pas une mesure de la plage utile ni une mesure de visibilité multi-résolution ;
- les feuilles complexes non scalaires ne sont pas nécessairement représentées comme des paramètres atomiques indépendants ;
- les contextes d'activation doivent rester synchronisés avec les nouvelles conditions introduites dans le moteur.

### 4.2 Balayages pixel

`scripts/lib/eye-param-sweeps.ts` :
- rasterise avec Resvg ;
- compare les pixels entre valeur basse et haute ;
- utilise des seuils de pixels par levier ;
- active explicitement certaines dépendances avec `needs`.

`tests/eye-params-consumed.test.ts` impose le seuil `minPixels` de chaque balayage, 150 par défaut.

**Limites observées :**
- les balayages sont une liste écrite à la main et ne sont pas dérivés de toutes les feuilles du schéma ;
- plusieurs bornes balayées sont des bornes de campagne choisies, pas les bornes du schéma ;
- les tests comparent généralement deux valeurs, pas une courbe de réponse complète ;
- les mesures sont faites sur une composition d'œil de diagnostic, pas systématiquement sur un hôte visage, une tête 3D et un personnage complet ;
- un changement de pixels global ne prouve pas à lui seul que le changement a lieu dans la région anatomique attendue. Il faut un masque de région et une mesure locale ;
- les seuils absolus de pixels dépendent de la taille du rendu. Il faut aussi rapporter une proportion normalisée et une mesure de contraste.

### 4.3 Sondes de la passe 46

`scripts/eye-consume46.ts` compare certains leviers sur trois finis (`shaded`, `flat`, `cel`) et rapporte une proportion de pixels modifiés.

`scripts/eye-headroom46.ts` mesure certaines plages sur un petit échantillon d'yeux aléatoires et les règles de `verifyEye`.

**Limites observées :**
- les listes de leviers sont sélectives ;
- `eye-headroom46` n'est pas un audit complet de tous les champs ;
- la marge de vérification n'est pas équivalente à la plage perceptuelle ;
- les sorties de la passe 46 ne doivent pas être présentées comme des mesures de la révision courante sans rejouer les scripts.

## 5. Chaîne de rendu confirmée

Le chemin de scène confirmé par lecture du code est :

`SceneSpec → compileScene → expandPlacements → placedEyesOf / publishedOrbits → CompileCtx → compileObject → compileEye / compileHost / compileBody / compileHead3d`.

Dans `compile.ts` :
- les placements sont développés ;
- les yeux posés sont regroupés par hôte ;
- les orbites publiées sont calculées pour les hôtes visage ;
- le contexte transmet la lumière, les hôtes, les orbites, les yeux placés, les données du corps et le pixelRatio ;
- les objets développés sont compilés puis assemblés dans les calques underlay, body, overlay et top.

Dans `render/eye/eye.ts` :
- `resolveEye` applique archétype, expression, réponse de pupille, suivi de l'iris, cornée et apparence ;
- `eyeTurn` calcule la rotation locale ;
- `withAutoLod` résout la largeur apparente en pixels ;
- l'orchestrateur appelle globe, paupières/plis, surface de paupière, compression, périoculaire, relief cutané et sourcil ;
- le résultat est assemblé en couches.

Dans `render/face/components.ts` :
- les orbites publiées par les yeux posés alimentent le registre de composants du visage ;
- les composants tête, nez, orbites, oreilles, bouche, menton, cheveux et cou alimentent le système d'ombres/contacts.

Dans `render/body.ts` :
- le corps récupère les paramètres de visage et les landmarks via `hostFace` ;
- il dérive l'ancre du cou ;
- il partage les couleurs de peau et le contour du cou ;
- il ne consomme pas directement les paramètres oculaires. Le corps est relié à la tête par l'hôte visage et l'ancre du cou, pas par un appel au moteur d'œil.

**Conséquence :** l'existence d'un pipeline de scène figure entière est confirmée par les objets `host` + `body`, mais cela ne signifie pas que tous les microdétails oculaires sont visibles ou même dessinés dans chaque sortie. Le rendu visage, le rendu tête 3D et le rendu figure complète doivent être testés séparément.

## 6. Lacunes et risques concrets identifiés

1. **Écart de couverture entre schéma et balayages pixels** : le test de la passe 20 est dynamique, le test pixel est manuel. Il manque un pont automatisé générant des cas pixelisés pour chaque feuille avec les préconditions appropriées.
2. **Absence de plage utile mesurée pour chaque feuille** : les bornes du schéma ne disent pas où l'effet devient perceptible, saturé, neutralisé ou invalide.
3. **Absence de mesure régionale universelle** : les tests de pixels devraient vérifier que les pixels changés se trouvent dans la région attendue, pas seulement quelque part dans l'image.
4. **LOD insuffisamment croisé avec les paramètres** : il faut mesurer la visibilité des microdétails selon largeur apparente, pixelRatio, rotation, zoom, fini et occlusion.
5. **Conditions d'activation** : les paramètres optionnels doivent être testés absents, nuls, neutres, actifs et en interaction avec leur interrupteur.
6. **Visibilité sous pose** : le rendu isolé ne valide pas l'effet en face, trois-quarts, profil, ni les masques de cheveux/nez/arcade.
7. **Pipeline figure** : le corps dépend du visage pour le cou et la peau, mais aucun consommateur direct des yeux n'est visible dans `compileBody`. L'intégration des yeux doit donc être vérifiée au niveau scène/hôte/tête, pas imputée au moteur du corps.
8. **Grammaires de rides** : `canthusLines` couvre des ridules en éventail près du canthus et `skinRelief.lines` des ridules sur bandes de paupière. Rien dans ces schémas ne suffit à démontrer une grammaire de vieillissement complète de la tempe vers l'oreille ou une grammaire glabellaire.
9. **Documentation de validation** : les résultats de campagne doivent être associés au commit et aux commandes exactes. Les anciens artefacts ne prouvent pas automatiquement l'état de HEAD.

## 7. Protocole de mesure à exécuter

### Phase A — registre atomique complet

Générer automatiquement une table depuis `EyeSpec` :
- chemin atomique ;
- type Zod ;
- min/max/int/enum ;
- défaut ;
- optional/nullable ;
- condition d'activation ;
- générateurs qui produisent la feuille ;
- consommateurs directs et indirects.

Ne pas compter seulement les champs numériques : inclure enums, booléens, couleurs, objets optionnels, tableaux et unions. Les tableaux doivent être dépliés selon leur schéma d'élément et les contraintes de cardinalité.

### Phase B — traçage

Pour chaque feuille, établir :
- générateur / preset ;
- valeur après résolution ;
- consommateur géométrique ;
- consommateur renderer ;
- couche SVG ;
- ordre de rendu / masque ;
- relation d'occlusion ;
- LOD et transformations appliqués.

### Phase C — matrice de valeurs

Pour chaque nombre : min, min+epsilon, 10 %, 25 %, 50 %, 75 %, 90 %, max-epsilon, max, défaut et seuils de branches. Pour enums : toutes les valeurs. Pour couleurs : variations de teinte, luminance et saturation contrôlées. Pour optionnels : absent/null/présent.

Les préconditions doivent être explicites. Tester aussi les interactions où deux paramètres sont chacun consommés isolément mais se neutralisent ensemble.

### Phase D — preuves raster

Pour chaque cas :
- SVG et PNG conservés ;
- image de base et image modifiée ;
- diff global ;
- diff dans le masque anatomique attendu ;
- proportion de pixels modifiés ;
- contraste local ;
- aire visible ;
- fraction masquée ;
- largeur de trait en pixels ;
- temps de rendu et taille SVG.

### Phase E — contextes

Exécuter sur :
- œil isolé ;
- paire d'yeux posée ;
- visage complet ;
- tête 3D ;
- figure complète (host + body) ;
- face / trois-quarts / profil ;
- shaded / flat / cel ;
- plusieurs tailles de tête et de sortie ;
- cheveux et accessoires masquant partiellement les yeux.

### Phase F — clôture

Ne déclarer un paramètre :
- **consommé** que si la valeur arrive au consommateur ;
- **géométriquement actif** que si la géométrie change ;
- **visuellement actif** que si les pixels de la région attendue changent ;
- **visible dans un contexte** que si l'effet survit aux couches, masques, LOD et transformations de ce contexte ;
- **universel** que si la matrice des contextes et interactions définie est satisfaite.

## 8. Tests et commandes à rejouer localement

Les scripts de test présents sont des points de départ. À exécuter sur le commit exact :
- `npm test -- tests/eye-pass20-audit.test.ts`
- `npm test -- tests/eye-params-consumed.test.ts`
- `npm test -- tests/eye-microdetail.test.ts`
- `npm test -- tests/eye-lod-cornea-edge.test.ts`
- `npm test -- tests/eye-pass49.test.ts`
- `npm test -- tests/orbit-publish.test.ts`
- `npm test -- tests/pipeline-head-3d.test.ts`
- `npm test -- tests/pipeline-body.test.ts`
- `npm run typecheck`

Les scripts `eye-consume46.ts` et `eye-headroom46.ts` doivent être rejoués explicitement et leurs sorties archivées. Les noms de tests sont confirmés dans l'arbre du dépôt ; aucun résultat d'exécution n'est revendiqué ici.

## 9. Questions restant ouvertes

- Nombre exact de feuilles atomiques dans la révision auditée : le test historique impose au moins 268, mais le nombre actuel doit être produit par exécution.
- Couverture exhaustive des paramètres d'iris et de pupille par des balayages raster : non établie.
- Courbes de réponse et seuils perceptuels de toutes les feuilles : non établis.
- Couverture des combinaisons multi-paramètres : non établie.
- Visibilité de chaque paramètre en contexte tête 3D / figure entière : non établie.
- Couverture des occlusions cheveux, accessoires, paupières, nez et arcade : non établie pour toutes les feuilles.
- État actuel des tests : non exécuté dans cette inspection.

## 10. Décision

Ne pas ajouter de générateurs ni de paramètres au moteur à ce stade.

La prochaine tâche de code doit être un outil de couverture qui relie automatiquement :
`schema leaf → préconditions → values → compile → raster → region mask → contexts → report`.

Il doit compléter les scripts existants plutôt que les remplacer. Les anciens outils restent utiles, mais leurs rapports doivent être normalisés sous un format commun, versionnés par commit, et différencier preuve SVG, preuve géométrique, preuve pixel et preuve personnage complet.

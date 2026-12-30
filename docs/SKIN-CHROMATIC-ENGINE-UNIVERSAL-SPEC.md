# Universal Skin Chromatic Engine — spécification et audit de couverture

> **Statut : audit documentaire initial — ne constitue pas une validation exhaustive de tout le dépôt.**
> Branche examinée : `feat/hair-grammar`.
> Périmètre de cette passe : contrats de peau, ombrage SVG de la tête et du cou, apparence, régions faciales, ombrage pixel du corps, ancrage de teinte et tests/documentation directement identifiés.
> **Aucune implémentation n'est proposée ici.** Les éléments non vérifiés restent explicitement marqués comme tels.

## 0. Règles de preuve et vocabulaire

Chaque capacité doit être classée selon trois niveaux indépendants :

1. **Déclarée** : contrat, type, schéma ou configuration présent.
2. **Consommée** : une fonction de production lit effectivement la donnée et l'utilise.
3. **Visible / validée** : une preuve de rendu ou une mesure démontre une influence perceptible dans le résultat final.

Une déclaration ne prouve pas la consommation. Une consommation ne prouve pas une visibilité utile. Un test unitaire de calcul ne prouve pas à lui seul la qualité visuelle du pipeline complet.

Statuts utilisés :
- **Couvert et vérifié** : déclaration, consommation et preuve adaptées disponibles.
- **Partiel** : une partie du phénomène est représentée, ou la couverture est limitée à une région/pipeline.
- **Non couvert dans le périmètre inspecté** : aucun mécanisme correspondant n'a été identifié dans les fichiers examinés.
- **Non vérifié** : la présence ou la consommation complète n'a pas pu être établie.
- **Contradictoire / divergent** : mécanismes parallèles ou réglages qui ne garantissent pas le même résultat.

Les mentions « absent » signifient toujours « non trouvé dans le périmètre et les chemins inspectés », jamais « absent de tout le dépôt » sans recherche exhaustive.

---

## 1. Inventaire des phénomènes chromatiques cutanés

### 1.1 Phénomènes effectivement représentés dans le périmètre inspecté

| Phénomène | Mécanisme observé | État |
|---|---|---|
| Couleur de base | `Appearance.base`, dérivée de la couleur d'hôte et étalonnée | Partiel : couleur uniforme ou dégradé général, pas une grammaire complète de carnation |
| Ombre chromatique | `Appearance.light.shadow` ou teinte dérivée | Couvert pour l'ombrage, pas pour la pigmentation |
| Teinte de lumière | `Appearance.light.light` ou teinte dérivée | Couvert pour l'éclairage |
| Lumière de contour | `Appearance.light.rim`, Fresnel et systèmes de rim | Partiel : plusieurs mécanismes à distinguer |
| Variation lumière/ombre | terminateur directionnel, ombrage de forme, atténuation | Couvert dans le pipeline de tête inspecté |
| Diffusion sous-cutanée stylisée | bande chaude au terminateur via `SkinSubsurface` | Partiel : approximation liée au terminateur, pas diffusion volumétrique indépendante |
| Rougeur des ailes du nez | `SkinNoseDetail.alarBlush` | Partiel : limitée à la sous-région du nez |
| Rougeur des joues | `FaceParams.blush` déclaré | Non vérifié : consommateur et rendu final à tracer |
| Rugosité régionale | sept coefficients régionaux | Couvert au niveau matériau/reflet dans les fichiers inspectés |
| Reflet diélectrique | intensité, largeur, teinte, Fresnel | Couvert dans le pipeline SVG inspecté |
| Brillance de zone T | `oiliness` sur front, nez, menton | Partiel : modèle stylisé et zones discrètes |
| Pores / grain | bruit fractal teinté de la couleur d'ombre | Partiel : texture procédurale, pas morphologie cutanée complète |
| Variation visage/corps | palette du corps et option `skinAnchor` | Partiel : correction optionnelle, non activée par défaut selon la documentation |
| Occlusion et ombres portées | relief, occlusion, ombres pixel du corps et ombres de contact faciales | Partiel : chemins de rendu distincts à auditer ensemble |

### 1.2 Phénomènes non établis par les fichiers examinés

Aucun mécanisme indépendant n'a été établi dans ce périmètre pour :
- carte de pigmentation spatiale et multi-échelle ;
- taches de rousseur, lentigos, nævus, mélasma, vitiligo, hyper/hypopigmentation ;
- rougeurs vasculaires distribuées avec intensité, profondeur et étendue anatomique ;
- réseau vasculaire visible / capillaires / marbrures / cyanose ;
- hématomes et évolution chromatique par stade ;
- cicatrices avec couleur, vascularité et vieillissement propres ;
- variations chromatiques régionales pilotées par âge, épaisseur cutanée ou exposition ;
- transmission sous-cutanée spatialement localisée, distincte de la bande du terminateur ;
- interaction explicite pigmentation × vascularisation × épaisseur × éclairage ;
- animation temporelle de ces phénomènes.

Ces éléments sont **à confirmer par recherche exhaustive dans le dépôt** avant de les déclarer définitivement absents.

---

## 2. Grammaire des carnations et sous-tons

### 2.1 État observé

Le contrat `Appearance` reçoit une couleur de base hexadécimale et expose :
- `contrast`, `saturation`, `brightness` dans [-1, 1] ;
- des teintes explicites ou dérivées pour ombre, lumière et rim ;
- un dégradé de 0 à 8 arrêts ;
- des effets génériques de réflexion, réfraction, émission, glow et bloom.

`resolveAppearance` dérive les couleurs d'ombre et de lumière depuis la couleur de base. Le code de mélange de `src/core/color.ts` opère en lumière linéaire. `src/relief/oklab.ts` fournit également des transformations OKLab/LCh, notamment utilisées dans le modèle de lumière du relief.

### 2.2 Limites

- Aucun contrat de sous-ton cutané explicite (undertone hue/chroma, température, olive, rouge, doré, neutre, etc.) n'a été identifié dans les schémas examinés.
- Les réglages globaux saturation/brightness/contrast ne constituent pas une grammaire de carnation.
- La teinte de base ne décrit pas à elle seule la distribution anatomique des couleurs.
- Le fait que des utilitaires OKLab existent ne prouve pas que toutes les opérations de peau les utilisent.
- Les couleurs dérivées d'ombre/lumière sont des couleurs d'éclairage, non des paramètres de pigmentation intrinsèque.

**Conclusion : partiel.** Le moteur sait résoudre et transformer une couleur de base ; une grammaire universelle de carnation/sous-ton n'est pas démontrée.

---

## 3. Grammaire de pigmentation

### 3.1 Données observées

Dans `FaceParams`, `blush: Unit` est déclaré avec défaut 0 et documenté comme « joues rosées ». Dans `SkinNoseDetail`, `alarBlush: Unit` pilote une rougeur des ailes du nez. Le code de `skinShading` mélange une teinte d'ombre avec `#c25048` pour construire cette rougeur.

### 3.2 Lacunes de preuve

Le consommateur de `FaceParams.blush` n'a pas été localisé dans cette passe. Il ne faut donc pas annoncer le blush des joues comme fonctionnel sans retrouver :
- le chemin exact de lecture ;
- la forme spatiale appliquée ;
- la couleur et le mode de composition ;
- son ordre dans le pipeline ;
- son comportement sous différents éclairages et styles ;
- une preuve de rendu final.

Aucune grammaire générale de pigmentation (masques, formes, densité, bord, irrégularité, couches, profondeur, symétrie, échelle) n'est établie par les fichiers inspectés.

**Conclusion : non vérifié pour le blush des joues ; partiel pour la rougeur des ailes du nez ; non couvert dans le périmètre pour une grammaire générale de pigmentation.**

---

## 4. Grammaire de vascularisation et diffusion sous-cutanée

### 4.1 Diffusion sous-cutanée actuelle

`SkinSubsurface` expose :
- `strength: Unit`, défaut 0,45 ;
- `color: Hex | null`, défaut null ;
- `width: Unit`, défaut 0,5.

Dans `skinShading`, la couleur par défaut est dérivée de la couleur d'ombre et mélangée avec un rouge sang (`#c25048`). L'effet est injecté dans un arrêt du dégradé du terminateur. La force et la largeur modulent l'alpha de cette bande.

### 4.2 Interprétation exacte

Ce mécanisme représente une **rougeur chaude stylisée à la transition lumière/ombre**. Il ne constitue pas, à lui seul :
- une simulation de diffusion volumétrique ;
- un réseau de vaisseaux ;
- une carte de vascularisation ;
- une rougeur indépendante de l'éclairage ;
- une diffusion spatialement localisée selon l'épaisseur des tissus.

### 4.3 À vérifier

- Autres consommateurs de `subsurface` dans le dépôt.
- Éventuels mécanismes de transmission dans le moteur de relief et les matériaux.
- Différences entre tête SVG, cou SVG et corps pixel.
- Possibilité de conserver une rougeur intrinsèque lorsque la lumière change.
- Toute dépendance anatomique à l'épaisseur, aux zones fines ou aux tissus sous-jacents.

**Conclusion : partiel.** Une approximation chromatique au terminateur est prouvée ; une grammaire de vascularisation n'est pas démontrée.

---

## 5. Grammaire des textures et matériaux

### 5.1 Paramètres déclarés dans `SkinMaterial`

Toutes les valeurs `Unit` sont bornées à [0, 1].

| Paramètre | Domaine / défaut | Consommateur observé |
|---|---:|---|
| `model` | `skin` / défaut `skin`, ou `legacy` | sélection du modèle d'ombrage à tracer au niveau appelant |
| `roughness.forehead` | [0,1] / 0,42 | calcul des reflets |
| `roughness.nose` | [0,1] / 0,34 | calcul des reflets |
| `roughness.cheeks` | [0,1] / 0,62 | calcul des reflets |
| `roughness.temples` | [0,1] / 0,58 | calcul des reflets |
| `roughness.chin` | [0,1] / 0,5 | calcul des reflets |
| `roughness.upperLip` | [0,1] / 0,55 | calcul des reflets |
| `roughness.neck` | [0,1] / 0,68 | calcul des reflets |
| `specular.strength` | [0,1] / 0,5 | alpha du reflet |
| `specular.broadness` | [0,1] / 0,6 | taille du reflet |
| `specular.fresnel` | [0,1] / 0,3 | alpha Fresnel |
| `specular.tint` | [0,1] / 0,06 | mélange de la couleur du reflet |
| `subsurface.strength` | [0,1] / 0,45 | alpha de la bande au terminateur |
| `subsurface.color` | hex ou null / null | couleur de la bande |
| `subsurface.width` | [0,1] / 0,5 | largeur/force de la bande |
| `softness` | [0,1] / 0,6 | largeur du terminateur |
| `oiliness` | [0,1] / 0,3 | amplification des reflets de zone T |
| `pores` | [0,1] / 0,25 | activation/intensité de la couche de pores |
| `noseDetail.tipShine` | [0,1] / 0 | reflet concentré sur la pointe |
| `noseDetail.alarBlush` | [0,1] / 0 | rougeur stylisée des ailes |

### 5.2 Consommation observée

- `skinShading` calcule les spots spéculaires par région, leur taille, leur alpha et leur douceur.
- `spotLayers` dessine les ellipses de reflet.
- `fresnelLayer` dessine l'éclaircissement de bord.
- `poreLayer` produit un bruit fractal teinté par la couleur d'ombre, limité par des ellipses régionales.
- `compileSkin` assemble les couches dans l'ordre : base → forme → terminateur → atténuation → zones → reflets → Fresnel → pores → effets d'apparence.
- `compileNeckSkin` réutilise les mêmes briques, avec un terminateur guidé par les normales du cou et des bandes de volume.

### 5.3 Limites

Le paramètre `roughness` influence surtout le reflet dans les consommateurs observés ; il ne prouve pas un modèle microphysique complet de rugosité. Le bruit des pores est un effet procédural de rendu, pas une géométrie de pores. Les textures de surface ne sont pas encore démontrées comme animables ou dépendantes de l'âge.

---

## 6. Graphe des dépendances anatomiques et chromatiques

### 6.1 Graphe observé

```text
FaceParams.skin (Appearance) ──> resolveAppearance(base, spec)
                                      │
FaceParams.skinMaterial ──────────────┤
                                      v
LightSpec ─────────────────────> skinShading(material, light, regions, appearance)
                                      │
Face landmarks + noseGeometry ─> skinRegions(...)
                                      │
                                      v
                         SkinShading + SkinRegions
                                      │
                    ┌─────────────────┴────────────────┐
                    v                                  v
              compileSkin                         compileNeckSkin
            tête SVG                                 cou SVG
                    │                                  │
                    └──────────> effets appearance <───┘

Body host skin ──> paletteOf / LightModel / shadePixels
                         │
                         └── skinAnchor optionnel (désactivé par défaut documenté)
```

### 6.2 Relations prouvées

- `skinRegions` relie les repères anatomiques aux ellipses nommées : front, nez, joues, tempes, menton, lèvre supérieure, cou et épaules.
- Le matériau utilise les noms de régions, pas leurs coordonnées.
- Le cou partage `SkinShading` et les couches communes avec la tête ; sa géométrie apporte des normales et des bandes de volume.
- La tête et le cou partagent l'apparence de base, mais le cou applique aussi un assombrissement propre lié à `neck.shade`.
- Le corps pixel possède une chaîne d'ombrage séparée et un ancrage de teinte optionnel.

### 6.3 Relations à vérifier

- oreilles, mains, doigts, pieds, articulations et surfaces corporelles éloignées ;
- raccord visage/cou/torse/bras/mains dans toutes les poses ;
- propagation des marques de pigmentation sur les déformations ;
- occlusion des marques par cheveux, vêtements et accessoires ;
- cohérence des cartes de peau sous rotation 3D et changement de caméra.

---

## 7. Paramètres atomiques et domaines de valeurs

### 7.1 Règle d'inventaire

Les tableaux ci-dessus inventorient les paramètres des contrats de peau directement examinés. Ils ne doivent pas être présentés comme l'inventaire total du dépôt : il reste à examiner les paramètres d'apparence, de lumière, de visage, de corps, de relief, de rendu et de génération qui influencent indirectement la peau.

### 7.2 Paramètres génériques influençant la peau

Dans `Appearance` :
- `light.shadow/light/rim` : couleur hex ou null ;
- `rimStrength`, `shadowShift`, `gradient[].offset`, `gradient[].opacity`, `texture.scale/intensity`, `opacity`, `emission.intensity`, `reflection.intensity/size`, `refraction.strength/scale`, `glow.radius/intensity`, `bloom.radius/intensity/threshold` : [0,1] ;
- `contrast/saturation/brightness` : [-1,1] ;
- `shading.mode` : `smooth` ou `cel` ; `bands` : 2 ou 3.

Ces paramètres sont déclarés dans un contrat partagé avec d'autres composants. Il faut prouver individuellement leur consommation par le chemin de peau ; leur simple présence dans `Appearance` ne suffit pas.

### 7.3 Paramètres anatomiques

`skinRegions` dérive des ellipses depuis les repères du visage et la géométrie du nez. Les coordonnées ne sont donc pas des paramètres du matériau. Les dimensions exactes sont calculées par formules dans `src/face/regions.ts`. Le tableau des formules et leurs dépendances doit être conservé lors de l'audit approfondi.

---

## 8. Traçabilité des consommateurs

| Source | Donnée | Consommateur identifié | Preuve / limite |
|---|---|---|---|
| `src/schema/skin-material.ts` | SkinMaterial | `skinShading`, `poreLayer`, compilation tête/cou | contrat et consommation partielle établis |
| `src/schema/appearance.ts` | Appearance | `resolveAppearance`, `wrapSkin`, couches de base/effets | chaque axe doit être tracé séparément |
| `src/face/regions.ts` | régions anatomiques | `skinShading`, `compileZones`, `poreLayer` | formules de régions établies |
| `src/skin/shading.ts` | modèle numérique de peau | couches SVG et cou | consommation directe établie |
| `src/skin/layers.ts` | couches de rendu | tête et cou | ordre canonique identifié |
| `src/skin/zones.ts` | zones diffuses | tête et cou selon filtre `only` | éclairage diffus, pas pigmentation |
| `src/render/neck/skin.ts` | peau du cou | compilation du cou | géométrie et normales propres au cou |
| `src/body/volume/shade-pixels.ts` | couleur, normales, AO, lumière | corps pixel | pipeline séparé |
| `src/body/volume/skin-anchor.ts` | albédo cible | `shadePixels` si option active | option documentée inactive par défaut |
| `src/relief/oklab.ts` | transformations OKLab | modèle de relief | ne prouve pas usage par toute la peau |
| `src/schema/face.ts` | `blush` | consommateur non localisé | non vérifié |

**Action d'audit obligatoire avant de clore cette section :** rechercher tous les imports, appels, accès de propriétés et chemins de sérialisation de chaque champ, y compris les chemins indirects et les consommateurs de génération. Produire une ligne par paramètre, pas seulement par fichier.

---

## 9. Matrice des combinaisons et incompatibilités

Les interactions suivantes doivent être testées ; elles ne sont pas toutes validées par les tests actuels.

| Combinaison | Risque / question à vérifier |
|---|---|
| Carnation foncée × éclairage intense | écrêtage, perte de chroma, highlights gris/blancs non souhaités |
| Sous-ton olive × ombre froide | dérive chromatique et perte de l'identité du teint |
| Pigmentation × blush | superposition, masquage, cumul d'alpha |
| Rougeur vasculaire × subsurface | double rougeur ou rougeur confondue avec l'ombre |
| Pores × blush/taches | texture qui traverse les marques ou les efface |
| Rugosité × huile | paramètres qui se compensent ou se contredisent |
| Cel × subsurface | bande rouge continue, rupture trop dure ou effet absent |
| Gradient × pigmentation | ordre des couches et conservation des couleurs locales |
| Réfraction × opacité | effet de translucidité réellement visible ou simple opacité |
| Tête SVG × cou SVG × corps pixel | discontinuité de teinte, contraste et style |
| Rotation × zones elliptiques | régions non réorientées avec l'anatomie |
| Animation × bruit procédural | scintillement, déplacement des marques, instabilité temporelle |

Aucune incompatibilité ne doit être déclarée certaine sans reproduire le cas. Les combinaisons ci-dessus sont des axes de validation, pas des défauts prouvés.

---

## 10. Traduction artistique multi-styles

Le schéma d'apparence possède au moins deux modes de shading (`smooth`, `cel`) et des paramètres génériques de contraste, saturation, texture et effets. Le modèle de relief possède aussi des styles `soft`, `cel2`, `cel3`.

Cela ne démontre pas une traduction complète et cohérente de la pigmentation/vascularisation dans tous les styles.

Pour chaque style, l'audit doit vérifier :
- quelles couches restent indépendantes ;
- quelles couches sont fusionnées ou simplifiées ;
- comment les contours et dégradés sont quantifiés ;
- comment les marques sont conservées à faible résolution ;
- comment le chroma et la luminance sont adaptés ;
- si les mêmes paramètres ont une sémantique comparable ;
- si tête, cou et corps suivent le même profil.

Styles à couvrir : réaliste, semi-réaliste, anime, manga, cel-shading, peinture/illustration, stylisé minimal, monochrome/encrage.

---

## 11. Architecture temporelle et animation

Dans les fichiers examinés, aucun contrat temporel dédié à la peau n'a été identifié. Les paramètres inspectés décrivent principalement un état statique.

À vérifier dans le reste du dépôt :
- identifiants stables des marques et cartes ;
- ancrage aux surfaces anatomiques et suivi des déformations ;
- interpolation des paramètres et des couleurs ;
- stabilité des coordonnées en rotation ;
- variation temporelle de vascularisation, rougeur, sueur, salissure et blessures ;
- cohérence de texture entre frames ;
- synchronisation avec lumière, caméra, expression et mouvement ;
- absence de flicker et de popping.

Ne pas inventer un système d'animation dans ce document : établir ce que l'architecture actuelle expose réellement et ce qui manque.

---

## 12. Matrice de validation et preuves visuelles

### 12.1 Tests identifiés

`tests/skin-light.test.ts` vérifie notamment :
- température de couleur et douceur du rig lumineux ;
- influence de la lumière par classe de matériau ;
- contrat strict du matériau (pas de metallic) ;
- influence régionale de roughness sur taille, alpha et douceur du reflet ;
- indépendance matériau/géométrie sur les intensités ;
- teinte diélectrique du reflet ;
- déplacement des reflets sur 12 azimuts ;
- largeur du terminateur et mode cel ;
- réponse des reflets à l'intensité de la lumière ;
- inversion du côté éclairé mesurée sur pixels ;
- interaction glow + bloom sur un aplat.

La documentation `docs/BODY-JUNCTIONS-16.md` rapporte des mesures ΔE76 visage/corps et des planches de rendu pour l'option `skinAnchor`. Elle indique explicitement que l'ancrage n'est pas actif par défaut.

### 12.2 Ce que ces tests ne prouvent pas

- la couverture de toutes les carnations ;
- l'existence d'une grammaire de pigmentation ;
- la vascularisation indépendante ;
- la continuité sur tout le corps ;
- la conservation des marques en rotation 3D ;
- l'absence de scintillement en animation ;
- l'équivalence de tous les styles ;
- la couverture de toutes les combinaisons.

### 12.3 Matrice de rendus à produire pour valider l'existant

| Axe | Cas minimum | Mesure / preuve |
|---|---|---|
| Carnation | très claire → très foncée, nuances intermédiaires | palette et rendu sous lumière neutre |
| Sous-ton | chaud, froid, neutre, olive, mixte | conservation du sous-ton sous ombre/lumière |
| Anatomie | front, joue, nez, oreille, cou, main, torse | planches annotées par région |
| Éclairage | frontal, latéral, rasant, contre-jour, chaud/froid | rendus comparatifs et mesures |
| Pigmentation | tache diffuse, tache nette, multiples marques, asymétrie | masque et rendu final |
| Vascularisation | rougeur localisée et diffuse | rendu indépendant de la couleur d'ombre |
| Matériau | mat, sec, huileux, humide, poreux | reflets et texture lisibles |
| Style | tous les styles listés §10 | planches à géométrie et paramètres identiques |
| Corps | visage-cou-torse-bras-main | mesures de continuité chromatique |
| Animation | pose, rotation, lumière, expression | séquence et mesure de stabilité temporelle |

---

## 13. Comparaison exigences / code actuel

| Exigence | État sur les sources examinées | Décision d'audit |
|---|---|---|
| Carnation de base | couleur d'apparence présente | partiel |
| Sous-tons structurés | pas de contrat dédié identifié | non couvert dans le périmètre |
| Pigmentation générale | pas de grammaire identifiée | non couvert dans le périmètre |
| Blush des joues | paramètre déclaré, consommateur non tracé | non vérifié |
| Rougeur des ailes du nez | paramètre et consommation identifiés | partiel |
| Diffusion sous-cutanée | bande chaude au terminateur | partiel |
| Vascularisation | pas de modèle dédié identifié | non couvert dans le périmètre |
| Rugosité régionale | contrat et consommation de reflets identifiés | couvert pour ce sous-système |
| Spéculaire/Fresnel | contrat et couches identifiés | couvert pour ce sous-système |
| Pores | couche de bruit procédural identifiée | partiel |
| Zones lumineuses | régions et spots diffus identifiés | éclairage, pas pigmentation |
| Cohérence tête/cou | briques partagées, géométrie différente | partiel |
| Cohérence tête/corps | correction optionnelle et mesures documentées | partiel |
| Multi-styles | modes présents, matrice complète non prouvée | non vérifié |
| Animation cutanée | aucun contrat temporel identifié dans ce périmètre | non vérifié |
| Traçabilité exhaustive | plusieurs consommateurs indirects restent à rechercher | non terminé |
| Preuves visuelles exhaustives | tests ciblés présents, matrice complète absente | non terminé |

---

## 14. Sources inspectées et limites de cette passe

Sources de code examinées sur `feat/hair-grammar` :
- `src/schema/skin-material.ts`
- `src/schema/appearance.ts`
- `src/schema/face-lighting.ts`
- `src/schema/face.ts`
- `src/schema/primitives.ts`
- `src/skin/shading.ts`
- `src/skin/layers.ts`
- `src/skin/zones.ts`
- `src/skin/compile.ts`
- `src/render/neck/skin.ts`
- `src/face/regions.ts`
- `src/appearance/resolve.ts`
- `src/core/color.ts`
- `src/body/tones.ts`
- `src/body/volume/shade.ts`
- `src/body/volume/shade-pixels.ts`
- `src/body/volume/skin-anchor.ts`
- `src/relief/model.ts`
- `src/relief/oklab.ts`
- `tests/skin-light.test.ts`
- `docs/SKIN-LIGHT.md`
- `docs/BODY-JUNCTIONS-16.md`
- `package.json`

### Limites explicites

Cette passe n'a pas exécuté les tests, le typecheck, les scripts de rendu ni les planches de référence. Elle n'a pas non plus terminé la recherche exhaustive de tous les consommateurs, toutes les configurations, tous les chemins de génération et tous les artefacts visuels. Les conclusions marquées « non couvert dans le périmètre » ne sont donc pas des preuves d'absence globale.

### Conditions de clôture de l'audit

Ce document ne pourra être considéré comme audit exhaustif qu'après :
1. recherche exhaustive de tous les champs et consommateurs dans le dépôt ;
2. traçabilité complète des paramètres de peau et des paramètres génériques qui l'influencent ;
3. inspection des appels réels et des chemins tête/cou/corps ;
4. exécution documentée des tests existants et des scripts de rendu pertinents ;
5. inspection des artefacts visuels réels ;
6. matrice de combinaison renseignée avec résultats, pas seulement risques ;
7. inventaire des paramètres orphelins, doublons, divergences et chemins morts ;
8. comparaison de chaque exigence à une preuve de code et, lorsque pertinent, à une preuve de rendu.

**Gel d'implémentation :** aucune nouvelle fonctionnalité de peau ne doit être ajoutée tant que ces conditions de clôture ne sont pas satisfaites et que les lacunes n'ont pas été hiérarchisées.

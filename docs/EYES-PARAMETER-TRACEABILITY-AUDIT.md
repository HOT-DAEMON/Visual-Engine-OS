# Audit de consommation, plages et visibilité — moteur oculaire

> Statut initial : registre d'audit à remplir à partir du code courant et des rendus. Les plages et fonctions indiquées dans les schémas ne sont pas des preuves de visibilité.
> Référence : `feat/hair-grammar`.

## 1. Question centrale

Pour chaque paramètre, répondre séparément :

1. Quelle plage accepte le schéma ?
2. Quelle plage est effectivement générée ?
3. Quelle plage arrive au calcul géométrique ?
4. Quelle plage modifie le SVG ?
5. Quelle plage modifie réellement les pixels ?
6. Dans quelles scènes et résolutions l'effet reste-t-il visible ?
7. Est-ce que le composant est effectivement appelé dans le pipeline du personnage complet ?

Ne pas fusionner ces sept questions en une seule colonne « implémenté ».

## 2. Sources de départ identifiées

Ces fichiers sont des points d'entrée de l'audit, pas une liste exhaustive des consommateurs :

- `src/schema/eye.ts` — assemblage du schéma `EyeSpec`.
- `src/schema/eye-shape.ts` — forme et proportions de l'ouverture.
- `src/schema/eye-iris-pupil.ts` — iris, pupille, reflets.
- `src/schema/eye-lids.ts` — paupières, plis, liner, tension, compression, bords.
- `src/schema/eye-lashes.ts` — cils.
- `src/schema/eye-canthi-fold.ts` — canthi, caroncule, plica et pli épicanthique.
- `src/schema/eye-gaze-expression.ts` — regard et expression.
- `src/schema/eye-head-turn.ts` — rotation locale.
- `src/schema/eye-microdetail.ts` — vaisseaux, film lacrymal, canthus lines, contact, surface, peau, LOD.
- `src/schema/eye-periocular.ts` — enveloppe périoculaire, orbite, raccord joue.
- `src/schema/eye-cornea.ts` — cornée.
- `src/geometry/eye/index.ts` — exports des fonctions géométriques.
- `src/render/eye/eye.ts` — résolution et orchestration du rendu d'un œil.
- `src/render/eye/globe-inner.ts` — globe et contenu de l'ouverture.
- `src/face/fit-eye.ts` — adaptation à l'hôte visage.
- `src/composition/expand.ts` — expansion des placements sur hôtes.
- `src/face/pose/features.ts` — transformations des traits du visage.
- `src/render/face/face.ts` — orchestration du rendu du visage.
- `src/verify/eye.ts`, `src/verify/eye-skin.ts`, `src/verify/eye-pair.ts` — contrôles à comparer aux mêmes valeurs effectives que le rendu.

Les chemins de consommation doivent être confirmés par recherche d'appels et lecture complète. Ne pas déduire qu'un export de barrel est appelé par le pipeline.

## 3. Registre maître

Créer une ligne par champ atomique, y compris chaque champ imbriqué. Les objets parents ne remplacent pas leurs enfants.

| Paramètre canonique | Schéma | Domaine déclaré | Générateur | Consommateur | Effet géométrique | Effet pixel | LOD / visibilité | Pipeline corps entier | Statut |
|---|---|---|---|---|---|---|---|---|---|
| `shape.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `lids.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `canthi.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `iris.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `pupil.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `gaze.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `lashes.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `eyebrow.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `microdetail.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `periocular.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `cornea.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |
| `appearance.*` | à relever | à relever | à relever | à relever | à mesurer | à mesurer | à mesurer | à tracer | Non audité |

Cette table est un index. Le registre détaillé doit comporter une ligne par paramètre atomique et référencer ce document.

## 4. Relevé initial confirmé dans les schémas

Les valeurs ci-dessous sont des domaines déclarés, pas des mesures d'efficacité visuelle.

### 4.1 Paupières et bord

Dans `src/schema/eye-lids.ts`, les domaines explicitement visibles incluent :

- `lids.thickness` : 0,01 à 0,2 ;
- `lids.crease.height` : 0 à 0,6 ;
- `lids.crease.depth` : `Unit` ;
- `lids.crease.span` : 0,2 à 1 ;
- `lids.crease.continuity` : `Unit` ;
- `lower.bulge` : `Unit` ;
- `lower.crease.segments` : 1 à 4 ;
- `tension.upper/lower` : -1 à +1 ;
- `edge.upperSharpness/lowerProfile/lowerContrast/upperTaper/innerClear/tarsalPeak` : principalement `Unit` ;
- liner thickness : 0,1 à 4 ;
- liner start : 0 à 0,9 ;
- liner peak : 0,2 à 1 ;
- longueur de l'aile : 0 à 1,5 largeur d'œil ;
- relèvement : -20° à +70° ;
- courbe : -1 à +1.

À mesurer : bornes effectives après normalisation, effets géométriques et perceptuels, collisions et masquages.

### 4.2 Canthi

Dans `src/schema/eye-canthi-fold.ts` :

- caroncule : 0 à `CARUNCLE_MAX` (1,5) ;
- inclinaison : -35° à +35° ;
- position : -1 à +1 ;
- visibilité : nullable Unit ;
- canthus externe : visibilité et tension ;
- plica : amount, curvature, reach en Unit.

À mesurer : effet de chaque valeur, interaction avec le pli épicanthique, recouvrement par le bord palpébral, visibilité à petite résolution.

### 4.3 Microdétails et ridules déjà présentes

Dans `src/schema/eye-microdetail.ts` :

- vaisseaux : densité, épaisseur, visibilité, ramifications ;
- film lacrymal : wetness, meniscus, ridge ;
- canthusLines : `outer`, `count` (1 à 6), `spread`, `inner` ;
- contact palpébral : depth, lower, softness ;
- surface antérieure : gloss, wear ;
- skinRelief : pores, lines, bump ;
- scleraTexture : grain, mottling ;
- LOD : `eyePixels` nullable, borné de 8 à 8000.

Attention : `canthusLines.outer` est documenté comme ridules externes en éventail ; `inner` comme plis internes sous le canthus vers le nez. Cela ne démontre pas une grammaire complète des rides d'âge temporales ni des rides glabellaires.

La documentation de schéma indique également que le microrelief périoculaire est dessiné hors de l'ouverture. Il faut mesurer son aire réellement visible après l'assemblage du visage et du personnage.

### 4.4 Enveloppe périoculaire

Dans `src/schema/eye-periocular.ts` :

- `visibility`, `volume`, `transition` ;
- `cheekJoin.shadow`, `cheekJoin.lift` ;
- `orbit.brow`, `orbit.malar`, `orbit.margin`.

Ces champs ne doivent pas être assimilés à une modélisation 3D complète de l'orbite. Mesurer leurs surfaces effectives, leurs masques, leur ordre de rendu et leurs interactions avec la joue, le front et le nez.

## 5. Protocole de mesure des plages

Pour chaque paramètre numérique :
- relever les limites du schéma ;
- relever les limites de toute fonction appelée ;
- identifier les clamps et normalisations ;
- relever les seuils et branches conditionnelles ;
- exécuter la grille min, min+ε, 10, 25, 50, 75, 90 %, max-ε, max ;
- ajouter les valeurs réellement utilisées par presets et randomizers ;
- comparer la géométrie et les pixels.

Pour chaque valeur, conserver :
- JSON exact d'entrée ;
- seed ;
- commit ;
- SVG ;
- PNG ;
- métriques ;
- rapport de validation.

Ne pas interpoler une courbe de réponse à partir de seulement deux images.

## 6. Visibilité et résolution

La visibilité doit être testée dans le rendu isolé, sur visage, tête et personnage complet.

Échelle de résolution de diagnostic pour la région oculaire : 16, 24, 32, 48, 64, 96, 128 et 256 px de largeur apparente. Ajouter les dimensions réelles d'export du personnage.

Mesurer :
- pixels non transparents propres au composant ;
- aire visible après masques ;
- contraste avec la peau ;
- épaisseur effective en pixels ;
- proportion occultée ;
- seuil de disparition ;
- stabilité d'identité entre LOD.

Un effet visible dans un SVG mais absent dans le PNG final doit être classé non visible à ce contexte.

## 7. Traçage du pipeline complet

Pour chaque entrée du registre, identifier le trajet réel parmi :

`EyeSpec → expandScene/expandPlacements → pose/fit → resolveEye → withAutoLod → compileEye → faceComponents/face renderer → personnage/scene renderer → rasterizer`

Ne pas présumer que tous les yeux passent par ce chemin. Vérifier séparément :
- œil autonome ;
- œil posé sur hôte ;
- yeux générés par un moteur de visage ;
- yeux inclus dans une tête/personnage ;
- chemins d'export ou de rendu alternatifs.

Le dépôt doit être inspecté pour déterminer si un pipeline du corps complet existe réellement. Si le pipeline disponible s'arrête au visage ou à la tête, documenter ce point d'arrêt, le contrat d'intégration manquant et l'impossibilité de conclure à une utilisation dans le corps complet.

## 8. Contrôles de cohérence du vérificateur

Comparer systématiquement les valeurs lues par le renderer et par le vérificateur :
- mêmes defaults ;
- même résolution d'expression ;
- même archétype ;
- même réponse pupillaire ;
- même cornée ;
- même LOD ;
- même pose ;
- même transformations monde ;
- mêmes clips et masques.

Un vérificateur qui contrôle une approximation différente de ce que dessine le renderer ne constitue pas une preuve fiable.

## 9. Résultats et clôture

Ce document doit être complété par :
- un tableau atomique complet ;
- des liens vers les fonctions de consommation ;
- les plages déclarées et observées ;
- les graphes de réponse ;
- les planches de visibilité ;
- les preuves d'intégration ;
- les paramètres orphelins et effets neutralisés ;
- les limites et défauts confirmés.

Ne marquer une ligne comme « prouvée » qu'après examen du code courant et exécution de la preuve correspondante.

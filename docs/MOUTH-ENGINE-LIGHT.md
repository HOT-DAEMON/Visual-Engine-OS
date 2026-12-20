# Moteur de bouche : lumière de la cavité

Suite de [MOUTH-ENGINE-REMAINING.md](MOUTH-ENGINE-REMAINING.md). Code : `src/render/face/structure/mouth-ext/light.ts`. Preuves : `artefacts/mouth-engine-2/14-lumiere-cavite.png`, `21-tetes-entieres.png`, `22-preuve-verification.png`.

## Pourquoi

Avant, la cavité était un aplat brun : aucune profondeur, aucune ombre portée des lèvres ni des dents, aucune réponse à la direction de la lumière. L'intérieur d'une bouche ouverte est pourtant la zone qui lit « bouche » ou « masque ».

## Principe

La **direction et l'intensité** viennent de la scène (`light.azimuthDeg`, `elevationDeg`) : on ne les règle pas ici. `mouth.cavityLight` décide **comment la cavité y répond**. Tout est confiné à la cavité par un `clipPath` (rien ne déborde sur les lèvres ni les dents).

| Paramètre | Rôle |
|---|---|
| `mode` | `off` (défaut, rendu identique à l'octet près) / `on` |
| `depth` | assombrissement vers le fond : voûte sombre, vignettage latéral |
| `occlusion` | ombre portée de la lèvre supérieure et des dents du haut sur la langue et l'arcade basse ; de la lèvre inférieure quand la lumière vient du bas |
| `response` | 0 = diffuse, 1 = très directionnelle (longueur et netteté des ombres) |
| `translucency` | liseré chaud sur le bord des lèvres (lumière rasante ou contre-jour) |
| `ambient` | lumière de remplissage : relève les noirs |
| `backlit` | contre-jour **simulé** (voir limites) |
| `chinShadow` | ombre induite par la lèvre inférieure sur le menton et la mâchoire |
| `vis.depth/occlusion/rim/chin` | visibilité propre de chaque étage (`MouthVis`) |

## Les étages, dans l'ordre de profondeur du rendu

1. **menton** : deux ombres floues (proche de la lèvre, puis large sur la mâchoire), décalées à l'opposé de la lumière, plus longues quand elle vient du haut ; peintes AVANT la bouche (les lèvres les recouvrent) ;
2. **plancher** : éclairage chaud de la langue et du plancher, d'autant plus fort que la lumière vient de face ou du bas ;
3. **profondeur** : dégradé vertical (voûte sombre), vignettage radial, ombre latérale du côté opposé à la lumière ; posés après la langue et avant les dents ;
4. **occlusion** : deux bandes REMPLIES (la forme du bord de la fente décalée vers l'intérieur), floues, après les dents et avant les lèvres. Des bandes remplies, et non des traits larges : le vérificateur de style refuse un trait de plus de 5 u ;
5. **liseré** : trait chaud fin et voile sur les lèvres, après leur peinture.

## Les six éclairages (planche 14)

Frontal (élévation 85°), latéral (azimut 90°), du haut (28°), du bas (azimut 180°), contre-jour simulé (élévation 10° + `backlit`), dramatique (`response` 1, `occlusion` 0,9, `depth` 0,9, `ambient` 0,1). Le document d'origine annonce « 5 éclairages » mais en énumère six.

## Limites assumées

- **Le contre-jour est simulé.** `elevationDeg` est borné à ≥ 10° : la lumière de scène ne passe jamais derrière la tête. `backlit` ajoute le liseré translucide et l'assombrissement, mais ne fait pas traverser la lumière à travers les dents.
- L'ombre latérale est volontairement mesurée (≈ 0,008 de luminance de différence côté ombre/côté lumière sur un rendu complet) : elle est lisible mais ne doit pas casser la lecture des dents.
- Pas de réflexion rouge de la langue sur les dents.

## Vérification

Contrôles de balisage (`mouth-plus-cavity-light-emitted`, `-silent`) et contrôles **pixel** différentiels (couche activée − couche coupée) : l'ombre doit être plus forte du côté opposé à la lumière, la voûte plus ombrée quand la lumière vient du haut. Un contrôle négatif prouve que le test discrimine. Voir [VERIFY-2](MOUTH-ENGINE-VERIFY-2.md).

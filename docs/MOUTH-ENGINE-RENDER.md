# Rendu : matériaux, représentations graphiques, étagement

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Code : `src/render/face/structure/mouth-ext/`.

## Ordre de profondeur (`renderMouthExtended`)

cavité (sombre, profondeur `cavity`) → palais → langue (ombre de contact, corps, bords, sillon, papilles, reflet d'humidité) → gencive → dents (lower puis upper : la supérieure recouvre) → lèvre inférieure → lèvre supérieure → modelé des lèvres détaillées → reflets (brillance) → liner → traits de la représentation graphique → fermeture → commissures. Même ordre que `mouth.ts` historique ; chaque étage lit la géométrie d'extension si elle existe et retombe sur la forme historique sinon.

## Matériaux (`mouth.finish`)

Le document demande de distinguer **couleur de base, pigmentation, matériau, luminosité, brillance**.

| Notion | Paramètres |
|---|---|
| Couleur de base | `mouth.color` (inchangé) |
| Pigmentation | `upperColor`, `lowerColor` (haut ≠ bas), `gradient` (`to`, `amount`, `center` : −1 périphérie … +1 centre), `liner` (couleur, largeur, opacité) |
| Luminosité / saturation | `luminosity`, `saturation` (−1 … +1) |
| Matériau (optique) | `preset` : `natural, matte, satin, gloss, veryGloss, wet, velvet, metallic` ; surcharges `gloss`, `wetness`, `roughness` (`null` = fini) |

- **La brillance ne modifie jamais la couleur de base** : les dégradés de lèvre sont identiques quand `gloss` varie, seuls les reflets changent (testé).
- Reflet principal : intensité ∝ brillance × (1 − 0,55·rugosité), étalement ∝ rugosité. Mat → presque rien ; très brillant → points concentrés ; humide → points d'humidité ; velours → reflet large et doux ; métallisé → dégradé doré.
- En mode `lips.mode = detailed`, l'optique par défaut est `natural` (plus douce que le reflet historique, qui donnait une tache blanche pâteuse). Le reflet historique n'est conservé que pour `lips.mode = legacy` sans réglage de matériau.

## Représentations graphiques (`mouth.repr`)

`volumetric, minimal, minimalAsym, closureLine, partial, full, illustrative, hybrid`. Le calque lit la géométrie (fermeture, contours finaux) et décide **quoi dessiner** :

| Mode | Dessin |
|---|---|
| `volumetric` | modelé, dégradés, reflets |
| `minimal` | un seul trait (ligne de fermeture) |
| `minimalAsym` | trait long + trait court décentré à 55 % de l'épaisseur de la lèvre inférieure |
| `closureLine` | ligne de fermeture + deux repères de commissures |
| `partial` | segments aléatoires (graine) des contours, `coverage` |
| `full` | contours des deux lèvres + aplats |
| `illustrative` | aplats à deux tons, contour épais, accents aux commissures, reflet dur |
| `hybrid` | volume complet + contour partiel fin |

Garanties testées : géométrie **identique** pour les 8 modes ; 8 rendus distincts ; aucun dégradé de lèvre dans les 4 modes à trait seul ; un volume très charnu peut n'être dessiné que par un trait (`minimal` + lèvres 1,0).

## Lumière

Les reflets et ombres des lèvres détaillées, des dents (ombre latérale côté opposé à la lumière, reflet d'émail), de la langue et des reliefs sous-labiaux suivent `c.dir` (direction de lumière) et `c.I` (intensité). Limite connue : de face, l'éclairage change surtout les **reflets** ; le modelé volumique des lèvres change peu avec la direction (planche 07, 5 éclairages). Un éclairage réellement volumique relève de T6.

## Limites du rendu

- Pas de microtexture granuleuse (lèvres « sèches »), pas de palette de rouges à lèvres nommée (couleurs libres seulement).
- La brillance n'est pas encore *localisée* par région (un seul reflet principal + points d'humidité).
- Les ombres de la cavité évoluent avec l'ouverture par la géométrie (cavité, palais, langue recalculés), mais il n'y a pas d'occlusion ambiante calculée.

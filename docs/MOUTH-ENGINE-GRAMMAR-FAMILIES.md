# Grammaire expressive : familles et variantes

Suite de [MOUTH-ENGINE-GRAMMAR.md](MOUTH-ENGINE-GRAMMAR.md). 12 familles, 55 variantes. Chaque variante est une fonction `(side) → { add?, to?, set? }` définie à intensité 1 ; `side` ∈ {−1 gauche de l'image, +1 droite}. Planche : `artefacts/mouth-engine-3/24-grammaire-familles-variantes.png` (44 variantes) et `27-visemes.png`.

| Famille | Variante | Ce qu'on doit voir | Leviers principaux |
|---|---|---|---|
| **smile** | `slight` | commissures un peu relevées, bouche close | smile, curve |
| | `wide` | grand sourire, dents du haut, plis de commissure | smile, open, teeth, commissure.depth/crease/dimple |
| | `asymmetric` | un côté monte (fossette) | cornerAsym, aperture.local, dimple |
| | `forced` | bouche tirée, dents serrées, lèvres tendues | smile + grimace, lips.tension, commissure.pinch |
| | `restrained` | sourire réprimé, lèvres closes pressées | lips.tension, dimple, vermilion.height |
| **laugh** | `chuckle` / `open` / `roar` / `silent` | ouverture croissante, joues remontées, dents et langue ; `silent` = rire contenu, tendu | smile (joues), open, teeth, tongue, aperture.shape |
| **sadness** | `downturned` | commissures basses | smile −, curve −, bosses du menton |
| | `pout` | moue, lèvre inférieure avancée | lips.projection/sag/roll, sublabial |
| | `quiver` | lèvre qui tremble | tension, irregularity, lineWave (+ `tremor`) |
| | `crying` | bouche ouverte triangulaire, commissures basses | open, aperture.shape −, dents du bas |
| **anger** | `compressed` | lèvres fines, serrées, roulées | tension .9, roll, vermilion.height −, clench |
| | `snarl` | lèvre relevée, dents du haut | anger, open, teeth |
| | `clenched` | dents serrées, fente rectangulaire | clench, grimace, teeth haut+bas, shape + |
| | `shout` | bouche grande ouverte, langue | open .9, tongue, protrusion |
| **contempt** | `smirk` | un coin monte, bouche close | cornerAsym, aperture.local, dimple |
| | `sneer` | ricanement unilatéral | disdain + disgust, cornerAsym |
| | `disdain` | commissures basses, menton relevé | disdain, bosses du menton |
| **surprise** | `gasp` / `shock` / `awe` / `oh` | ouverture **verticale** ; la fente est RÉTRÉCIE | surprise, open, aperture.span −, ooh |
| **fear** | `stretched` | étirement horizontal ET vertical, dents | grimace + surprise, shape +, pinch |
| | `scream` | bouche très ouverte, commissures basses | open 1, tongue, dents |
| | `tremble` | tremblement | irregularity, lineWave |
| | `freeze` | dents serrées, bouche tendue | tension, dents haut+bas |
| **disgust** | `retch` | lèvre relevée, langue qui sort | disgust, oral.tongue.out |
| | `sneer` | lèvre relevée d'un côté | disgust, cornerAsym, aperture.local |
| | `distaste` | moue de dégoût, bouche close | lips.projection/sag, sublabial |
| | `gag` | haut-le-cœur, langue sortie | open, tongue.out .6 |
| **defiance** | `tight` | compression, tension | tension, roll, clench |
| | `jawSet` | mâchoire serrée et décalée | clench, jawShift, bosses du menton |
| | `pursed` | bouche pincée (rétrécie) | ooh, projection, span |
| | `lopsided` | tension localisée d'un côté | cornerAsym, aperture.local −, crease |
| **speech** | `rest MBP AH EE OO OH FV TH L SH SZ` | 11 formes articulatoires (CIBLES, pas des déplacements) | `to` : open, span, teeth, tongue, projection |
| **pain** | `wince` / `cry` / `grit` / `tremor` | contraction, pleurs, dents serrées, tremblement | grimace, tension, clench, irregularity |
| **caricature** | `grin` | rictus à dents triangulaires | smile 1, open ≥ .65 (sinon dents hors cavité), famille `triangular` |
| | `rubber` | moue extrême | smile −1, curve −1, sag 1 |
| | `scream` / `smug` | cri outré / sourire suffisant unilatéral | open 1 · cornerAsym 1 |

## Paramètres transversaux d'une couche

| Champ | Effet |
|---|---|
| `intensity` 0–1 | échelle linéaire des pulsions ; cibles des visèmes : poids de l'interpolation |
| `side` ±1 | côté actif des variantes unilatérales |
| `asymmetry` 0–1 | fait tirer le côté `side` (commissure + ouverture locale) sur N'IMPORTE quelle variante |
| `exaggeration` 0–1 | gain `1 + 0,9 e` sur toutes les structures + axe global `caricature` (+0,4 e) |
| `tremor` 0–1, `seed` | ondulation déterministe de la fente, de la ligne de fermeture et des sillons |

## Ajouter une variante

Une ligne dans le fichier de la famille, un attendu dans `expect.ts` (seuils : `T`). Le test `EXPECT ne référence que des variantes existantes` et la vérification (3 couches) la couvrent automatiquement.

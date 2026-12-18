# Nez volumétrique : couche de vérification du rendu éclairé

Code : `nose-volume/verify-lit.ts`, branché dans `noseVolumeGeometry` (ombre portée, sans rendu) et `noseVolumeStyle` (tons, deux rendus à 840 px).
Les bornes sont des **choix de style calibrés sur les rendus de ce moteur**, pas des mesures sur des sujets réels. Aucune ne juge la beauté.

## Règles
| Couche | Règle | Mesure | Borne |
|---|---|---|---|
| géométrie | `vol.nose.cast-side` | cosinus entre le décalage du centre de l'ombre portée et la direction opposée à la lumière | 0,5 à 1 (mesuré 0,78 à 0,99) |
| géométrie | `vol.nose.cast-whole` | part de l'ombre dans des morceaux de moins de 6 cases (4 mm de côté, 8-connexité) | 0 à 0,2 |
| géométrie | `vol.nose.cast-reach` | portée ÷ portée attendue (demi-diagonale du nez + 1,6 × saillie × `volume.shadow` + 0,03 U) | 0 à 1 |
| anatomie | `vol.nose.under-forms` | tons distincts (≥ 2 % du nez) vu de dessous à 40° | 4 à 12 |
| anatomie | `vol.nose.nostril-darkest` | valeur du fond des narines moins valeur moyenne du reste du nez (0-255) | ≤ −20 |
| style | `vol.nose.shards` | part du nez dans des plages de ton de moins de 0,4 % du nez, vu de dessous | 0 à 0,12 |
| style | `vol.nose.tones-front` | tons distincts de face | 2 à 12 |
| style | `vol.nose.shine` | part de pixels de reflet parmi les pixels éclairés (de face) | 0,005 à 0,16 |
Éclairage : `three-quarter-right` (le motif par défaut du moteur). Seules les règles d'ombre portée ont aussi été éprouvées avec `three-quarter-left` (test).

## Ce que la couche a montré
Mesure avant (ancien rendu) et après, sur droit, charnu, epate, fin :
| Mesure | Avant | Après |
|---|---|---|
| valeur du fond des narines moins le reste | −27 à −41 | −52 à −66 |
| tons distincts vu de dessous | 4 à 6 | 6 à 9 (droit 7 et fin 6 après quantification du rebond ; 9 et 7 mesurés avant) |
| éclats | droit 102 : 0,069 ; charnu 7 : 0,044 ; epate 102 : 0,046 ; fin 7 : 0,096 | droit 102 : 0,069 ; fin 102 : 0,079 (**graine de fin différente**, comparaison non strictement identique ; charnu et epate non remesurés après la quantification du rebond) |
- La première version du rebond (dégradé continu) **doublait** les éclats (0,145 / 0,174 pour droit / fin) : la règle `shards` l'a signalé, je l'ai ramené à un ton à bord net.
- Sur les deux cas comparables (droit 102) les éclats sont à égalité : cette passe n'améliore pas la propreté des aplats, elle l'a seulement maintenue en ajoutant des tons.

## Historique de calibrage (rien n'est relâché en silence)
| Règle | Première borne | Constat | Borne finale | Vérification |
|---|---|---|---|---|
| `cast-whole` | 0,1 | 11 têtes sur 70 au-dessus (max 0,163, graines 2 et 4) | 0,2 | rendus regardés : ce sont de petites ombres portées par les ailes sur la lèvre, pas des éclats |
| `cast-reach` | 1,5 × demi-diagonale | seed 16 `extreme` (saillie 0,21) à 1,9 | portée physique ≤ 1 | 0 échec sur 70 têtes |
| `vol.nose.contour` (existante) | 0,02 | mesurait le lobule | 0,02, lobule exclu | voir `NOSE-VOLUME-LIGHT.md` |
| masque « sous le nez » (mesure) | saillie 3 mm | une miette à 6 % sur retrousse/31 | saillie 1 mm | test `retrousse/31` |
`cast-whole` a donc un risque de **trop laisser passer** : sa borne finale est 2× la première.

## Campagne de cette passe (têtes régénérées avec le code final)
| Amplitude | Graines × familles | Têtes | Échecs bloquants |
|---|---|---|---|
| natural | 1 à 5 × 14 | 70 | 0 |
| extreme | 15 à 19 × 14 | 70 | 0 |
| wide, réglage `asym` | 9 à 10 × 14 | 28 | 0 |
Pendant cette campagne, deux échecs ont été trouvés et corrigés : `devie/5 front-width` 1,162 (préexistant) et `extreme/19 fin front-width` 0,832 (**régression de mon plafond de contour**, corrigée par la profondeur de référence 0,86).
**Non relancé** : les 294 combinaisons asymétriques, `natural` 6 et 7, `wide` 11 à 15, `extreme` 14, 20 et 21, la campagne de style sur toute la grille. Les résultats de `NOSE-VOLUME-CAMPAIGN.md` pour ces séries datent d'avant cette passe.

## Tests
`tests/nose-volume-light.test.ts` : 25 sur 25 (ombre portée dans le champ, normale lissée et couture, courbure, rebond et forme du reflet visibles, les 9 cas corrigés, `dropBuried`, extrêmes des nouveaux leviers sur 4 familles, règles de la couche).
`tests/nose-volume.test.ts` : 27 sur 27 (schéma mis à jour : défauts `shadow` 0,24, `vault`, `alarRim`, `material`).
Voisins (`nose-lit-verify`, `head-turntable-relief`, `head-turntable-lit-verify`, `nose-relief-verify`, `nose-regions3d`, `face-nose-regions`, `nose-material`, `nose-underview`) : 95 sur 95. La suite complète du dépôt n'a pas été lancée.

# Vérification du rendu du menton

## Couches (`src/verify/chin.ts`, appelées par `verifyFace` en `sculpted`)

| Couche | Contrôles | Gravité |
|---|---|---|
| Géométrie | formes finies ; contenues dans le contour (≤ 1,5 px à W = 300) ; déviation ≤ 6,5 % de W ; pli jamais au-dessus de la mâchoire | erreur |
| Anatomie | sillon sous la lèvre et en ∩ ; houppe sous le sillon ; profondeur du pli ; pli au-dessus de la base du cou | erreur |
| Anatomie | position du sillon (0,22–0,72 entre stomion et menton) ; houppe / bouche ; mâchoire « en oreilles » (évasement ≤ 1,04) | avertissement |
| Style | écarts de valeur ombre / pli / reflet tenus ; pas de noir pur | erreur |

Les contrôles lisent les formes et les tons que le rendu emploie réellement : il n'y a pas de seconde géométrie « pour la vérification ».

## Au pixel (`src/verify/chin-pixels.ts`, rastériseur fourni par l'appelant)

- `chinVolumeChecks` : sur l'image, la houppe est plus claire (ΔL ≥ 0,02) que le dessous et que le sillon.
  Témoin négatif testé : sur une image uniforme, les deux contrôles échouent.
- `chinVisibility` / `chinVisibilityChecks` : chacun des 17 réglages, d'un extrême à l'autre, modifie au moins 0,6 % de la zone du menton.
  Ce seuil prouve qu'un réglage AGIT ; il ne prouve pas qu'il est beau ni qu'il va dans la bonne direction (les planches servent à cela).

## Banc et tests

- `npx tsx scripts/chin-sculpt-fuzz.ts 2000` : 0 erreur ; avertissements : position du sillon 5, houppe / bouche 25 (1,5 % des visages).
- `tests/chin-sculpted.test.ts` : activation, déviation, butée douce, formes (dont la fente, non testée auparavant), profil, pixels, styles.

## Défauts trouvés par ces contrôles puis corrigés

Houppe, sillon et sillon pré-jugal débordant du contour (jusqu'à 8 px) ; dessous du menton invisible sur une peau foncée ; et, à l'œil : fossette en
« trou », fronce en « éruption », double menton en disque, ombre du cou à bords droits, débordement en lacet 30°, encre en masses noires.

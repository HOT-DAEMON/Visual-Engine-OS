# Dents, gencive, cavité, langue, palais

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Code : `src/face/mouth/ext/{dentition,dentition-families,oral}.ts`, rendu `…/mouth-ext/{teeth,oral}.ts`.

## `mouth.dentition` (mode `bands` | `individual`)

Les `teeth.upper/lower` et `gums` historiques restent le **multiplicateur de visibilité** (une seule source) : une couronne mesure `hauteur de la bande × 1,7 × facteur de famille × crownHeight`. Le gain 1,7 vient des rendus : une bande historique est un indicateur de visibilité, trop basse pour une couronne.

**Trois notions distinctes** (exigence du document) :

| Notion | Paramètres | Touche la géométrie ? |
|---|---|---|
| Densité anatomique | `count` (2–16 par arcade) | oui |
| Espacement géométrique | `spacing` (−1 chevauchement … +1), `medianGap` (diastème) | oui |
| Continuité visuelle | `separation`, `outline` | **non** (testé : mêmes polygones, rendu différent) |

Autres paramètres : `sizes` par type (centrale, latérale, canine, prémolaire, molaire), `width`, `crownHeight`, `taper`, `corner` (`null` = famille), `irregularity` (`null` = famille), `lowerIrregularity`, `tilt`, `overbite`, `seed`, `missing` (emplacements ±1…±8), `broken` (`slot`, `amount`), `tint` (jaunissement, translucidité, couleur), `gumline` (feston, papille, hauteur).

## Familles (`FAMILIES`)

`natural, square, round, triangular, shark, continuous, spaced, irregular, exaggerated`. Une famille est un profil de **règles** (pointe, arrondi, espacement, irrégularité, séparation, largeur/hauteur relatives par type), pas un dessin. « Requin » = pointe maximale + couronnes hautes + canines démesurées. 9 familles → 9 géométries distinctes (testé).

## Génération (principes qui ont dû être corrigés par la vérification)

1. **Ancrage** : les dents s'inscrivent dans les bandes et la cavité historiques ; chaque sommet est confiné à l'intervalle vertical de la cavité (marge 0,25 px). Sans ce confinement, 12–22 % des sommets sortaient de la cavité.
2. **Arcade bornée à l'ouverture visible** (fente > 2,5 px) : une fente resserrée (`aperture.span`) ne peut pas être débordée.
3. **Pas de dent là où la fente fait moins de 2 px** (elle serait écrasée à hauteur nulle).
4. **Partage de la fente** entre les arcades : supérieure 52 % (+ jusqu'à 20 % de recouvrement avec `overbite`), inférieure 42 % au plus. Avec 88 % chacune, les arcades se chevauchaient.
5. **Inclinaison selon la pente de la ligne gingivale** (×0,85) : dans un sourire le bord de la cavité remonte de 19 px sur 16 px de largeur de dent ; des dents verticales étaient cisaillées. Les couronnes épousent donc la courbe de l'arcade.
6. Largeur : les incisives inférieures sont plus étroites (rapport de Bolton simplifié), l'arcade est mise à l'échelle pour tenir dans l'ouverture, jamais agrandie.
7. Recouvrement vertical : l'incisive supérieure ne descend pas plus bas que le bord libre de l'inférieure voisine + `overbite × demi-hauteur`.

**Gencive** : un feston par dent (arc au-dessus du collet, papilles aux extrémités), peint sous les couronnes ; la lèvre est peinte après et la recouvre.

## `mouth.oral` (mode `legacy` | `anatomical`)

**Langue** : profil en `v` (0 racine sur le plancher, 1 pointe). Largeur `W·(1−v^k)^s` (`k`, `s` selon `tip`), torsion en `v²`, courbure latérale en `sin(πv)`, sillon médian et bords sur la même ligne centrale, papilles (semis déterministe), ombre de contact. **Contenue dans la cavité par construction** (`clampInside` : dichotomie vers une ancre). La visibilité garde la loi historique (`mouth.tongue × ouverture`).

**Palais** : bande sous les dents supérieures (profondeur `palate.depth`), rugosités (`rugae`), luette (`softPalate`) si la fente est grande. `floor` assombrit le plancher sous la langue.

## Limites

Les dents sont des polygones 2D de face ; épaisseur/profondeur de couronne, enfoncement dans la gencive et occlusion en profondeur relèvent de T6. À petite échelle, `natural / square / round / continuous` se ressemblent (différences de quelques pixels). La langue sortie au-delà des lèvres n'est pas faite.

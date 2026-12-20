# Nez volumétrique : cassure sous la pointe et seuil narinaire (passe du 20-21 déc.)

Suite de `NOSE-VOLUME-LIGHTS.md` §6 (« transition ailes / pointe / cloison : non résolue »). Restes : `NOSE-VOLUME-REMAINING.md`. Opt-in comme tout le volume ; **les deux leviers valent 0 par défaut : le rendu est identique à l'ancien** (24 000 échantillons du champ comparés bit à bit, droit / charnu / tombant / retroussé).

## 1. Consigne et mesure de départ
« La cassure sous la pointe, le seuil narinaire et la cloison restent à faire. » Deux des trois traités ici ; **la cloison n'est pas traitée**.
Coupe sagittale du dessous (plan de la columelle), 5 familles (droit, charnu, fin, retroussé, tombant) : une pente **droite** du lobule à la base, sans inflexion (droit : y 0,7531 → 0,7633 par pas presque égaux). L'angle columelle-lobule n'existait pas dans le champ de distance.

## 2. Cassure sous la pointe : `volume.infratip` (0 … 1, défaut 0)
`sdf.ts`, constantes `BREAK_*` : une **cuvette** creusée sous la columelle, derrière le lobule : bord avant net (le lobule pend), fond qui remonte puis reprend la pente en s'amincissant vers l'arrière (longueur 0,034 U), largeur = celle de la columelle. Profondeur à 1 : 0,007 U, **plafonnée à 0,25 de la hauteur du lobule** (`BREAK_BITE_MAX`).
Essai retiré : un creux **elliptique** se refermait par une marche verticale (0,7546 → 0,7585 en 0,0025 U) : une dent, pas un angle. Remplacé par la cuvette.
Plafond ajouté après campagne : sans lui, 4 nez sur 56 (graines 7 et 31, lobule petit) avaient un creux de 0,35 à 0,43 de leur lobule à 1.

Mesure (creux de profil = écart du dessous à la corde de la fenêtre, 14 familles, graine 102) : sans levier 0,0 à 0,3 mm U (tombant 0,94 : courbure naturelle du plan de base) ; à 0,5 : 3,8 à 6,4 mm U (commandé 3,5) ; à 1 : 7,3 à 9,9 (commandé 7).

## 3. Seuil narinaire : `volume.sill` (0 … 1, défaut 0)
Tube posé sur le bord de chaque ouverture, de rayon nul devant et côté aile, maximal derrière (vers la lèvre) et côté columelle : le plancher de la narine, pas un collier. Rayon max 0,003 U.
Essais retirés : (a) tube à 1,08 × le bord : un second contour détaché sous la narine ; (b) tube sur le bord : le congé de la cavité (`rim`) en rongeait la moitié, **rien à l'extrémité arrière à `sill` = 0,5** (mesuré) ; remède : `sillOffset` recule le centre ; (c) rayon 0,0056 : à 1, œillet à double contour. Rayon ramené à 0,003.

## 4. Preuves visuelles (`artefacts/nez-volume-transition/`)
| Image | Contenu | Pixels changés (gros plan) |
|---|---|---|
| `cassure-{droit,charnu,fin}.png` | lignes : infratip 0 / 0,5 / 1 ; colonnes : profil, dessous 3/4 | 0,5 contre 0 : profil 4,0 à 4,9 % (>40 niveaux : 3,4 à 4,3), dessous 2,3 à 2,7 % ; contour du nez à 90° : 10 à 11 % |
| `seuil-{droit,charnu}.png` | lignes : sill 0 / 0,5 / 1 ; colonnes : dessous, 3/4 dessous | 0,5 : 0,8 à 1,5 % ; 1 : 2,3 à 3,5 % |
| `tete-{droit,charnu,fin}.png` | tête entière avant (0 / 0) et après (0,5 / 0,8) : profil, 35°, dessous | **0,0 %** : imperceptible |
Données : `mesures-cassure.txt`, `mesures-seuil.txt`, `mesures-tete.txt`, `mesures-regles.txt`.

Lecture critique :
- **Cassure : nette en profil.** À 0,5 le lobule pend puis la columelle repart (charnu : un S net) ; à 1 le lobule devient un crochet, trop. Un petit ressaut subsiste au bord avant de la cuvette (le lobule qui pend).
- **Seuil : discret.** Un liseré d'ombre au bord arrière et médial de l'ouverture ; à 1, de petits arcs détachés sous la narine gauche (droit). Ne change presque rien de face.
- **Tête entière : aucun des deux ne se lit**, comme les leviers précédents du nez.

## 5. Couche de vérification (`verify-transition.ts`, branchée dans `noseVolumeGeometry`)
| Règle | Couche | Mesure | Borne |
|---|---|---|---|
| `vol.nose.infratip-depth` | géométrie | creux mesuré ÷ commandé (marge 0,0015 U) | 0,6 à 2,3 |
| `vol.nose.infratip-bite` | anatomie | creux ÷ hauteur du lobule | 0 à 0,35 |
| `vol.nose.sill-lip` | géométrie | saillie mesurée (avec − sans seuil, max sur 9 points de l'arc arrière) ÷ commandée (1,25 × rayon × `sill`, marge 0,0008 U) | 0,3 à 2,5 |
Mesures sur le champ seul (< 1 s). Campagne `scripts/nose-volume/transition-campagne.ts` : 14 familles × 6 graines (102, 7, 31, 55, 200, 13) × 3 réglages = **756 règles, 0 échec** (après plafond et calibrage ; avant : 38 échecs, dont 30 sur `sill-lip`, mesure d'un seul point trop dépendante du nez).
`scripts/nose-volume/transition-regression.ts` : règles de géométrie et d'anatomie existantes, 14 familles, graine 102, ancien rendu et leviers 0,5 / 0,8 : **560 règles, 0 échec**.
Tests : `tests/nose-volume-transition.test.ts` (5 verts, défaut injecté : creux ou saillie annoncés mais absents font échouer la règle).
Les bornes sont des choix de style calibrés sur ce moteur ; `sill-lip` est un contrôle d'ordre de grandeur (facteur 8), la saillie dépendant beaucoup de la famille (1,2 à 4,5 mm U à 0,8).

## 6. Conflit avec une règle existante : à arbitrer par toi
`vol.nose.shards` (éclats de ton vus de dessous, borne 0,12) sur droit, graine 102 de la campagne (`variety natural`) : **0,1186 sans levier** (déjà au bord), 0,1211 avec `infratip` 0,5, 0,1264 avec `sill` 0,8, 0,139 avec les deux. C'est pourquoi les défauts sont à 0. Choix : relever la borne (0,13 ?) pour adopter 0,5 par défaut, ou garder les leviers opt-in. Je n'ai pas desserré la borne seul.

## 7. Reste à faire
- Cloison (matière entre les cavités, sans relief propre) ; pli lobule-aile.
- Style `soft` et `cel3` : jamais regardés avec ces leviers. Autres graines et éclairages que droite : non rendus (règles de champ seulement).
- Règles de style (4 rendus) lancées sur **droit seul** ; `tests/nose-volume.test.ts` (> 5 min) non relancé.
- Défaut `crease` 0,6 contre 0,4 : non arbitré ; tableaux `mesures-core*.txt` du 19 déc. non recalculés.
- Seuil : œillet à 1, rayon plafonné ; une forme sans second contour reste à trouver.

## 8. Fichiers
`src/head-turntable/nose-volume/{sdf,verify,verify-transition}.ts`, `src/schema/face-nose-volume.ts`, `scripts/nose-volume/{kit,transition,transition-campagne,transition-regression}.ts`, `tests/nose-volume-transition.test.ts`.
`tsx scripts/nose-volume/transition.ts {cassure|seuil|tete} <dossier> <famille>`.

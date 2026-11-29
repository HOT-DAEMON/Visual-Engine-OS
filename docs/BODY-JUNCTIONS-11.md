# Itération 11 — tête de dos, croissants du deltoïde, relief du dos

Part de `BODY-JUNCTIONS-10-REMAINING.md`. Planches : `artefacts/body-11/` (README). Reste à faire : `BODY-JUNCTIONS-11-REMAINING.md`.
Règle suivie : une fonctionnalité n'est comptée que si elle a une image ET une mesure ; ce qui n'a ni l'une ni l'autre est dans le REMAINING.

## 1. Croissants sombres du deltoïde (traité)
**Diagnostic.** En retirant les volumes `deltoid-wrap.*` (`DROP=deltoid-wrap`), les deux gros croissants de profil disparaissent : ils venaient des enveloppes de l'itération 09, posées SUR la surface de la masse (décalage 0,16–0,38 rayon du bras), qui y dessinaient une arête et son ombre.
**Correction** (`src/body/volume/deltoid.ts`, table `WRAP`) : enveloppes enfoncées dans la masse (décalage 0–0,24, sections un peu plus petites, un peu plus écartées vers l'avant/arrière). Elles élargissent la calotte sans arête propre.
**Preuve visuelle.** `01-deltoide-profil-avant-*.png` / `-apres-*.png`, même cadrage, `adultMale` et `veryMuscular`.
**Mesure** (`src/verify/body-11.ts`, `crescentMeasure`) : boîte fixe autour de l'épaule gauche de profil, rendu à 2400 px ; part des pixels dont la luminance < 0,72 × la médiane de la boîte ; avec enveloppes MOINS sans enveloppes.
Ancienne géométrie 1,00–1,43 %, nouvelle 0,20–0,54 % (teenFemale, adultMale, muscular, veryMuscular). Seuil 0,75 % : l'ancienne échoue, la nouvelle passe, marges ≈ 0,2 point des deux côtés.
**Négatif** (`scripts/body-11/neg-lift.ts`) : enveloppes remontées de 0,6 de leur demi-axe → 0,93–1,51 % : le contrôle échoue.
**Ce qui a été essayé et écarté** (pour ne pas le refaire) : quatre mesures de pixels calculées dans la zone des pixels modifiés (part sombre, détecteur de fentes « sombre entre deux voisins clairs », pixels très sombres hors bord à 800 et 1800 px) ne séparaient pas l'ancienne de la nouvelle géométrie ; un contrôle géométrique « marche entre enveloppe et masse » donnait l'inverse du visuel (l'enveloppe d'origine était MOINS saillante). Un croissant n'est donc pas une marche. Seule la boîte fixe à forte densité a discriminé.
**Visibilité des enveloppes conservée** : `deltoid-wrap-visible` (body-09) passe, 0,73–1,11 % du corps de profil pour un seuil de 0,5 %.

## 2. Relief du dos (traité en partie)
**Diagnostic.** `RELIEF_SLOPE_MAX = 0,6` (gbuffer.ts) saturait la pente chez les adultes : doubler l'amplitude ne changeait presque rien au rendu. Gain et limite de pente doivent être réglés ENSEMBLE.
**Correction.** Gain d'amplitude 1,8 (`BACK_RELIEF_GAIN`, back-relief.ts) et limite de pente 0,7 (`RELIEF_SLOPE_MAX`). À 1,0, `relief-soft` échoue sur adultFemale (66,3), muscular (67,0), veryMuscular (72,0) ; à 0,7 les 13 archétypes passent (maximum 65,9 sur teenFemale ; veryMuscular 65,4 pour un seuil de 66).
**Losange du trapèze.** Son sommet plat de pleine largeur dessinait un rectangle aux arêtes verticales dès que l'amplitude montait ; sommet resserré à ±0,3 xr (apex vers C7), arêtes supérieures obliques.
**Preuve visuelle.** `02-dos-avant-*.png` / `02-dos-apres-*.png` (`adultMale`, `teenFemale`).
**Limite.** Le gain est visible mais MODÉRÉ à pente 0,7 (le rendu à pente 1,0, plus net, ne passe pas `relief-soft`). Ma mesure d'énergie du relief (écart de luminance moyen avec/sans) est insensible (≈ 2/255 sur tout le corps) : le gain n'est prouvé que par l'image, pas par une mesure.

## 3. Tête de dos (traitée : composition ; non traitée : moteur dédié)
**Constat.** Le moteur de visage est 2D, mais le pipeline possède déjà une tête 3D (`head_3d`) de lacet libre (`PIPELINE-HEAD-3D.md`) : la tête de dos est un problème de RECALAGE, pas de nouveau moteur.
**Recalage** (`src/body/head-back.ts`, `head3dPlacement`) : échelle = `scale × H / 240` ; origine placée pour que la ligne des yeux 3D (`spec.eye.y`) tombe sur celle de l'hôte (`lm.eyeY`). Planches `06-recalage-tete-3d-graine{11,3,42}.png` : hôte seul à gauche, hôte + tête 3D de lacet 0 à droite (yeux et largeur du crâne se recouvrent).
**Raccord** (`nuchalClipY`, `scripts/lib/figure-back.ts`) : la tête 3D est coupée au haut du cou du corps ; le « seau » plat de son propre cou est masqué. Le haut du cou du corps est remonté de 0,12 h pour la vue de dos seulement (il s'arrêtait à `chinY − 0,12 h`, sous la nuque). Planches `05-raccord-nuque-*.png`.
**Vérification** (`src/verify/body-11-head.ts`, trois couches, sur la figure rendue) : `head.geo.axis-aligned` (axe tête/cou ≤ 2 % de la largeur de tête ; mesuré ≤ 0,32 %), `head.geo.head-vs-shoulders` (0,30–0,70 ; mesuré 0,34 veryMuscular à 0,65 baby), `head.ana.neck-to-head-width` (0,30–0,75 ; mesuré 0,44–0,45), `head.sty.nape-seam` (≤ 95/255 ; mesuré 9,6 obese à 47,1 baby). Les 13 archétypes passent (script `head-calib.ts`) ; 6 sont dans les tests.
**Négatifs** : tête décalée de 12 unités → échec de l'axe (planche `07-negatif-tete-decalee-12-unites.png`) ; tête ×1,8 → échec cou/tête ou tête/épaules (`07-negatif-tete-trop-grande-x1-8.png`).
**Preuve visuelle** : `03-dos-complet-avec-tete-*.png` (corps entier), `04-tete-de-dos-*.png` (7 archétypes, tête et haut du corps).

## Tests et goldens
`tests/body-11.test.ts` : 26 tests (deltoïde 4, relief du dos 13, tête de dos 9), ≈ 166 s. Les autres suites du corps et du cou passent, sauf `body-legs3d` (échec antérieur à cette itération, voir REMAINING).
`tests/fixtures/figure-golden.json` régénéré (procédure de `docs/PERF-4.md`) : 6 des 7 cas échouaient déjà avant l'itération (empreintes périmées) et le 7e a changé avec le rendu du corps. Commit séparé, annulable.

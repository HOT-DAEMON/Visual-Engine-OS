# Yeux — passe 45 (2026-12-18) : variation couplée des paramètres exposés

Consigne : faire varier les VALEURS des paramètres que les yeux exposent et leurs COMBINAISONS, sans perdre la cohérence ; chaque valeur consommée et prouvable à l'écran ; pas de paramètre orphelin ; couche de vérification géométrie / anatomie / style.
Aucun nouveau moteur : les références ont déjà nourri les atomes (passes 1 à 44) ; cette passe ne touche que la GÉNÉRATION (`generateRandomFace`) et son élagage.

## 1. Constat (mesure, `scripts/eye-variety45.ts`)
Galerie `extended4`, 3 finis, `eyeLidDetail: 'auto'`, échelle 3 (détail palpébral fin actif) : **188 feuilles sur 428 du schéma `EyeSpec` ne prennent qu'UNE valeur** sur 75 yeux (184 à l'échelle 1,6 sur 120 yeux : l'échelle n'est pas en cause).
`microdetail` était nul sur 100 % des yeux (11 feuilles de tissu : vaisseaux, film lacrymal, ridules…) ; `pupil.center / deform / edge`, `lashes.lower.arch`, `lids.waterline`, `canthi.inner.relief` jamais touchés.

## 2. Ce qui varie — `src/generation/eye-feature-variation.ts` (option `eyeFeatureVariation: 'auto'`)
Deux **latents** tirés une fois par visage (flux dérivé `seed ^ 0x5ea71c45`, ordre fixe, MÊME tirage pour les deux yeux) :
- `wear` (fatigue / âge ; 60 % `persona.age` + 40 % tirage quand l'âge est connu, sinon `u^1,6`) → densité et visibilité des vaisseaux, chaleur de la sclère, irrégularité du bord libre, ridules externes et internes des canthi, ridules et pores de la peau, marbrures et grain de la sclère, marques, occlusion, contact de paupière du bas ;
- `moist` (humidité) → film lacrymal (`wetness`, `meniscus`, `ridge`), brillance de la cornée, `surface.wear` (amorti par l'humidité), épaisseur de la ligne humide (`lids.waterline`).

Tirages indépendants (un indice par feuille, aucune corrélation fortuite) : pupille (décentrage nasal 0,02–0,07 mirroré selon le côté ; irrégularité 0,05–0,18 sur 35 % des yeux ; fente : `skew` et `orientationDeg` ; bord adouci 0,12–0,35 sur 40 % des yeux ombrés), cils (`thicknessVariation`, `curlVariation` du haut ; `arch` du bas), relief de la caroncule.
Cohérence : un œil fatigué cumule vaisseaux, ridules et marbrures ; un œil jeune n'en a aucun. Le premier visage d'un lot ne ressemble donc pas à un tirage de bruit.

Contraintes de rendu : fini `shaded` seulement pour les feuilles ombrées (sonde de pixels : en `cel` et `flat`, seules les ridules des canthi se dessinent, plafonnées à 0,5 pour l'encre) ; LOD (`microLod(eyePx)`) : une feuille que le LOD retirerait n'est pas posée.
Branchement : `random-face.ts` (même boucle que `eyeLidDetail`, APRÈS le détail palpébral dont elle lit `lids` / `canthi`). **Option absente ou `null` : visages identiques octet pour octet** (testé).

## 3. Élagage — `eye-lid-prune.ts` étendu
`verifyEye` remet à leur valeur historique les feuilles qu'il déclare invisibles ou fautives (erreurs ET avertissements désormais) : `canthus-lines-visible`, `canthus-lines-outside-opening` (erreur, 3 yeux sur 120 avant plafond), `skin-line-parallel-to-lid`, `skin-pore-visible`, `tear-ridge-inside-opening` (erreur), `sclera-grain-visible`, `sclera-mottling-visible`, `lid-contact-*-visible`, `gloss-arc-visible` (21 yeux sur 120), `gloss-arc-visible-px`, `edge-deviation-bounded`, `lower-crease-between-canthi`, `sclera-stays-white`, `lashes-point-away-from-eye` (retour à l'arc par défaut).
Garde ajoutée : jamais de `microdetail` partiel sur un œil qui n'en porte pas. Part des feuilles remises à zéro (60 visages, 120 yeux) : ridules des canthi 17, pores 9, lignes de peau 7, marbrures 3, grain 2.

## 4. Vérification G / A / S — `src/verify/eye-variation45.ts` (branchée dans `verifyEye`)
- **G** : `pupil-decentred-inside-iris` (erreur).
- **A** : `pupil-decentred-nasal` (jamais vers la tempe ; convention du rendu mesurée : x local positif = droite de l'écran, y positif = bas), `pupil-decentre-human-range` (≤ 0,1, interprété), `feature-wear-coherent` (écart ≤ 0,55 entre les « usures » normalisées de feuilles pilotées par le même latent ; feuille à 0 = absente, sans information), `moist-coherent` (film mouillé × cornée usée ≤ 0,15, interprété).
- **S** : `feature-finish-matches` (feuilles ombrées posées sur un œil à aplats = orphelines).
Contrôles négatifs dans `tests/eye-pass45.test.ts`.

## 5. Preuves
- **Pixels** (`tests/eye-pass45.test.ts`, 37 tests) : chaque feuille posée change le rendu (11 feuilles de microdétail + 6 autres, par fini) ; décentrage mesuré (0,035 → 0,07 : décalage ×2, sens et mirroir) ; en `cel` / `flat` les feuilles ombrées n'ont AUCUN effet (donc non posées).
- **Latents** : âge 80 vs 20 sur 30 graines → vaisseaux +0,12, ridules +0,1, marbrures +0,08, bord +0,1 ; humidité 0 → 1 : film +0,4, brillance +0,4, ligne humide +0,2.
- **Richesse** : 12 feuilles constantes avant (≤ 2 valeurs) → ≥ 5 valeurs après sur 48 yeux ; ≥ 12 empreintes `microdetail` distinctes ; mesure de variété : 188 constantes sur 428 → 186 sur 466 (**+40 feuilles variées**).
- **Aucune règle en échec en plus** : pour CHAQUE règle de `verifyEye`, nombre d'yeux en échec avec la variation ≤ sans, sur 60 visages (120 yeux) ; deux règles baissent (`inner-lake-inside-opening` 10 → 8, `iris-visible-fraction` 15 → 14, cause non analysée).
- **Artefacts** (`artefacts/eyes-pass45/`) : `planche-tetes` (6 têtes avant / après), `planche-gros` (œil seul avant / après : arc de gloss, bord de pupille adouci, pupille décentrée vers le nez, ridules, vaisseaux, pores), `planche-age` (20 / 45 / 80 ans), `planche-matrice` (usure × humidité, 9 variantes), `planche-decentre`, `verification-g-a-s.json`, `matrice.json` (feuilles retirées).
  Écart de pixels (> 12 sur 255, couleur max) : usure 0 → 1 : 12,6 % de l'œil ; humidité 0 → 1 : 4,5 % ; décentrage 0 → 0,07 : 0,5 %. **L'effet est visible mais modéré**, surtout sur les yeux à iris stylisés (matrice : l'iris `ice-star` domine l'image).

## 6. Tests rejoués
`tests/eye-pass45.test.ts` 37 verts ; les 78 fichiers `eye-*`, `random-*`, `face-variety` et `regression-visual` rejoués verts après les dernières corrections. Hors yeux / visage non rejoués.

## Reste (voir `EYES-REMAINING.md`)
Variation non faite : `pupil.response` / `lobes` / `multiple`, `lashes.lower.*` hors `arch`, `lids.liner`, `appearance`, `iris.material`, atomes d'iris des recettes (`constellation`, `rainbow`, `slits`…) tirés seulement par recette ; plages de décentrage (0,02–0,07) et seuils (`WEAR_SPREAD_MAX`, `MOIST_WET_DRY_MAX`) interprétés, non mesurés sur références ; une feuille a échappé une fois à l'élagage (`sclera-stays-white`, la vérification du rendu final diffère de la sonde ; contourné par un plafond de grain 0,36) ; part de feuilles à 0 (14 % des ridules) à réduire en réglant les plages par forme d'œil.

## Reproduire
`npx tsx scripts/artefacts-eyes-pass45.ts` (`PART=render` : rendus seulement, reprenable) puis `python3 scripts/eye-refs/compare_pass45.py` ; `npx tsx scripts/eye-variety45.ts 25 sortie.json auto 3` (et `off`) ; `npx vitest run tests/eye-pass45.test.ts`.

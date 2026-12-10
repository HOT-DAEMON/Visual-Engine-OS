# Yeux — passe 38 : détecteur de fibres corrigé, ablation, aplatissement de la densité des fibres, teinte d'ombre des yeux

Base : `947f1fe` (tête de `feat/hair-grammar`, passe 37 des yeux en dessous). Tests : `tests/eye-pass38.test.ts` (13). Artefacts : `artefacts/eyes-pass38/` (`rapport.json`, planches 01 et 02, `raw/`). Outil : `scripts/artefacts-eyes-pass38.ts`.
Modifie : `scripts/eye-refs/extract_iris_atoms.py`, `src/render/eye/{fibre-ablation,iris-strands,iris-detail,helpers}.ts`, `src/schema/eye-iris-pupil.ts`, `src/verify/eye-iris-fibres.ts`, `src/generation/{random-face,eye-iris-families-photo,eye-iris-families-photo2}.ts`, `scripts/lib/{fibre-attribution,verify-eye-fibres,eye-param-sweeps,eye-param-audit}.ts`.
Aucun rendu existant ne change sans opt-in, sauf les 8 familles d'iris issues des références (§ 3) ; `npm run regress` : identique à la base (8 « close », aucun échec).

## 1. Détecteur de fibres : le « 66 % d'énergie sans fibres » était un défaut du détecteur
Le passe-haut angulaire (flou de 6°) était calculé sur le déroulé polaire COMPLET : les pixels exclus (pupille sombre, reflets) étaient mélangés à ceux de leurs voisins, et la réponse débordait d'environ 9° autour de chaque zone exclue, se lisant comme des stries radiales. Le cas typique est la pupille en fente (flancs quasi radiaux, œil #5).
Correction : **flou normalisé par le masque** (`_radial_stats`, `extract_iris_atoms.py`). Même détecteur sur références et moteur.
| | avant | après |
|---|---|---|
| références, cohérence | 0,673 – 0,976 | 0,569 – 0,936 (médiane 0,849) |
| références, amplitude | 2,55 – 38,3 | 2,54 – 22,9 |
| `FIBRE_COHERENCE_MIN` / `FIBRE_AMP_MAX` | 0,6 / 57,5 | 0,5 / 34,3 (= 1,5 × 22,85) |
Les tests de la passe 37 sont verts avec ces constantes. Les valeurs de `docs/EYES-PASS-37.md` restent celles de l'époque.

## 2. Isolation exacte des fibres par ablation (moteur uniquement)
`src/render/eye/fibre-ablation.ts` : `withFibresAblated(fn)` supprime le TRACÉ des fibres (`stromaFibers`, `irisFibers`) en gardant tous les tirages pseudo-aléatoires : les couches tirées ensuite dans le même flux (cryptes, collerette, flammes) restent identiques au pixel. Hors contexte : aucun effet (SVG identiques, testé ; état restauré après exception).
`scripts/lib/fibre-attribution.ts` + `fibre_attribution` (Python) : amplitude radiale du rendu complet, sans fibres, et de la seule différence ; `fibreShare` = part de l'énergie radiale due aux fibres seules ; `withoutShare` = part qui subsiste sans fibres ; `removedShare` par composant (`layers`, `slits`, `arcs`, `facets`, `rainbow`, `embers`, `bubbles`, graines propres).
| œil (galerie étendue 2) | fibres seules | reste sans fibres | avant (passe 37) |
|---|---|---|---|
| #5 (pupille en fente) | 0,90 | 0,10 | 0,30 / 0,71 |
| #11 | 0,86 | 0,11 | 0,79 / 0,18 |
| #14 | 0,70 | 0,40 | — |
| #31 | 0,80 | 0,23 | — |
| #0 / #4 | 0,87 / 1,0 | 0,12 / 0 | — |
Composants (`removedShare`) : #14 `layers` 0,11 ; #31 `layers` 0,31. Une valeur NÉGATIVE (#11 `layers` −1,9 ; #14 `facets` −0,65 ; #31 `facets` −1,09) veut dire que retirer le composant AUGMENTE l'énergie radiale : il masque les fibres.
Limite : l'ablation n'existe pas pour les références (une image) ; elles gardent le détecteur de cohérence. Les couches qui partagent le flux de tirage des fibres (cryptes, flammes, collerette, scintillements) ne sont pas ablatées une à une.

## 3. `iris.detail.fibreFlatten` (EYE-04N, croissance de densité des fibres)
Constat : deux familles de fibres (grosses : pupille → 0,78–0,97 R ; fines : naissent entre 0,50 et 0,74 R) ⇒ peu de fibres près de la pupille, beaucoup au bord : croissance de densité 1,9 (médiane de 5 graines) pour 0,98 (médiane des références, max 1,80).
Feuille **opt-in** (absente ou 0 = SVG identique octet pour octet) : v ∈ [0, 1] fait naître les fibres fines plus près de la pupille (départ [0,50 ; 0,74] → [0,30 ; 0,50] à v = 1, jamais dans la pupille). Fonction partagée `fineFibreFrom(rhoP, v)` : lue par le rendu ET par `checkIrisFibres` (géométrie).
| v | 0 | 0,25 | 0,5 | 0,75 | 1 |
|---|---|---|---|---|---|
| croissance médiane (5 graines) | 1,90 | 1,64 | 1,39 | 1,13 | 0,98 |
Preuve en pixels : planche `01-fibre-flatten.png` ; balayage `iris.detail.fibreFlatten` (≥ 200 px) dans `eye-param-sweeps.ts` ; contrôle à 0 identique à absent (test).
**Adoption** : 8 des 9 familles d'iris issues des références (`eye-iris-families-photo*.ts`) à v = 1. `fire-halo` (densité 0,2) reste historique : avec v = 1, ses cellules mesurées passent à 92 pour une borne de 88 (2 × la réf. 10a, `eye-iris-pass13`).
Galerie étendue 2 (76 yeux à détail mesurables, rayon ≥ 60 px) : médiane 1,64 → **1,17** ; yeux au-dessus de 1,8 : 21 → **2** (#23 : 1,96 ; #71 : 1,95).
Règle de rendu `fibres-density-growth` (anatomie, avertissement, `verify-eye-fibres.ts`, croissance mesurée ≤ 1,8, sans objet sous 60 px de rayon).

## 4. `eyeShade: 'head'` (écart de teinte ombre de la tête / encre de paupière)
Sans `appearance`, un œil teinte ses ombres (paupières, pli, canthus, ombre portée) par `darken(peau, 0,5)`. Écart de teinte avec l'aplat d'ombre de la tête (`skinAppearance(...).cel().shade`), 60 graines : médiane 10,8°, p90 20,2°, max 25,3°.
Option **opt-in** de `generateRandomFace` : chaque œil sans `appearance` reçoit `{ light: { shadow } }` = l'ombre résolue de la tête ramenée à la teinte de son aplat (luminosité et saturation inchangées). Seule cette clé est transmise : aucun étalonnage, aucun effet sur l'iris ni la sclère (testé). Absent ou `null` : visages identiques octet pour octet.
Écart après : médiane **0,2°**, p90 0,7°, max 1,2°. Pixels : plis et ombres de paupière changent sur des yeux ombrés (planche `02`). Les yeux en aplats (`flat`) gardent l'encre de leur paupière (`lids.material`) : choix du dessinateur.

## 5. Diagnostics
- `hair.highlight` sans effet sur 2 graines sur 14 : graines 4 et 13, coiffure `bald` (rien à teinter). Pas un paramètre orphelin ; test `eye-pass38` (rendu identique si et seulement si `bald`).
- `body-12` / `body-13` (préexistants, hors yeux, non modifiés) : `body-12` écart de début d'élargissement du cou 1,33 u (borne 1) ; `body-13` marche du cou-crayon 0,063 (seuil 0,085) et `baby` échoue `neck.geo.shoulder-no-pinch`. Seuils antérieurs aux itérations 20–23 du corps (coupe plate, masque de nuque) : à reprendre par l'auteur du corps.

## 6. Vérifications
Tests : `eye-pass38` 13 verts ; `eye-pass37` 6 verts ; `eye-iris-pass13` 20 verts (après retrait de `fire-halo`). Rejeu : **158 fichiers hors corps / cheveux / oreilles / nez / crâne / cou / figure : tous verts**. Non rejoués : ces familles (≈ 163 fichiers), sauf `body-12` / `body-13`. G/A/S des 6 têtes de la planche 02 : 0 erreur, paires sans échec, fibres sans échec ni avertissement de croissance.
Voir `EYES-REMAINING.md` § passe 38 pour le reste.

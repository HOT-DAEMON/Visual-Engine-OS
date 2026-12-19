# Yeux — passe 46 (2026-12-19) : variation plus visible (mode `rich`) et dette de la passe 45

Consigne : rendre la variation des paramètres d'yeux plus visible (plages d'usure / d'humidité élargies sans dépasser les seuils G/A/S), varier ce que la passe 45 laissait constant (`pupil.response`, `lashes.lower`, `lids.liner`, `appearance`, `iris.material`, atomes d'iris des recettes), réduire l'élagage des ridules de canthi, mesurer les seuils « interprétés ».
Aucun nouveau moteur : les références ont déjà nourri les atomes ; cette passe ne touche que la GÉNÉRATION, l'élagage et la vérification. Preuves : `artefacts/eyes-pass46/` (planches `planche-*.png`, JSON de mesure).

## 1. Ce qui est livré
- **`eyeFeatureVariation: 'rich'`** (`src/generation/eye-feature-variation-rich.ts`, plages partagées dans `eye-wear-ranges.ts`). `null` et `'auto'` ne changent pas (test : valeurs de `'auto'` inchangées, aucun levier de la passe 46 dans son patch). `'rich'` repart du patch de `'auto'` et :
  1. **recale** chaque feuille d'usure / d'humidité de son ancienne plage vers une plage élargie (`REMAP`, 24 feuilles) : un même visage garde son classement, l'amplitude monte ;
  2. ajoute des tirages d'un **second flux** (`seed ^ 0x5ea71c46`, ordre fixe, ajout en fin seulement) : réponse pupillaire, apparence, cils du bas, liner, atomes d'iris.
- **Pupille ↔ lumière** : `pupil.response` = `circular` (pupille ronde) ou `vertical_slit` / `horizontal_slit` selon la forme, `light` 0,36–0,64 (l'âge la monte : myosis), `follow` 0,5–1 dans 75 % des cas (la pupille SUIT alors la lumière de la scène : tête, éclairage et yeux se parlent). 70 % des yeux ; même tirage pour les deux yeux (réflexe consensuel, test sur visages complets).
- **Apparence** (seuls leviers que l'œil lit, mesurés) : `reflection.intensity` 0,42–0,85 et `size` ← humidité ; `shading.castShadow` ← usure (non posé en `flat`, où il est inerte) ; `shading.highlightBand` ← humidité (> 0,5). `eyeShade` (passe 39) FUSIONNE désormais avec cette apparence au lieu de la sauter (`random-face.ts`).
- **Cils du bas** (là où `count ≥ 2`) : `count` ± 1, `length`, `thickness` (toujours ≤ 85 % / 90 % du haut), `positionDispersion` (monte avec l'usure), `orientationVariation`, `lengthVariation`, `sweep`.
- **Liner** : 18 % des yeux (tirage indépendant des latents), épaisseur 0,5–1,4, aile 0,1–0,5 / 10–35°, jamais sur un œil qui en a déjà un.
- **Atomes d'iris des recettes** : chaque feuille PRÉSENTE de `iris.detail` (densité, contraste, collerette, cryptes, accent, limbe, ombres, paillettes, facettes) bouge autour de la valeur de la recette (± 0,03 à 0,12 ; ± 3 à 4 pour les comptes) ; l'âge adoucit le limbe (− 25 % × usure) et irrégularise la collerette.

## 2. Mesures (artefacts `verification-g-a-s.json`, `matrice.json`, `consume-seed*.json`, `headroom.json`)
- **Part de pixels de l'œil qui change** (> 12 / 255, 12 visages, fini ombré, échelle 3, premier œil) : sans variation → `auto` **21 %**, sans variation → `rich` **48 %**, `auto` → `rich` **31 %** (médianes). La passe 45 mesurait 0,5 à 12 % par levier.
- **Feuilles constantes** (`eye-variety45.ts 8 … rich`, 24 yeux) : 201 → 189 sur 431. Douze feuilles de plus varient ; le reste est du contrat commun non lu par l'œil (voir § 3).
- **Aucune règle de `verifyEye` en échec en plus** avec `rich` : ombré, flat, cel (visages 1–10 et 11–18) ; tableau par règle identique à « avant ». Les 99 yeux historiques de la galerie ne déclenchent aucune des règles ajoutées.
- **Marge réelle des feuilles** (`scripts/eye-headroom46.ts`, 4 visages, échelle 5) : AUCUNE règle de `verifyEye` ne limite ces feuilles jusqu'au maximum du schéma, sauf le grain de sclère (`sclera-stays-white`, 0,42 → borne haute 0,4). Les bornes hautes de `WEAR_RANGES_RICH` sont donc un choix de plausibilité **interprété** (aucune référence ne montre de vaisseaux ni de ridules), borné par la cohérence entre feuilles et par l'élagage.

## 3. Consommation : ce qui n'est PAS varié, et pourquoi (`scripts/eye-consume46.ts`, pixels, 2 visages × 3 finis)
| Levier | Pixels changés | Décision |
|---|---|---|
| `pupil.response` | 3–11 % | varié |
| `appearance.reflection.intensity / size` | 4–18 % | varié |
| `appearance.shading.castShadow` / `highlightBand` | 8–29 % (0 en flat) / 10–12 % | varié (castShadow absent en flat) |
| `lids.liner` | 8–11 % | varié |
| `lashes.lower.*` | 0,1–1,9 % | varié (peu visible : cils courts et rares) |
| `iris.material.roughness / clearcoat` | **0 %** (3 finis) | non varié : sans effet visible mesuré, à traiter comme candidat orphelin |
| `appearance.contrast / saturation / brightness / emission / glow / tint` | 0 % | non variés : l'œil ne les lit pas (`appearance-levers.ts`) |
| `pupil.lobes` / `multiple` | — | non variés : pupilles non humaines, le pool n'en produit pas (consommés par le rendu et testés, pas orphelins) |

## 4. Seuils « interprétés » : état
- **Décentrage pupillaire** (`scripts/eye-refs/pupil_decentre.py`, 10 références, IC95 bootstrap) : |dx| médiane **0,048** [0,025 ; 0,107] ; 6 / 10 dans 0,02–0,07, 8 / 10 sous 0,10 → plage tirée et `PUPIL_DECENTRE_MAX = 0,1` **conservés**, désormais mesurés. Le sens nasal ne se lit pas (paire 08a / 08b : même signe, tête tournée). **Verticale NON adoptée** : médiane vers le haut (−0,088) mais IC95 [−0,162 ; 0,036], signe instable (6 haut, 2 bas, 2 centre) et limbe tronqué par la paupière ; le moteur garde 0,005–0,025 vers le bas.
- **`WEAR_SPREAD_MAX`** = 2 × `WEAR_JITTER` + 0,05 = **0,25** (était 0,55) : dérivé du jitter du générateur (± 0,1 de plage), test sur 200 graines × 3 usures. Le trait d'encre (flat / cel, plafonné à 0,5) sort de la cohérence.
- **`MOIST_WET_DRY_MAX`** = maximum exact de `wetness × surface.wear` du générateur riche (`moistWetDryBoundRich()` = 0,17 ; était 0,15). Cette borne est l'ENVELOPPE du générateur : elle signale un œil étranger au-delà, pas un œil généré.

## 5. Élagage des ridules de canthi : diagnostic, correctif partiel
Diagnostic (`scripts/eye-prune46.ts`, 30 visages = 58 yeux) : **13,8 % (8 / 58)** des yeux perdent leurs ridules, tous à ouverture ≥ 0,42. Deux causes :
1. `canthus-lines-visible` (la plus fréquente) : seuil 0,06 sur `alpha × largeur × ppu` avec `ppu = 1` quand `microdetail.lod.eyePixels` est nul. Le plancher d'amplitude visible dépend de la FORME (de 0,02 à 0,43 selon la graine, `canthus-floor.json`) et pas de la taille. La sonde d'élagage juge l'œil à la taille de l'ajustement (échelle de la scène non incluse, 1/3 en échelle 3).
2. `canthus-lines-outside-opening` : c'est l'**arc interne** qui entre dans l'ouverture sur les yeux ronds (mesuré : `inner = 0` suffit, l'éventail externe est valide) ; l'élagage jetait tout.
Correctif livré : élagage **en échelle** (`STAGED`, un échelon par tour : arc interne puis ridules entières ; 6 tours au lieu de 3) ; il corrige aussi la perte d'éventail externe. **Gain en production : nul sur le taux global (13,8 % → 13,8 %, sonde fine inchangée)**. Avec une sonde à la taille réelle (essai, non livré) le taux tombe à 0 % mais `verifyEye(objet)` signale alors des orphelins à la taille de l'ajustement : incohérence à résoudre en passe 47 (voir § 6).
Un bug d'édition de cette passe (commentaire de fin de ligne désactivant deux entrées de `PRUNE`) a été trouvé par le test de la passe 45 et corrigé.

## 6. Restes (documentés aussi dans `EYES-REMAINING.md`)
- Rendre la TAILLE RÉELLE explicite : poser `microdetail.lod.eyePixels` (réel = ajustement × échelle de la scène) pour que rendu, vérification et sonde d'élagage s'accordent, puis lever la perte de 13,8 % ; corriger `ppu = 1` de `canthus-lines-visible`.
- Géométrie de l'arc interne des ridules qui entre dans l'ouverture (≈ 12 % des yeux ronds) : à corriger dans `geometry/eye/canthus-lines.ts` (non touché : rendus antérieurs conservés).
- `skin-line-parallel-to-lid` (8 / 58) et `pupil-follow-shift-visible` (6 / 58) remettent encore des leviers à zéro.
- `iris.material.*` sans effet visible : décider (brancher le rendu ou retirer). `appearance.*` non lu par l'œil : contrat commun.
- Cils du bas peu visibles ; `pupil.lobes / multiple`, aucune pupille non humaine dans le pool.
- Bornes hautes élargies non mesurées sur références ; pas de règle pair `pupils-consensual` (le consensuel repose sur le tirage commun, testé, non vérifié).
- Fichiers hors yeux non rejoués (cheveux, corps, nez), body-12 / body-13, `hair-lock.ts:114`.

## 7. Où
Générateur : `eye-feature-variation-rich.ts`, `eye-wear-ranges.ts`, `eye-feature-variation.ts` (paramètre `mode`), `eye-lid-prune.ts` (`STAGED`, entrées d'apparence et de suivi), `random-face.ts` (option, fusion `eyeShade`). Vérification : `verify/eye-variation46.ts` (G/A/S, branchée dans `verifyEye`), `verify/eye-variation45.ts` (seuils dérivés). Outils : `scripts/eye-{headroom,consume,modes,prune,canthus-floor}46.ts`, `artefacts-eyes-pass46.ts`, `eye-refs/{pupil_decentre,compare_pass46}.py`. Tests : `tests/eye-pass46.test.ts` (20), passes 30 / 31 / 40 / 44 / 45, `face-variety` et `hair-cel-band-fragments` rejoués verts.

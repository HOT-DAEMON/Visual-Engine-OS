# Itération 21 — persona (sexe, âge), teinte à 135°, éclat de clavicule d'enfant

Part de `BODY-JUNCTIONS-20-REMAINING.md`. Preuves : `artefacts/body-21/` (planches 01 à 05, mesures dans `mesures/`). Ce qui n'est pas fait : `BODY-JUNCTIONS-21-REMAINING.md`. Tests : `tests/body-21.test.ts` (16).

## 1. Option sexe / âge du générateur (`src/generation/persona.ts`)
- `generateRandomFace(seed, { persona: { sex: 'female' | 'male', age } })`. **Opt-in** : absent, rien ne change (le module tire dans un flux dérivé `seed ^ 0x70657273`, jamais dans le flux du visage : test « yeux, nez, oreilles identiques avec et sans persona » sur 3 hôtes). Priorité : tirage < persona < surcharges explicites (`hair`, `facialHair`, `neck`, `anatomy`).
- `bodyHost(seed, age?, persona?)` et `backFigure(…, { persona })` la transmettent (scripts d'essai seulement).
- Effets codés : mâchoire ×0,9 et menton ×0,85, lèvres plus pleines, mâchoire plus arrondie, menton plus bas, cou 18 % plus fin, aucune pilosité, coiffure du lot `long / bob / ponytail / bun / braids` (axes v2 redessinés pour la coiffure choisie) pour une femme. Avec l'âge (0 à 35 ans, 1 à 75 ans) : cheveux gris puis blancs, cou plus long (≈ +22 % à 70 ans), plis et fanon du cou, bajoues (`chin.lateralBlend`), calvitie progressive chez l'homme.
- **Canon artistique, non mesuré** : aucune anthropométrie de référence dans le dépôt.
- **Ce qui se voit** (planches 01, 02) : coiffure féminine, cheveux gris / blancs, plis et allongement du cou, cou plus fin. **Ce qui se voit à peine** : mâchoire, menton et lèvres féminins (planche 01, hôtes 3 et 11). Aucune affirmation de mieux.

## 2. Teinte à 135° : cause et correction
- Matrices mesurées (`mesures/`, planche 05) avec les réglages par défaut : hôtes 3, 11, 42 × 13 archétypes × 90°, 135°, 180°. `dE76` = nuque de la tête contre peau du corps ; « contrôle écarté » = bande plus basse sur le cou, non utilisée pour le réglage.
- **Cause (hôte 3, 135°)** : le gain de couture visait la couleur de BASE de l'hôte, dans une fenêtre sous le menton, alors que `backTint` mesure la nuque RENDUE dans une bande au-dessus du raccord. Résultat avant : 1,80 à 3,59 pour les adultes, **5,95 (`elderFemale`) et 8,36 (`elderMale`)** (`mesures/tint-135-before.jsonl`).
- **Correction** : `NAPE_TARGET_FROM_DEG = 120` (`src/body/head-back.ts`) : à partir de 120° la cible est la peau de nuque rendue de la tête, et le gain est calibré dans la même bande (`refY`) qu'à 180°. Après : hôte 3, 9 archétypes mesurés, 0,47 à 1,37 ; contrôle écarté ≤ 1,47 (`tint-135-h3-after.jsonl`). Hôtes 11 et 42 à 135° et 180° : 13 sur 13 concluants, mesure ≤ 1,42, contrôle ≤ 2,09.
- Test : `elderMale` hôte 3, ancienne cible (`napeTargetFrom: 999`) ΔE > 3 (**négatif réel par paramètre**), défaut ≤ 3 et contrôle ≤ 3. `tests/body-19.test.ts` 15/15 inchangé.
- Planche 03 : avant / après (le cou « orange » devient celui de la nuque).
- **Correctif annexe** : l'échantillon de nuque exigeait seulement une distance Lab < 22 à la peau ; les mi-tons de cheveux gris (même L*, sans teinte) y entraient et donnaient un corps gris-blanc à 180° (femme de 70 ans, hôte 11). Ajout de `NAPE_AB_TOL = 9` sur a* et b* ; médianes inchangées sur les hôtes de base (160, 129, 102 pour l'hôte 11 ; 168, 103, 88 pour l'hôte 3 à 135°).

## 3. Contrôle de l'hôte 3 à 90°
- Fenêtre de mesure : 0,78 à 1,68 sur 13 archétypes. Contrôle écarté : 3,29 à 4,35, décomposé (`scripts/body-21/tint-depth.ts`, `mesures/tint-depth-90.jsonl`) : **ΔL\* −2,68 à −3,60 (ombrage du cou vers le bas), Δab 1,91 à 2,97**.
- C'est une **relecture du critère, pas une correction** : un cou plus sombre vers le bas est de l'ombrage légitime ; la teinte (Δab) reste sous 3. Marge mince : `adultFemale` 2,97. Hôtes 11 et 42 à 90° : mesure ≤ 0,96, Δab/contrôle jusqu'à 2,92.

## 4. Col : marge de l'hôte 7 à `heightPx` 2800
- `backFigure` accepte `heightPx` ; `collarMeasure` lit le saut sur 0,33 unité quelle que soit la résolution (identique à 3 px/unité). `scripts/body-21/collar-res.ts`.
- `adultMale` hôte 7 : **6,59 % à 1400 px, 7,18 % à 2800 px** pour un seuil de 8,5 % (marge ≥ 1,3 point). Test à 6 px/unité.
- La résolution déplace les cas limites de ≈ 0,6 point : `teenMale` 8,89 % → 8,29 %, `teenFemale` 7,95 % → 8,52 % ; `baby` 9,09 / 9,14 %, `child` 12,5 / 13,07 % échouent aux deux (échec réel, pas d'artefact de pixel).
- **La marche de `baby` et `child` n'est pas au col** : le plus grand saut est 46 à 58 unités sous la coupe de la tête, à la jonction trapèze / bras (`scripts/body-21/collar-profile.ts`). Le critère mesure l'épaule, pas la base du cou (voir RESTES).

## 5. Éclat blanc de la clavicule des enfants (planche 04)
- Défaut trouvé en regardant l'épaule à 5× : petit éclat clair, aux deux jonctions épaule / bras de dos, hôte 7, `toddler` et `child`. Pixels identifiés au G-buffer : **os `clavicle.L` sans rien devant** (`scripts/body-21/speck-probe.ts`). Un essai sur la profondeur (±0,03 H) ne le supprime pas ; c'est la portée latérale.
- Correction : `torso.clavicleTipChild` = 0,15 pour moins de 14 ans (adulte 0,38 inchangé). Sur la vue de face la clavicule dépassait aussi du contour (planche 04).
- Détecteur `src/verify/body-21.ts` (`shoulderSpecks`, `speckChecks` : `body.sty.no-shoulder-speck`) : composantes claires isolées de 6 à 80 px, bande 6–80 unités sous la coupe. Hôte 7, ancienne portée : `toddler` 1, `child` 2 ; défaut : 0 ; hôtes 3 et 11 : 0 dans les deux cas.
- **Effet de bord voulu** : `c4-enfant-cel3-ss1` de `tests/fixtures/figure-golden.json` régénéré seul (champs `svg` et `body`, `lit` et `cast` inchangés). Les 8 autres cas de `figure-layers` identiques.

## 6. Tests exécutés
`body-21` 16/16 · `body-19` 15/15 · `body-18` + `body-20` 27/27 · `figure-layers` 9/9 · `body-12` + `body-14` : 31 réussis, 1 échec **déjà présent avant l'itération** (écart de début d'élargissement du cou entre archétypes 1,33 u > 1 u, même valeur sur le code d'avant). Non relancés : `body-10, 11, 13, 15, 16, 17`, `body-back`, `body-pixel`, `body-profile`, `body-shoulder`, reste de la suite.

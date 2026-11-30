# Itération 12 — raccord cou/épaules de dos, longueur du cou, dette de tests

Part de `BODY-JUNCTIONS-11-REMAINING.md`. Planches : `artefacts/body-12/` (README). Reste à faire : `BODY-JUNCTIONS-12-REMAINING.md`.
Règle suivie : une fonctionnalité n'est comptée que si elle a une image ET une mesure ; le reste est dans le REMAINING.

## 1. Cou des enfants vu de dos : le constat de l'itération 11 était faux (corrigé)
**Ce qui avait été écrit** : « enfants 0,47–0,49 contre adultes 0,39–0,43 : le cou de l'enfant est PLUS long, l'inverse de la réalité ».
**Ce qui est mesuré** (`scripts/body-12/neck-onset.ts`, 13 archétypes, début d'élargissement de la silhouette sous la coupe, en hauteurs de tête visibles) :

| Seuil d'élargissement | enfants (baby/toddler/child) | adultes | lecture |
|---|---|---|---|
| +5 % | 0,11–0,14 | 0,09–0,14 (hors aînés) | début du trapèze (adultes un peu plus haut) |
| +10 % | 0,21–0,22 | 0,11–0,22 | idem |
| **+25 %** | **0,37** | **0,37** | **identique pour les 13 archétypes** |
| +50 % (mesure de l'itération 11) | 0,46–0,47 | 0,40–0,44 | dépend de la RAIDEUR de la pente d'épaule |

**Cause.** Le banc de test pose le MÊME hôte (visage n°11, `scripts/lib/body-host.ts`) sur tous les archétypes, et le corps est l'enfant du cou (`types.ts`) : la longueur du cou est celle de l'hôte, donc identique par construction (0,37 à +25 %). La mesure à +50 % (premier élargissement > 1,5 × la largeur du cou) mesurait la vitesse à laquelle l'épaule s'élargit : des épaules étroites atteignent le seuil plus bas sans que le cou soit plus long.
**Preuve** (`scripts/body-12/neck-host.ts`, planche `04`) : raccourcir le cou de l'HÔTE de 0 / 30 / 60 % ramène `baby` de 0,47 à 0,41 puis 0,36. La longueur vient de l'hôte.
**Test** : `tests/body-12.test.ts` fige l'identité (écart ≤ 1 unité à +25 % sur les 13 archétypes).
**Conséquence.** Un cou d'enfant plus court est un sujet du moteur de COU (l'hôte devrait porter l'âge ; `modifiers.age` ne modifie aujourd'hui que des détails anatomiques), pas du corps. Aucun contrôle de longueur n'est ajouté : aucune référence mesurée de cou d'enfant dans le dépôt.

## 2. Raccord cou → épaules de dos (traité)
**Diagnostic.** `trunk.ts` : la clé de peau à la base du cou valait `x.acr × 0,38`, soit 0,209 h chez `baby` contre 0,240 h pour la demi-largeur du cou (et 0,276 h pour la clé précédente) : la silhouette se PINÇAIT sous le cou (deux « cornes » évasées, planche `01-baby`). Corrigé seul, ce pincement laissait une marche carrée (coque 15 % plus large que le cou, sans muscle pour la couvrir chez `baby`).
**Correction** (`src/body/volume/trunk.ts`) : (1) la clé à la base ne descend jamais sous la clé du dessus (`Math.max`) ; (2) une clé haute `yt0 = yt − 0,05 h` à 0,9 × la demi-largeur du cou : le haut de la coque se loge DANS le cou ; (3) la clé `yt` passe de 1,15 à 1,05 pour que la largeur croisse en continu jusqu'à la base au lieu de former un piédestal. Les adultes ne changent pas visiblement (planche `01-adultMale`).
**Mesure** (`src/verify/body-12.ts`, figure de dos rendue à 3 px/unité, 60 unités sous la coupe) : `pinch` = plus grand recul de la largeur sous son maximum déjà atteint ; `step` = plus grand saut de largeur d'une ligne de pixels à la suivante, en fraction de la largeur du cou.

| | ancienne géométrie | nouvelle |
|---|---|---|
| pincement | baby 15,9 %, toddler 15,1 %, les 11 autres 0,0–3,6 % | 0,0–3,6 % |
| marche | 9,4–11,5 % sur 12 archétypes (veryMuscular 7,2 %) | 4,3–7,2 % |

Seuils : pincement ≤ 8 %, marche ≤ 8,5 % (`neck.geo.shoulder-no-pinch`, `neck.sty.no-collar-step`). Marges : 4,4 points côté pincement ; 1,3 point côté neuf et 0,9 côté ancien pour la marche. **`veryMuscular` (7,2 % dans les deux géométries) n'est pas discriminé par la marche.**
**Négatifs** : trois silhouettes SYNTHÉTIQUES dans `tests/body-12.test.ts` (resserrement, saut de largeur, évasement d'un pixel par ligne). Il n'y a PAS de négatif sur la vraie géométrie : l'ancienne n'est pas reproductible par paramètre ; ses valeurs sont dans le tableau ci-dessus (`scripts/body-12/collar-calib.ts` sur le commit `3a0bcf4`).

## 3. Dette de tests : `body-legs3d` (traité)
**Diagnostic** (`scripts/body-12/legs-holes.ts`, planche `05`) : les 24 pixels « translucides » de `teenMale` (0,107 % pour un seuil de 0,1 %) sont les interstices des DOIGTS : les bras pendent jusqu'à 4,15 h, sous la fourche (3,7 h), et le critère comptait tout ce qui est sous la fourche.
**Correction** (`src/verify/legs3d.ts`) : les trous sont comptés sur un rendu SANS `shoulder`/`arm`/`forearm`/`hand`. Les trous du corps entier, mains comprises, restent mesurés par `junction.sty.no-translucent-hole`.
**Limite** : aucun négatif automatique sur ce changement de portée (preuve : script + planche).
**Résultat** : `body-legs3d` 21/21.

## Tests
`tests/body-12.test.ts` : 17 tests (13 archétypes, 3 synthétiques, identité du cou), ≈ 110 s.
**Exécutés après les modifications** : les 35 fichiers de test du corps, du cou et des figures (`body-*`, `neck-*`, `figure-*`, `head-turntable-neck-*`, `face-chin-cheek-neck`, `hair-limb-line`, `pipeline-body`), 500 tests : tout passe une fois `figure-golden.json` régénéré (7 cas, seules les empreintes `svg` et `body` changent ; sur le commit précédent le test passait, c'est donc bien le changement du tronc qui les déplace). `tsc --noEmit` : aucune erreur dans les fichiers de cette itération (4 erreurs antérieures ailleurs).
**Non exécuté au moment du commit** : le reste de la suite du dépôt (≈ 240 fichiers : yeux, cheveux, oreilles, nez, rendu…). Lancé en arrière-plan ; son résultat n'est PAS consigné ici.

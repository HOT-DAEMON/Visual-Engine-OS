# Famille « touffes jumelles » (h43) — passe 24, PROVISOIRE (n = 1)

`puff/twin.ts` (réutilise `puff/kit.ts`, `openingRing`, `FACE_LOW`, `verifyJointModel`). Résolveur : `puff/generated.ts` → `gen:twin:<graine>`.
**Statut : provisoire.** Un seul exemple (h43). La planche 55, candidate à une 2e référence, est en réalité des twists longs (autre famille).

## Relevé de h43 (observé, rangée par rangée de l'anneau de masse, repère de tête, unité H)
- Sommet à t = −0,95 (`mass.above` = 0,88 mesuré par le descripteur) ; largeur ±1,25 à t ≈ −0,1 ; deux sommets (`peaks` = 2), un seul lobe.
- Deux boules de rayon ≈ 0,5 centrées à ≈ ±0,62 H, t ≈ −0,45 (contrôle sur la planche : 120 px de large pour un visage de 110 px) ; raie centrale fermée vers t ≈ −0,6 ; bas des boules vers t ≈ 0,05–0,3 ; boucles pendantes sur les joues.
- Limites d'anatomie de h43 (`fringe` +0,4, `side` +0,15 H : cheveux **sous le menton**) : le rejeu fidèle montre un **gribouillis sur le cou** (`artefacts/hair-pass24/ref-vs-gen.png`, tuile 1) qui ressemble à un collier ou ornement capté comme cheveu — **déduit du rendu, non vérifié sur la source**. Ces deux axes sont donc **inconnus** : `TWIN_LIMITS` ne les contraint pas (−1…1).

## Générateur
Paramètres (`TWIN_RANGES`, ±10 % autour de la mesure) : `c` (centre ±), `r`, `above` (→ `ty = r − above`, déduit), `tp` (fond de vallée), `hairlineT`, `jawT` (≥ `hairlineT + 0,1`), `skew`/`lean` (même signe), `scallops`, `scallopAmp`, `curls`, `flyaways`, `drops`.
Contour = jupe/boule droite → vallée en V → boule gauche → bulbes → **ouverture qui suit le visage** (comme la couronne). Boule = demi-cercle haut + demi-ellipse basse (le bas finit à `jawT`).
Raie : chaîne en zigzag (`partPlait`) de la vallée à la lisière.

## `HOST_W` = 0,82 (écart documenté, pas un défaut)
Le visage du moteur est plus étroit (demi-largeur 0,34-0,38 H) que celui de h43 (0,46 H). Poser les boules à ±0,62 H autour d'un visage de 0,36 H donnait un **cœur** au rendu. Les abscisses sont donc multipliées par 0,82 (proportions à la tête conservées : ≈ 2,3× la largeur du visage) ; les ordonnées restent en H. Conséquence : `mass.spanW` générée ≈ 2,1 contre 2,9 mesuré sur h43 (testé : rapport = `HOST_W` ± 0,12).

## Limites de famille (`TWIN_LIMITS`, G/A/S)
Les planchers de h43 (± 0,035 autour d'une valeur) refusaient 100 % des graines. Limites de **famille** : crown 0,8-1,1 ; overhang 0,4-0,95 ; width 1,8-2,6 ; fringe/side libres. Style : celui de la couronne (`styleLimits`), faute de mieux — à recalibrer avec une 2e référence.

## Ce que les tests tiennent (`tests/hair-twin-puffs.test.ts`, 12 tests dont 2 empreintes de non-régression)
Déterminisme ; paramètres dans les plages ; **deux sommets** sur 20 graines ; jonction (60 graines, 60 visages) ; G/A/S sur 12 graines ; `mass.peaks` = 2 sur ≥ 15/20 ; rapport de largeur ; **distinction avec la couronne** ; appartenance limitée aux axes contrôlés ; résolveur idempotent.
**Non tenus** (écart mesuré par `_tw3` avant nettoyage) : `cover` 1,94 vs 3,63, `below` 0 vs 0,14, `fringe`, `outline` 1,6 vs 3,5 (h43 a un contour bien plus déchiqueté), `peakGap` 1,1 vs 1,4, `lay.hairline` 0,1 vs 0,18.

## Reste à faire
2e et 3e références frontales ; contour plus déchiqueté (`outline`) et couverture ; nœuds / bandeaux de h43 (accessoires, hors cheveux) ; variante 3/4 ; couleur (luminance seule) ; teinte non extraite.

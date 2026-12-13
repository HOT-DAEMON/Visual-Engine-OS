# Yeux — passe 41

Reprise des restes de la passe 40 : étoiles d'`ice-star` ≈ 2× trop grandes, nébuleuse trop claire, `fire-halo` (10a), plica à son ancrage historique, tolérances de tests assouplies.
Chaque conclusion est **mesurée** (script, test, artefact) ; ce qui n'est pas résolu est dit en § 7.
Artefacts : `artefacts/eyes-pass41/` · générateurs `scripts/artefacts-eyes-pass41.ts` et `scripts/eye-refs/compare_pass41.py` · tests `tests/eye-pass41.test.ts`.

## 1. Pourquoi les étoiles étaient 2× trop grandes : la cible était contaminée

La passe 40 avait calé la taille sur `feretTop6Mean` = 0,473 (réf. 10b). Mais la plus grande composante du détecteur (0,808 R) est **l'éclat central fusionné avec ses rayons** ; les étoiles de l'anneau mesurent 0,33 à 0,52 (médiane ≈ 0,39). Le détecteur seuille des composantes : les pointes fines sont rognées par l'ouverture morphologique, donc la cible ne voyait ni la longueur réelle ni les fusions.
Le moteur dessinait des demi-bras de `size × radial` = 0,19 × 2,2 = **0,42 R** (0,84 R pointe à pointe), invisibles au détecteur, très visibles à l'œil.

## 2. Détecteur « étoiles seules » (`star_extents`)

`scripts/eye-refs/extract_iris_atoms.py` : pour chaque pic de **blanc** (canal minimum min(B,G,R) lissé : les arcs cyan, la sclère grise et le liseré lavande du limbe restent bas), longueur radiale et largeur tangentielle **à mi-hauteur de ce pic** (fond = 10e centile du profil local). Halos, anneaux et fusions ne comptent pas, par construction. Même code pour la référence (`references/eyes/measures-iris-stars.json`, mode `--stars-refs`) et le moteur (`atomMetrics(...).starExtents`).
Défauts trouvés en route : (a) pics sur la luminance : le liseré clair du limbe dominait le maximum radial (6 étoiles sur 8 vues) ; (b) pics sur un chapeau haut-de-forme : choisissait les arcs cyan ; (c) les rayons de l'éclat central (maximum au bord de la bande) étaient écartés **après** la sélection et bloquaient les vraies étoiles voisines (règle des 25°) : écartés avant.

| 10b, longueur / largeur à mi-hauteur (en R) | longueur | largeur |
|---|---|---|
| référence (8 étoiles, intervalle interquartile) | 0,324 [0,26–0,40] | 0,342 |
| moteur passe 40 (0,19 × 2,2) | **0,659** (2,0 ×) | 0,373 |
| moteur passe 41 (0,134 × 1,41) | **0,385** | 0,302 |

## 3. Recette `ice-star` recalée, rendu des étoiles et de la nébuleuse

- Étoiles (`iris-constellation.ts`) : lueur par **un** dégradé radial partagé (au lieu de trois cercles durs), cœur en dégradé blanc → crème, liseré de 5 % du rayon ; nébuleuse à bords fondus par six contours emboîtés (chaque marche sous le seuil d'arête du détecteur de cellules, opacité cumulée = `petals`). Aucun paramètre ajouté.
- Recette (`eye-iris-families-photo2.ts`, bloc `ice-star`) recalée par recherche aléatoire guidée (plus de 100 rendus) sur : longueur et largeur « étoiles seules », moyennes de luminosité par bande radiale (0–0,2 … 0,9–0,97), parts sombres des bandes 0,2–0,6, cellules. Valeurs : taille 0,134, allongement 1,41, pétales 0,59, halo 0,58, rayons 0,19 ; anneau cyan fin ρ 0,584–0,602 ; liseré du limbe 0,77 ; limbe 0,165.
- Cellules : le détecteur dépend de la résolution (288 px de rayon d'iris au rendu standard contre 118 px dans la photo). Les tests les mesurent désormais **au rayon d'iris de la référence** (`atomMetricsAtRefResolution`) : ice 50 pour 31 en réf. (borne 62).

## 4. `fire-halo` (10a)

Constat visuel puis mesure : l'anneau orange de la réf. est entre ρ 0,4 et 0,7 avec un intérieur sombre ; le moteur avait un anneau étroit à ρ 0,27–0,36, un centre blanc brûlé (réf. : bleuté) et des éclats géants. Recalage sur le profil RVB par bande de 10a, la part sombre, la luminance **et le profil radial de luminance de la passe 26** (une première version l'avait dégradé : 42,8 pour un seuil de 36 ; l'objectif l'inclut désormais). Résultat : part sombre 0,360 (réf. 0,373), luminance 82,2 (89,1), profil radial 32,0 (≤ 36), anneau orange ρ 0,544–0,638 sur un liseré bleu 0,03–0,36 (comme la réf.), éclats ×0,44, limbe plus clair.
Le critère « Feret des 6 plus grandes » n'a pas de sens pour 10a (éclats fusionnés) : remplacé par la longueur « étoiles seules » des lames (moteur 0,15 ; réf. 0,178 [0,16–0,26]).

## 5. Plica accrochée au bout libre de la caroncule

`plicaOf(..., tipX, poly)` : le sommet de l'arc concave touche le bout libre du corps (`caruncleTipX`, source unique du rendu et de la vérification). Écart au bout libre, en largeur d'œil, avant → après : `diamond_v2` 8,6 % → 0, `diamond` 6,3 % → 0, `almond` 4,1 % → 0 (12 enveloppes : `plica-avant-apres-12-enveloppes.png`). La demi-hauteur est bornée à 90 % de l'ouverture réelle à l'abscisse d'ancrage (sans quoi la plica sortait de la fente, graine 14). Sans `tipX` : ancrage historique inchangé.

## 6. Vérification et tests

- `src/verify/eye-iris-style41.ts` (câblé dans `verifyEye`) : géométrie `constellation-finite` ; anatomie `constellation-tips-within-limbus` ; style `constellation-star-length` (≤ 0,26) et `-width` (≤ 0,18). Recette calée : tout passe ; recette de la passe 40 : 3 refus sur 4. `eye-periocular.ts` : `plica-abuts-caruncle-tip` (avertissement, ≤ 2 % de la largeur). Contrôle de nombre d'étoiles écarté (le schéma plafonne déjà à 12 : redondant).
- Tolérances modifiées en passe 40 et traitées : passe 12 « taille × allongement ≥ 0,4 » → allongement ≥ 1,3 + longueur mesurée ; passe 13 « Feret min 0,35 » et « moyenne ± 0,08 » (ice, fire) → détecteur « étoiles seules » (ref ± intervalle interquartile), avec contre-exemple (la taille de la passe 40 est refusée). Le test de blobs clairs de la passe 40 dépendait du seuil RVB (24, 11 ou 6 blobs) : il utilise le détecteur partagé.
- `tests/eye-pass41.test.ts` : plica sur 12 enveloppes, compatibilité sans `tipX`, 4 contrôles de la constellation.

## 7. Reste à faire

- ⬜ `ice-star` : nébuleuse encore moins noire que 10b (part sombre 0,35 / 0,50 pour 0,44 / 0,61 sur les bandes 0,2–0,6), centre trop brûlé (≈ 185 pour 110), liseré du limbe trop sombre (≈ 80 pour 126). La réf. a des bords de pétales fondus et un cœur violet que le moteur n'a pas.
- ⬜ `fire-halo` : anneau trop uniforme (la réf. a un cœur jaune-blanc strié), extérieur violet là où la réf. est bleu marine, lames plus larges dans la réf. (largeur médiane 0,2 pour 0,075, très dispersée).
- ⬜ Texture de la sclère et de l'iris ; croissance de la pupille et de l'iris : non traitées.
- ⬜ Convergence des bords libres au canthus : non mesurée.
- ⬜ Détecteur « étoiles seules » : mesure sur 4 références ; 07 (bulles) donne 0,108 sans sens d'« étoile » ; des étoiles fortement teintées (non blanches) ne seraient pas vues.

# Itération 13 — raccord du col sur plusieurs hôtes, fentes du deltoïde `veryMuscular` (cause localisée)

Part de `BODY-JUNCTIONS-12-REMAINING.md`. Planches : `artefacts/body-13/` (README). Reste à faire : `BODY-JUNCTIONS-13-REMAINING.md`.
Règle suivie : une fonctionnalité n'est comptée que si elle a une image ET une mesure. **Cette itération ne corrige aucun défaut du moteur** : elle corrige un banc de test, ajoute un négatif sur la vraie géométrie, et localise une cause. Les constats sont des mesures, pas des corrections.

## 1. Banc de test : l'ancre de cou ne suivait pas la graine (corrigé)
`scripts/lib/figure-back.ts` appelait `bodyHost()` (graine 11) quel que soit le paramètre `seed` : seule la TÊTE changeait, jamais l'ancre de cou. Toutes les mesures du col des itérations 11 et 12 portaient donc sur UN hôte. `bodyHost(seed)` corrige cela ; la graine 11 est inchangée par construction (les tests `body-11`/`body-12` n'utilisent que la graine 11 ; relancés après ce changement : `body-12` 17/17, `body-11` 26/26).

## 2. Col sur plusieurs hôtes (mesure)
Outils : `scripts/body-13/collar-hosts.ts` (seuils de l'itération 12), `collar-calib13.ts` (profils de largeur, ancien/nouveau), `collar-rows.ts`, `collar-profile.ts`. Figure de dos, 3 px/unité, `src/verify/body-12.ts` inchangé. `marche` = plus grand saut de largeur d'une ligne à l'autre, en % de la largeur du cou (seuil 8,5 %).

| hôte | cou (h) | baby | child | adultMale | veryMuscular |
|---|---|---|---|---|---|
| 3 | 0,43 | 4,3 | 4,3 | 5,8 | 6,5 |
| 5 | 0,40 | 3,3 | 4,6 | 5,3 | 6,6 |
| 11 | 0,40 | 4,3 | 5,0 | 5,0 | 7,2 |
| 42 | 0,39 | 5,1 | 5,8 | 5,1 | 7,2 |
| **7** | **0,29–0,31** | **10,0** | **13,8** | **13,1** | **14,1** |

Pincement : 0,0–5,3 % partout (seuil 8 %).
**Constat 1 : le critère de l'itération 12 passe sur 4 hôtes sur 5 et échoue sur l'hôte 7 (cou fin), pour les 4 archétypes.**
**Constat 2 : sur l'hôte 7, la correction de l'itération 12 n'améliore rien.** Saut maximal en px/ligne, ancienne → nouvelle géométrie (`3a0bcf4` → courant) : baby 8 → 8, child 11 → 11, adultMale 8 → 11, veryMuscular 10 → 12. Sur l'hôte 3 : 10/12/16/13 → 6/6/8/9 ; sur l'hôte 11 : 15/15/15/10 → 6/7/7/10.
**Constat 3 : `veryMuscular` n'est pas discriminé** sur l'hôte 11 (7,2 % dans les deux géométries) ; amélioré sur l'hôte 3 (9,4 → 6,5 %), dégradé sur l'hôte 7 (11,8 → 14,1 %).
**Cause probable (non démontrée)** : sur l'hôte 7, la largeur croît de 94 à 118 px sur 30 lignes puis de 118 à 205 px sur 15 lignes à partir de la rangée de la clé `base` (`collar-rows.ts 7 baby`) : le saut est la pente de la clé `acr`/`yk` du tronc, pas la clé du cou. Un cou plus fin la rend plus visible en valeur relative.

**La normalisation par la largeur du cou est discutable** : une pente de trapèze naturelle demande plusieurs px/ligne quel que soit le cou. J'ai essayé « pic / pente locale (médiane de la zone de croissance) » : bruité par la quantification à 1 px (rapports de 1,6 à 8 sans structure). **Non retenu, aucun seuil changé.**

## 3. Négatif sur la VRAIE géométrie (traité)
`backFigure(..., { baseHalfScale })` réduit la demi-largeur de base du cou de l'ancre : le tronc réel reste, le cou devient un « crayon ». Mesure (hôte 11) : adultMale × 0,75 → 9,5 % (échec), × 0,6 → 10,2 % (échec) ; baby × 0,75 → 7,7 % (passe : limite de sensibilité), × 0,6 → 9,5 % (échec). Test : `tests/body-13.test.ts`.
**Limite visuelle (planche `03`)** : le cou-crayon × 0,6 se distingue à peine à l'œil du cas normal, et l'hôte 7 (13,1 %) paraît naturel. Le critère de marche signale donc des écarts **peu visibles** : sa valeur de preuve visuelle est faible tant qu'aucune référence n'établit quelle marche se voit.

## 4. Fentes du deltoïde de `veryMuscular` : cause localisée, NON corrigée
Outils : `scripts/body-13/zoom-shot-diag.ts` (variables `DROP`, `KEEP`, `REACH`, `AO`, `GROOVE`), `scripts/artefacts-body-13.sh`. Planches `01`, `02a`, `02b`.
- **Ce sont des ombres portées.** Avec la portée d'ombre à 0,001 le rendu ne contient plus de pixel sombre dans la zone (`REACH`). L'occlusion ambiante (`AO=0`) et les rainures (`GROOVE=0`) ne changent presque rien (3,27 → 3,15 / 3,18 % de pixels sombres).
- **Qui les crée.** Fente côté dos : disparaît sans le long triceps (367 → 0 px sombres dans la zone de la fente, seuil de luminance 95) ou sans la masse du deltoïde (367 → 2 px). Fente côté face : disparaît sans le long biceps. Sans effet : enveloppes `deltoid-wrap`, sillons, biceps court, triceps latéral/médial, brachial, trapèze, clavicule, omoplate.
- **Ce n'est pas la queue du deltoïde seule.** Réduire largeur, épaisseur ou décalage de la queue (`s ≥ 0,33`) ramène la fente gauche de 649 à 295–360 px (seuil de luminance 110) sans la supprimer.
- **Rôle des pointes hautes des chefs longs.** Les muscles `biceps.long`/`triceps.long` (`limb.ts`) partent à `t0` = 0,15/0,10 de l'humérus avec un rayon de 0,575 rU (veryMuscular, m = 1,15) ; leur pointe sort de sous le bord du deltoïde. Ombre totale de la zone du bras (px, 600 px de large) selon le décalage de départ (`limb-t0-experiment.patch`) : 0 → 2674 ; +0,03 → 2247 ; +0,06 → 1887 ; +0,1 → 1462 ; +0,2 → 532 ; +0,3 → 170.
- **Pourquoi ce n'est pas commité.** À +0,2 les fentes de profil disparaissent, mais de face le biceps devient un ovoïde détaché collé sur le bras (planche `02b`) : un défaut en remplace un autre. À +0,1 il reste la moitié de l'ombre.

## 5. Tests
`tests/body-13.test.ts` : 3 tests + 1 `it.fails`, ≈ 83 s (négatif réel ; hôtes 3 et 42, baby et adultMale ; hôte 7 enregistré comme limite connue : `it.fails` passe tant que le défaut existe et DOIT être converti en `it` quand il sera corrigé).
`tests/body-12.test.ts` 17/17 et `tests/body-11.test.ts` 26/26 après la modification de `figure-back.ts`. `tsc --noEmit` : aucune erreur dans les fichiers de l'itération (7 lignes d'erreurs ailleurs, non examinées).
**Non exécuté** : le reste de la suite du dépôt.

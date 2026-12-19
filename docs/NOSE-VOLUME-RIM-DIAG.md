# Nez volumétrique : diagnostic du rebord alaire rétracté (`volume.alarRim`, 18 déc., 3e passe)

Suite de `NOSE-VOLUME-ASYMMETRY.md` (reste : « contour en dents de scie de `alarRim` à +1 (bifide) »).
**Suite (19 déc.)** : un plafond de la remontée du rebord a été gardé, voir `NOSE-VOLUME-RIM-CAP.md` ; les « restes » ci-dessous y sont mis à jour.
**Cette passe diagnostique et n'a corrigé rien** : aucun code de `src/` n'a changé (identique à `b734875`). Un correctif n'a été gardé que s'il corrigeait, preuve à l'appui ; aucun n'y est parvenu.
Preuves : `artefacts/nez-volume-rim-diagnostic/` (planches, `mesures.txt`, `coupe-z050.txt`). Script : `scripts/nose-volume/rim-vues.ts`.

## Ce qui est établi
- **Le défaut est réel et se voit** : bifide, graine 102, à +1 (`bifide-0-et-plus1.png`, ligne du bas). De face éclairé, une couronne de pointes fines apparaît au-dessus de la narine droite ; à 30° les formes sont déchiquetées ; de dessous une bande de ton court le long du flanc droit.
- **Ce n'est pas le mailleur** : une seule composante, tous les sommets à moins de 0,00066 U du champ (`mesures.txt` §1).
- **Ce n'est pas la lumière** : 5,2 % de pixels changés éclairé, 5,8 % non éclairé (`bifide-diff-*.png`, en rouge).
- **Où ça change** : uniquement dans la base de l'aile du côté réglé (y de 0,72 à 0,76), 4 803 voxels retirés pour 116 ajoutés. Les pixels changés plus haut à l'écran (taches rouges sur le flanc) sont des surfaces découvertes par ce retrait, pas de la matière ajoutée.
- **Cause lue sur la coupe** (`coupe-z050.txt`) : à +1 l'arc relève le plan de base de plus d'une hauteur d'aile (rapport 1,2 à 1,9 selon la famille) et le creux de la narine monte avec lui. Il ne reste de l'aile qu'une paroi externe de quelques voxels et une lamelle contre la columelle. À la résolution du maillage (0,0019 U) ces parois fines donnent probablement les bords en escalier que le style cel durcit en pointes (lecture de la coupe et des rendus, non isolée par une ablation du style).
- **Le défaut n'est pas propre au bifide** : tombant et retroussé à +1 présentent des formes déchiquetées à 30° (`familles-plus1-gain-2-3-actuel.png`) ; droit paraît propre sur les trois vues (un seul nez regardé).

## Essais, tous négatifs
| Essai | Résultat | Décision |
|---|---|---|
| Adoucir le raccord de la coupe (+0,006 à +0,02) | moins de voxels fins, mais la couronne reste visible à 0,012 (`essai-raccord-0-012-*.png`) | non gardé |
| Faire suivre à l'aile le surplus de rétraction (déformation de domaine) | **plus** de parties fines (3 373 / 3 135 contre 2 879 / 2 508) | non gardé |
| Baisser `RIM_GAIN` de 2,3 à 1,2 | bifide : couronne nettement réduite ; tombant : un peu mieux ; **retroussé : inchangé** ; l'effet du levier tombe de 11,0 % à 5,9 % du volume alaire | non gardé : correctif partiel qui affaiblit déjà un levier discret |

Le gain 1,2 est la seule piste qui améliore une famille ; elle n'est pas validée sur les 14, et son coût (effet divisé par deux) n'est pas arbitré. À toi de dire si un levier moins fort mais plus propre est préférable.

## Correction d'une mesure antérieure
`NOSE-VOLUME-ASYMMETRY.md` écrit « silhouette 0,00 % ». `silhouetteDiff` compare les pixels de fond blanc de **la tête entière** : un levier qui reste à l'intérieur du visage y est trivialement à 0. **Cette colonne ne prouvait rien** sur le contour du nez. Ici, le contour du nez change bel et bien à +1 (pointe visible en haut à droite, `bifide-diff-non-eclaire.png`).

## Mesure écartée
La part de voxels qui disparaissent à l'ouverture 3D (cube de 3 voxels) compte aussi les arêtes vives de la coupe : elle monte à −1 comme à +1 et ne sépare pas la couronne d'un bord net. Elle n'est **pas** un critère de réussite et n'a pas été conservée comme règle de `src/verify`. Un critère utile reste à construire : épaisseur minimale de paroi autour de la narine, mesurée sur le champ, avec seuil justifié.

## Défauts rencontrés, indépendants du levier (présents à `alarRim = 0`, `familles-0-reference.png`)
- **Tache blanche dans l'aile du tombant à 30°** : le fond blanc se voit à travers le nez. Non étudié, à traiter comme un trou du rendu.
- **Pointe sombre en haut à droite du retroussé à 30°**. Origine non établie.
- Les rendus du nez sont, en gros plan, des masses d'ombre à bandes irrégulières : ce n'est pas encore un nez convaincant en soi (déjà noté le 18 déc.).

## Restes (par composant)
- `alarRim` : paroi minimale autour de la narine (critère + correctif) ; arbitrage gain / propreté ; validation sur les 14 familles et sur −1 comme +1.
- Rendu : tache blanche du tombant, pointe du retroussé.
- Mesure : remplacer la colonne « silhouette » des preuves du nez par une comparaison de contour propre au nez (masque du nez, pas du fond blanc de la tête).
- Non touchés dans cette passe : peaux foncées, style `soft`, familles proches de face, 48 identités, planches de référence, 7 % de rejets `verifyFace`.
- Tests : non relancés (aucun code modifié).

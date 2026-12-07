# BODY-JUNCTIONS-22 — cheveux blancs, nuque cachée, clavicule visible de dos

Suite de `BODY-JUNCTIONS-21.md`. Reste à faire : `BODY-JUNCTIONS-22-REMAINING.md`. Preuves : `artefacts/body-22/` (planches 01 à 03, mesures dans `mesures/*.jsonl`, rendus bruts dans `brut/`). Tests : `tests/body-22.test.ts`.

## 1. Cheveux blancs en bloc rectangulaire (180°) — corrigé

**Cause** (sonde `scripts/body-22/class-probe.ts`, femme de 70 ans, hôte 11) : `classifyHead` rangeait en PEAU tout pixel à ΔE76 < 25 de la peau de l'hôte. Les gris clairs des cheveux blancs ont le L\* d'une peau ombrée mais aucune teinte : 51 806 des 52 330 pixels « peau » de la couche tête (24 770 sur 24 917 à la première mesure, avant correction du masque) avaient une chroma inférieure à la moitié de celle de la peau ; avec a\*/b\* à 9 : 0 sur 524 (`mesures/class-probe-h11-f70.txt`). La masse sombre (cheveux) ne comptait que les ombres, le masque de nuque coupait le reste en rectangles et les oreilles restaient détachées.

**Correction** : `HEAD_SKIN_AB_TOL = 9` (`src/body/head-mask.ts`) — un pixel n'est PEAU que si |Δa\*| et |Δb\*| à la peau de l'hôte sont aussi sous 9 (même tolérance que `NAPE_AB_TOL`, itération 21). Paramètre `skinAB` de `classifyHead` : `undefined` = règle d'origine. `backFigure` l'active par défaut ; `headSkinAB: false` redonne l'ancienne règle (négatif réel par paramètre).

**Preuve** : planche `01`, ligne 1 (hôte 11) : cheveux complets, contour, oreilles rattachées. Test : part de pixels « peau » de chroma < 50 % de celle de la peau = > 90 % avant, < 10 % après.

**Limite de la preuve** : seul l'hôte 11 montre un changement. L'hôte 3 (cheveux en cellules, bas coupé à l'horizontale) et l'hôte 42 (tête sans cheveux visible) sont **identiques avant et après** : pas de régression, mais pas de preuve non plus. Un seul lacet (180°), une seule couleur de cheveux (blanc).

## 2. Corps trop clair quand les cheveux cachent la nuque — corrigé

**Cause** : sous 100 px de peau de nuque visibles, la cible du gain de couture retombait sur la couleur de base de l'hôte (hôte 11 : 176, 159, 128), plus claire que la peau ombrée de la tête rendue (160, 129, 102).

**Correction** (`scripts/lib/figure-back.ts`) : quand la nuque rendue est insuffisante, la cible est échantillonnée sur **la même tête sans cheveux ni pilosité** (`baldHeadMarkup`, construite à la demande). `BackFigure.napeSource` (`head` | `bald` | `host` | `none`) et `napeTarget` exposent l'origine. `napeFromBald: false` redonne l'ancien repli ; `'force'` impose la référence chauve même nuque visible (validation).

**Mesures** (`mesures/hidden-nape-*.jsonl`, `speck-*.jsonl` écartés) :
- Hôte 11, femme de 70 ans : corps (176, 159, 128) → (159, 128, 101). Vraie nuque de l'homme de 70 ans : (160, 129, 102).
- Homme de 70 ans, nuque visible : référence chauve imposée = même corps que la vraie nuque (159, 128, 102), ΔE ≤ 1 (test).
- Hôte 3, 180°, 13 archétypes : tous mesurables (avant : non concluants 13 sur 13), ΔE76 ≤ 1,23, contrôle écarté ≤ 0,97. Les 90 px de nuque visibles sous les cheveux valent (153, 84, 70), égaux à la référence chauve.
- Hôte 7, `child` : corps (217, 214, 204), quasi blanc, → (197, 174, 163), ton de peau.

**Mesure** : `backTint` appliquait aussi le critère ΔE seul aux cheveux (les cheveux blancs comptaient comme peau) : corrigé (a\*, b\* à 9). Si la nuque rendue est insuffisante et la source est `bald`, la référence de comparaison est `napeTarget` (`hiddenNapeRef: true`). Le contrôle écarté (bande basse) reste indépendant de la cible.

**Preuve** : planche `02` — hôte 11 femme de 30 ans (cheveux longs), hôte 3 `adultMale` et `child`. Différence nette sur l'hôte 11, plus discrète sur l'hôte 3 (≈ 15 points de R, 19 de G).

## 3. Détecteur d'éclats d'épaule remplacé par le G-buffer

**Constat** : le détecteur de l'itération 21 (`shoulderSpecks`, luminance ≥ 170) était calé sur l'ancien corps quasi blanc de l'hôte 7. Avec la teinte réelle (luminance ≈ 178) il signalait un reflet de 16 px (test `child` : échec) ; et il était **aveugle sur les hôtes 3 et 11** (luminance < 170) : le « 0 éclat » annoncé pour eux en itération 21 ne prouvait rien.

**Essais écartés** (mesures conservées, code retiré) : seuil relatif 0,8 × médiane (faux positifs à l'hôte 11 : plages éclairées séparées par un pli d'ombre) ; critère d'anneau sombre (vrais éclats 0,12–0,45 contre faux 0 à 0,45, recouvrement à 0,75).

**Retenu** : `src/verify/body-22.ts`, `clavicleExposure` — pixels du G-buffer dont le volume visible est `clavicle.L` / `clavicle.R` (1400 px de haut), seuil 50 px, indépendant de la couleur. Enfants, défaut : ≤ 15 px (hôtes 3, 7, 11) ; ancienne portée 0,38 : 96 à 312 px. `tests/body-21.test.ts` utilise ce critère pour `toddler` et `child` ; `shoulderSpecks` reste en place et son test « limite documentée » (`teenMale` hôte 7) aussi.

## 4. Nouveau défaut mesuré : bouts de clavicule qui dépassent (adultes)

Hôte 7, défaut : `thin` 74/74 px, `obese` 181/172, `elderMale` 63/62, `elderFemale` 62/59 ; 0 pour `baby`, `teen*`, `adult*`, `muscular`, `veryMuscular` (`mesures/clavicle-h7.jsonl`). Visible comme un nub blanc au contour de l'épaule (planche `03`). Paramètre `torso.clavicleTipAdult` (défaut **0,38**, rendu inchangé) : à 0,22, `thin` 27/25, `obese` 66/49, `elderMale` 22/22, `elderFemale` 16/16 — réduit, n'annule pas. Défaut non corrigé (voir REMAINING).

## Tests et régression
Verts : `body-22` (4), `body-21` (16, test enfants réécrit), `body-20`, `body-19` (témoin « non concluant » conservé via `napeFromBald: false`), `body-18`, `body-17`, `body-16`, `body-15`, `body-14`, `figure-layers` (empreintes inchangées).
`body-13` : 2 échecs (cou-crayon 0,063 > 0,085 ; `baby` hôte 3 au col), **identiques sur le code d'origine** (vérifié par `git stash`) : non dus à l'itération 22, non corrigés.
Non menés à terme : `body-12` (dépasse 300 s en une commande), `body-11` ; non relancés : `body-10`, `body-back`, `body-pixel`, `body-profile`, `body-shoulder`, le reste de la suite.

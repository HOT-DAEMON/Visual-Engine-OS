# Nez volumétrique : plafond de la remontée du rebord alaire (`volume.alarRim`, 19 déc.)

Suite de `NOSE-VOLUME-RIM-DIAG.md` (cause lue, trois essais négatifs, critère d'épaisseur à construire).
Preuves : `artefacts/nez-volume-rim-plafond/` (planches avant / après, têtes entières, mesures `.txt`). Script : `scripts/nose-volume/rim-plafond.ts`. Test : `tests/nose-volume-rim-cap.test.ts`.

## Ce qui a changé dans le moteur
Un seul changement, dans `src/head-turntable/nose-volume/sdf.ts` : la constante `RIM_LIFT_MAX = 0,8`. La remontée du plan de base au-dessus d'une narine (arc + rétraction) ne dépasse plus 0,8 fois la demi-hauteur de l'aile (`alae[côté].ey`) ; le centre de l'aile est à 0,92.
- Le plafond ne borne que la part de **rétraction** (`RIM_GAIN × alarRim`). L'arc de base et l'asymétrie ne sont pas touchés : à `alarRim = 0` le maillage est **identique** à avant (empreinte des sommets comparée sur `droit` et sur `charnu` avec `arch` et `asymmetry` à 1 ; `bifide` et `tombant` à +1 changent, comme voulu).
- Pour cela `archAt` est déclaré après le calcul des ailes (il lit leur hauteur). Aucune autre fonction n'a bougé.

## Pourquoi pas un critère d'épaisseur de paroi
Deux mesures ont été essayées avant de toucher au moteur ; aucune ne sépare le défaut.
- **`vol.nose.nostril-wall` existe déjà** (`cavity.ts`, seuil `WALL` = 0,0018 U). Sondée à 0,3 de la profondeur, la paroi autour de la cavité **s'épaissit** à ±1 (droit, côté droit : 3,3 → 5,7 ×10⁻³ U) : la cavité monte avec le plan, la paroi du pourtour ne fond pas. Au fond (1,0) elle est proche du seuil dès `alarRim = 0` (1,8 à 2,6 ×10⁻³ U sur plusieurs familles) : c'est le réglage de `fitNostrils`, pas le levier. Sondée à 0 elle est négative (on est sur la peau) : sans sens.
- **Épaisseur le long de la normale** (rayon vers l'intérieur depuis chaque sommet de la zone alaire, part de sommets à moins de 0,006 U) : signal faible et incohérent. Bifide côté droit : 0,0 % à 0 contre 1,9 % à +1 sans plafond, mais 2,1 % avec le plafond 0,8 alors que la couronne a disparu des rendus ; tombant : 0,3 % (0,8) contre 1,9 % (1,0) ; retroussé : 1,7 % (0,8) contre 1,1 % (1,0). Une mesure qui ne suit pas ce que l'œil voit n'est pas une règle : **non gardée dans `src/verify`**.
Le critère de réussite est donc visuel (planches) plus les règles existantes et la montée de la narine, mesurée sur le champ.

## Essais de plafond (sur 4 familles, +1, côté droit, part de sommets minces < 0,006 U)
| Plafond | bifide | retroussé | tombant |
|---|---|---|---|
| aucun | 1,9 % | non mesuré | non mesuré |
| 1,0 | 2,2 % | 1,1 % | 1,9 % |
| 0,8 | 2,1 % | 1,7 % | 0,3 % |
| 0,6 | 0,5 % | 1,8 % | 0,4 % |
Le plafond 0,6 nettoie davantage le bifide mais son effet sur le contour n'a **pas été mesuré** : le choix de 0,8 est un compromis (levier conservé, couronne retirée à l'œil), pas un optimum prouvé.

## Preuves
**Règles de vérification** (`regles-apres.txt`, `regles-style-apres.txt`) : géométrie et anatomie, 14 familles × −1 / 0 / +1, graine 102 : **aucun échec**. Style (3ᵉ couche) sur bifide, tombant, charnu × (−1, 0, +1) : aucun échec.

**Montée de la narine** (hauteur à 0 − hauteur à ±1, ÷ demi-hauteur de l'aile, côté réglé) et **effet en gros plan** (part de pixels changés entre −1 et +1, tangage 25°, 300 × 260) :
| Famille | Montée à −1 (avant → après) | Montée à +1 (avant → après) | Effet en gros plan (après) |
|---|---|---|---|
| droit | 0,35 → 0,22 | 0,31 → 0,20 | 1,68 % |
| grec | 0,31 → 0,20 | 0,30 → 0,21 | 1,74 % |
| aquilin | 0,33 → 0,23 | 0,30 → 0,22 | 1,73 % |
| busque | 0,35 → 0,22 | 0,31 → 0,21 | 1,71 % |
| retrousse | 0,11 → 0,08 | 0,08 → 0,09 | 1,62 % |
| ensellure | 0,36 → 0,27 | 0,29 → 0,21 | 2,00 % |
| bouton | 0,12 → 0,10 | 0,10 → 0,11 | 1,36 % |
| epate | 0,45 → 0,24 | 0,29 → 0,20 | 1,91 % |
| charnu | 0,36 → 0,30 | 0,50 → 0,41 | 2,99 % |
| fin | 0,25 → 0,14 | 0,23 → 0,15 | 1,51 % |
| tombant | 0,31 → 0,13 | 0,30 → 0,17 | 1,21 % |
| bifide | 0,41 → 0,27 | 0,38 → 0,27 | 2,49 % |
| devie | 0,30 → 0,18 | 0,27 → 0,18 | 1,65 % |
| cabosse | 0,31 → 0,22 | 0,26 → 0,20 | 1,71 % |

La montée perd environ un tiers (0,30–0,35 → 0,20–0,22 sur les familles courantes) ; l'effet en gros plan passe de 2,4–3,5 % (`NOSE-VOLUME-ASYMMETRY.md`) à 1,2–3,0 %. Il reste au-dessus de 1 % partout ; tombant (1,21 %) et bouton (1,36 %) sont les plus faibles.

**Rendus** (`plus1-avant.png` / `plus1-apres.png`, 7 familles × face éclairé, 30° éclairé, dessous sans lumière ; `moins1-*.png`, 3 familles ; `tete-plus1-*.png`, têtes entières) :
- **Nettoyé** : la couronne de pointes du bifide au-dessus de la narine droite ; l'encoche du rebord droit du tombant ; la tache déchiquetée du charnu à 30°. Le rebord rétracté se lit encore (arche relevée du charnu de face).
- **Inchangé** : retroussé, droit, fin, devie (le rebord n'atteignait pas le plafond).
- **Tête entière** : différence à peine perceptible, comme pour les autres leviers fins du nez.
- **À −1** (bifide, devie, epate) : rebord relevé plus propre ; la narine d'epate est plus ouverte qu'avant.

**Contour du nez** (`contour-plafond.txt`, premier essai du plafond, non rejoué avec la forme finale) : de dessous, le contour de `tombant` à +1 passe de 15,2 % à 0,0 %, celui de `charnu` à +1 de 3,9 % à 0,0 % ; `retrousse` à −1 de 19,7 % à 8,2 %. Le plafond a donc **un coût** : sur ces cas le levier ne change plus la silhouette vue de dessous.

**Tests** : `nose-volume-rim-cap.test.ts` (7 tests : montée entre 0,05 et une borne par famille, aucune règle bloquante, effet > 1 % sur tombant) échoue sur la révision précédente (montée 0,375 / 0,303 / 0,499 pour bornes 0,3 / 0,2 / 0,45) et passe ici. `nose-volume.test.ts` (28 tests, lancé par morceaux) et `nose-volume-light.test.ts` (25 tests) passent.

## À arbitrer
Levier plus propre mais plus faible (plafond 0,8), ou levier plus fort mais encore déchiqueté sur bifide, tombant et charnu (plafond 1,0, ou retrait du plafond). Un plafond par famille n'a pas été essayé.

## Restes (par composant)
- `alarRim` : contour de dessous à rejouer avec la forme finale ; mesure à −1 sur les 14 familles ; pas de critère d'épaisseur utilisable (voir plus haut) ; plafond propre à chaque famille non essayé.
- Rendu : pointe sombre du retroussé à 30° et tache blanche du tombant (indépendantes du rebord, voir `NOSE-VOLUME-RENDER.md`).
- Tests : les 8 fichiers voisins du nez volumétrique n'ont pas été rejoués (le volume est opt-in : ils ne l'utilisent pas).
- Non touchés : peaux foncées, style `soft`, familles proches de face, 48 identités, planches de référence, 7 % de rejets `verifyFace`, campagnes `wide` / `extreme` avec ±1.

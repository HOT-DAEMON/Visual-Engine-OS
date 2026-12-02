# Itération 16 — ce qui reste

Part de `BODY-JUNCTIONS-16.md`. Suite : `BODY-JUNCTIONS-17-REMAINING.md` (alignement oreille / épaule, axe du cou et haut du cou sur 13 archétypes traités ou précisés ; teinte hors face, `baby`/`child` non traités). Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-16/`.

## Rien n'est actif par défaut
- `skinAnchor`, `torso.neckLean` et `neckRaiseFor` sont des options : aucun chemin de `src` ne les choisit (seul `scripts/lib/figure-back.ts` les utilise). Les activer par défaut changerait les empreintes et rendus existants ; non fait, non testé.
- `skinAnchor` ne s'applique qu'au chemin avec modèle de lumière (celui de `figure-back` et de `litFigure`) ; `lightModel: null` et l'albédo propre à `litFigure` ne sont pas touchés.

## Teinte
- Mesurée de face seulement, fenêtres fixes (visage entre sourcils et nez, corps sous le menton). Les vues de profil et de trois quarts ne sont pas mesurées en teinte.
- Seul le niveau d'une surface de face est recalé. Les zones d'ombre du corps (rouge sombre aux bords des bras, planche `01`) n'ont pas été comparées à une référence ; la tête reste cel à deux tons contre un corps ombré (style).
- Hôte 7 (très clair) : écart de départ 3,97, marge de `SKIN_TINT_DE_MAX = 3` mince. Hôtes féminins et âgés : non balayés ; archétypes mesurés sur l'hôte 11 seul.

## Haut du cou et axe
- Mesuré sur `adultMale`, hôtes 3 et 11, à 0°, 45°, 90°, 135° (et 20°, 160° pour `raise` seul). Les 12 autres archétypes ne sont pas mesurés sur le haut plat ; seuls six sont vus de profil (planche `05`, aucune mesure).
- Marges minces : 5 px contre un seuil de 8 (hôte 3, 90°, configuration finale). `NECK_TOP_RUN_MAX` est posé entre des populations de 3 hôtes et angles ; à rediscuter avec plus de cas.
- **Axe du cou** : la cible z = 0 suppose que le bloc de cou de la tête 3D est centré sur son pivot (d'après `head-back.ts`) ; je n'ai pas mesuré la géométrie de la tête 3D pour le confirmer. La pente obtenue (haut jusqu'à 0,06 h vers l'avant) n'a aucune référence anatomique mesurée.
- **Alignement oreille / épaule** : sur `adultMale` l'articulation de l'épaule est à ≈ 47 unités (≈ 0,12 h) devant le pivot de la tête en profil ; non traité, non évalué (pas de référence).
- Cyphose du sujet âgé (tête en avant) non modélisée : `elderMale` finit presque vertical (−0,003 h).
- Aucun critère géométrique de l'abat-jour ; `exposed` (nombre de pixels de bord) ne juge pas.
- Cou en vue de dos : `neckLean` non rendu ni vérifié de dos (la coupe nucale utilise `raise` 0,12 ; seul l'axe en profondeur change).

## Limites visibles dans les planches
- **`baby` et `child`** : une marche à l'arrière de la base du cou subsiste, avec ou sans `neckLean` (planche `06`) ; c'est le défaut de col déjà listé en itération 14. Le cou de `baby` paraît long et tubulaire.
- Petite protubérance à l'arrière du cou (repère de C7) visible de profil sur plusieurs archétypes : non examinée.

## Inchangé depuis l'itération 15
Col de dos de l'hôte 7 (`teenMale`, `obese`, `baby`, `child`, `teenFemale`) et marge de 0,2 point de `adultMale` ; facteurs du cou d'enfant sans référence ; mains ; style cel de la tête de dos ; bande ±12° de `baby` ; deltoïde de `veryMuscular` ; relief du dos ; critère jambes ; empreintes.

## Non exécuté
Le reste de la suite du dépôt (seuls les fichiers listés dans `BODY-JUNCTIONS-16.md` §7 ont été lancés) ; les 6 erreurs `tsc` préexistantes (`artefacts-figure-perf.ts`, `body-refs/hand-shot.ts`, `hair-grammar/artefacts-pass13.ts`) ne sont pas corrigées.

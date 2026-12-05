# BODY-JUNCTIONS-19 — reste à faire

Voir `BODY-JUNCTIONS-19.md` pour ce qui a été fait. Les points ci-dessous ne sont **pas** traités ; les défauts visibles sont ceux relevés sur les planches de `artefacts/body-19/`.

## État après l'itération 20

Voir `BODY-JUNCTIONS-20.md`. Défauts 1, 2, 3 et 5 de la liste ci-dessous : traités à l'itération 20 (tête entière, nuque, pointe de contour, `neckTopFlat` automatique) avec preuves dans `artefacts/body-20/`, mais des défauts résiduels subsistent : `BODY-JUNCTIONS-20-REMAINING.md`. Défaut 4 (marche de `baby` / `child`) et toutes les mesures manquantes : NON traités, inchangés.

## Défauts visibles non corrigés (état à l'itération 19)

1. **Tête coupée à l'horizontale à 135°** (planche 05b, `adultMale`, hôte 3) : le découpage de nuque de `backFigure` (conçu pour la vue de dos) tranche le bas de la tête. À 45° et 90° il tranche le bas du visage, d'où `noHeadNeck` et `noClip` dans toutes les mesures de profil. Aucun critère d'image ne détecte une tête tranchée.
2. **Contour noir en U / rectangle sous la tête de dos** (planches 01 et 05b, 180°) : le contour du cou de la tête 3D apparaît comme un collier sombre. Non traité.
3. **Trait noir parasite sous l'oreille à 90°** (planches 02 et 04) : présent avec les deux ancrages et les deux orientations. Cause non cherchée.
4. **Marche à l'arrière de la base du cou de `baby` et `child`** (visible à l'image) : deux mesures de contour ne séparent pas `baby` des adultes (angle de virage maximal 36,6° contre 35,1 à 41,9° ; plus longue suite de rangées quasi horizontales : 10 rangées pour `baby` et `teenMale`, 4 à 5 pour `toddler`, `child`, `adultMale`, `elderMale`). Elle est peut-être de proportion (cou trop fin ou long) plutôt que de contour. `scripts/body-19/back-step-probe.ts`.
5. **Défaut de `neckTopFlat` = 0 par défaut** : la bande d'intérieur du cou apparaît dès qu'on rend à 135° ou de dos sans l'option. À décider : passer le défaut à 1 (casse l'identité octet à octet des rendus des itérations 16 à 18).

## Mesures manquantes ou non concluantes

- **Teinte** : 135° non concluant pour l'hôte 3 (`baby`, `child`, `teenFemale`) ; de dos et à 135° seulement 6 archétypes sur 13 ; hôte 42 non mesuré ; 90° : contrôle au-dessus de 3 pour les 13 archétypes de l'hôte 3 (cause supposée, non vérifiée) ; 45° : contrôle au-dessus de 3 pour `muscular` et `veryMuscular` (hôte 3).
- **Orientation sur l'image** : seulement `adultMale`, hôtes 3, 11, 42 ; marge de 0,014 h à 45° (sclérotique, hôte 3) ; non concluant à 135° pour l'hôte 42 ; une tête chauve ou coiffée en arrière peut fausser la peau.
- **Alignement tête / cou** : plage naturelle mesurée sur l'hôte 3 (13 archétypes) et sur `adultMale`, `child` des hôtes 11 et 42 ; une tête avancée de 0,1 h sans le cou passe ; profil seulement.
- **Écart oreille – acromion sur l'image** : atteint par construction, jamais lu sur l'image à `neckAdvance` > 0.
- **Pente du premier anneau du cou** (3,8°) et décalage de 19 px du mur arrière : non réconciliés.
- **Continuité tête – cou – épaule** : seul l'alignement de profil (menton – gorge) est mesuré. Rien pour 45°, 135°, de dos, ni pour la jonction cou – épaule.

## Hôtes

- **Visages féminins ou âgés** : le générateur (`generateRandomFace`) n'a pas d'option de sexe ou d'âge, seulement `withAgeNeck` (cou raccourci). Impossible de les produire de façon vérifiable sans support du générateur.
- **Marge de l'hôte 7** : non traitée.

## Couches de vérification

- **Anatomie** : aucun critère nouveau (proportions du cou, angle cervico-mentonnier, longueur du cou par âge).
- **Style** : seulement la teinte. Rien sur le trait, le style du corps contre celui de la tête (corps volumétrique avec muscles, tête à aplats et contours noirs), ni sur la lisibilité.

## Processus

- Rien n'est poussé sur GitHub au moment de la rédaction ; la suite de tests complète (`npm test`) n'a pas été lancée, seulement les fichiers `body-16` à `body-19`.
- `tsc` : 7 erreurs préexistantes (`artefacts-eyes-pass26`, `artefacts-figure-perf`, `hand-shot`, `artefacts-pass13`), aucune nouvelle à la dernière vérification.

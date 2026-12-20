# Yeux — passe 48 (2026-12-20) : bord supérieur pointu, iris-fleur, trame de points, yeux des têtes en rotation

Consigne : continuer les restes de `EYES-REMAINING.md` : paupières « trop géométriques », caroncule « dégagée de l'enveloppe », nouvelles références (`references/eyes`, 46 images) à exploiter sans créer un moteur par référence, nouvelles iris branchées au pipeline de la tête entière, couche de vérification géométrique / anatomique / de style.
Aucun nouveau moteur : tout passe par le moteur d'yeux existant. Preuves : `artefacts/eyes-pass48/`, script `scripts/artefacts-eyes-pass48.ts`, tests `tests/eye-pass48.test.ts`.

## 1. Bord supérieur de la paupière (`lids.edge.innerClear`, `lids.edge.tarsalPeak`)
- **Constat** (rendu de la passe 47) : le trait supérieur est un ruban d'épaisseur uniforme qui finit en capuchon arrondi sur le canthus interne et recouvre la caroncule.
- `innerClear` (0 = historique, 1 = pointe à 10 % de l'épaisseur au canthus, pleine épaisseur dès 38 % de la longueur ; le bout est coupé de 6 % de la longueur à 1). Le trait ne recouvre plus la caroncule.
- `tarsalPeak` (0 = historique, 1 = +50 % d'épaisseur, gaussienne centrée à 64 %, largeur 0,22) : le tarse n'a pas la même épaisseur partout.
- Source unique : `upperProfile48` / `upperEdgeWidth` / `upperRibbonOutline` (`render/eye/lid-edge-render.ts`), lus par le rendu, le halo du bord estompé, la vérification et le peintre des têtes en rotation. Valeurs par défaut : SVG identique à l'ancien (test).
- **Tirage** (`eye-lid-detail.ts`, tirages ajoutés en dernier) : `innerClear` 0,55–1 (seulement si une caroncule ou une plica existe), `tarsalPeak` 0,3–0,85. Seuil de taille propre `LID_EDGE_SHAPE_PX` = 60 px (ce sont des formes de paupière, pas des microdétails : les 140 px de `LID_DETAIL_FINE_PX` les éteignaient sur une tête entière). Élagage par la vérification (`inner-clear-visible`, `inner-clear-has-target`, `tarsal-peak-visible`).

## 2. Iris-fleur (`iris.detail.flower`) — réfs 30, 33, 34
5 pétales (3 à 9) naissant au bord de la pupille (`innerRho` remonté à ce bord, suit la pupille via `followIris`), jusqu'à `reach`. Couches : fond sombre entre les pétales (`gap`) → pétales dégradés base teintée / bout éclairci → liseré (`rim`) → nervure (`vein`) → étamines (`stamens`) → cœur (`core`, visible quand la pupille est petite ou masquée). `notch` : encoche du bout (cerisier, réf. 33), `width` > 1 : pétales qui se recouvrent, `twist`, `irregularity` (graine dédiée). Profil `petalBulge` : base 34 %, maximum vers 55 %.
Le dégradé est circulaire (l'attribut `gradientTransform` n'est pas dans la liste blanche SVG) : léger écart avec l'ellipse d'un iris d'aspect ≠ 1.

## 3. Trame de points (`iris.detail.halftone`) — réf. 44
Réseau carré (`pitch`, `angle`) de points ou de losanges, de rayon `size` × pas du côté où pointe `axisDeg`, réduit de `falloff` du côté opposé (écran de trame de manga). Un seul tracé SVG. `halftoneCovers` donne la couverture par pixel avec le même réseau (accord ≥ 97 % avec `halftoneDots`, test).

## 4. Variation (mode `rich`, `eye-iris-variation48.ts`, flux `seed ^ 0x48b10061`, appelé en dernier)
≈ 26 % des yeux : trame 14 %, fleur 12 %. Jamais sur un œil `flat`, ni avec une constellation, ni si une étoile centrée noie la pupille ; la fleur exige une pupille ronde qu'elle réduit à 0,12–0,2. Les teintes dérivent de l'iris et sont forcées à contraster (`contrastingTint`, écart de luminance ≥ 0,08). Mesure : 400 graines, 20–32 % ; 80 yeux (40 visages, preset `full`) : 4 fleurs, 10 trames.

## 5. Têtes en rotation (`HostEye.look`)
`render/head-3d-eye-look.ts` (`hostEyeLook`) ramène dans le repère unitaire de l'iris ce que le moteur dessine : pétales (mêmes contours que le rendu de face), trame, profondeur de pupille, reflets ronds ancrés à l'iris, profil du bord supérieur. `head-turntable/eye-host-look.ts` les peint par pixel (`irisAtoms`, `pupilDepthColor`, `engineHighlights`, `upperInk`). Absent (`undefined`) quand l'œil n'allume rien de tout cela : rendu historique de l'hôte octet pour octet. Limites : le côté gauche n'est pas miroité pour la fleur et l'angle de la trame ; un reflet en étoile ou ancré à la lumière garde les reflets historiques ; pas de cils ni de caroncule inclinée dans l'hôte.

## 6. Vérification
| Couche | Règle | Gravité |
|---|---|---|
| géométrie | `upper-profile-finite`, `inner-clear-never-covers-more`, `flower-finite`, `flower-inside-iris`, `halftone-inside-iris` | erreur |
| anatomie | `upper-profile-human-width` (≤ 1,6 × épaisseur), `inner-clear-thinner-than-body`, `flower-clear-of-pupil` | erreur |
| anatomie | `caruncle-exposed-by-inner-clear` (≤ 35 % recouverte) | avertissement |
| style | `inner-clear-visible`, `inner-clear-has-target`, `tarsal-peak-visible`, `iris48-contrast`, `flower-size-px`, `halftone-dots`, `halftone-dot-px` | avertissement |
Bornes interprétées (aucune référence ne les mesure).

## 7. Ce qui n'est PAS fait
- Les références 30 / 33 / 34 / 44 ont été lues à l'œil, pas mesurées pixel par pixel : valeurs de la fleur et de la trame interprétées. Références 35 à 46 (dont la boussole 41, les croissants 45) non exploitées ; pas d'atome « soleil / boussole ».
- Paupières : le profil d'épaisseur est fait ; la marge palpébrale (bande claire sous le trait) et le pli supérieur plus explicite ne le sont pas.
- Pupilles : les pupilles multiples (3 disques sur `gros-3.png`) restent des disques noirs plats, la passe 47 n'ayant rendu organiques que les pupilles simples ; à reprendre.
- Un œil de fini `flat` (encre) ne dessine volontairement aucun atome d'iris (fleur et trame comprises) : l'artefact des rotations impose `eyeFinish: 'shaded'`.
- Hôte des têtes en rotation : voir § 5 (miroir, cils, caroncule).
- Reflets variés non relus visuellement sur un large échantillon. Erreurs préexistantes de `verifyEye` (`inner-lake-inside-opening`, `outer-corner-inside-opening`, `lashes-point-away-from-eye`, `pupil-effective-in-iris`) inchangées ; empreinte `first-eye` de `engine.test.ts` en échec sur la base.
- Non rejoués : cheveux, corps, nez.

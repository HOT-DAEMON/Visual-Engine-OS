# Yeux — passe 24 : rotation, épaisseur anisotrope, bande de lumière

Suite de `EYES-PASS-23.md`. Ce qui reste, composant par composant : `EYES-REMAINING.md` (section « Passe 24 »).
Tests : `tests/eye-pass24.test.ts` (14). Artefacts : `artefacts/eyes-pass24/` (script `scripts/artefacts-eyes-pass24.ts`).

## 1. Rotation à 60° — le cas « 1 sur 20 »

**Le constat de la passe 18 était faux.** Il attribuait l'échec à un cisaillement de la sphère. Mesure sur la graine 14, œil droit, almond très haut,
lacet 60°, azimut +22° (ouverture de face 238 × 144 → 34 × 134 après rotation) :

| centre d'iris | x | dans l'ouverture dessinée |
| --- | --- | --- |
| ancien : centre de la boîte tournée + matrice locale × regard | −15,6 | **non** |
| image exacte du centre de face + regard par la sphère | −5,1 | oui |

La boîte de l'ouverture tournée est excentrée (milieu à −11 pour une image du centre à ≈ 0) : lui ajouter un décalage linéarisé est faux dès que la sphère courbe l'ouverture.

**Correction.**
- `TurnedOpening.centerAt(offset, iris?)` (`geometry/eye/turn3d.ts`) : projette sur la sphère le centre de la boîte de face décalé du regard, avec le même recentrage que l'ouverture.
- `keepInsideOpening` : le contour DESSINÉ est la cubique des six points de contrôle tournés, pas l'image exacte de l'ouverture ; près du limbe
  (60° + 22° = 82°) les deux diffèrent. Si le point projeté sort du contour, ou si moins de `IRIS_FIT_MIN_SHARE` (0,3) de l'iris reste visible, il est ramené
  vers le centroïde (dichotomie) + `KEEP_INSIDE_MARGIN` (6 %). Si même le centroïde ne montre pas assez d'iris (œil presque de profil), on prend le point du segment qui en montre le plus.
- `irisCenter(eye, g, jac, centerAt)` : 4ᵉ argument optionnel ; sans lui, comportement historique. De face : aucun changement.

**Mesure** (60 graines × 2 yeux, azimut ±22°, `artefacts/eyes-pass24/01b-rotation-chiffres.png`) :

| lacet | centre hors ouverture avant → après | échecs des 3 règles de rotation après |
| --- | --- | --- |
| 30° / 45° | 0 → 0 | 0 |
| 60° | 3 → 0 | 0 |
| 70° | 10 → 0 | 0 |

Limite : ni la projection exacte seule (elle sortait du contour dessiné à 60°) ni la matrice locale seule ne suffisaient ; le rappel est une contrainte de dessin, pas de la physique.
Conséquence à connaître : la projection exacte déplace l'iris de TOUS les yeux tournés (≈ 6 unités sur 156 à 30° pour la graine 14) ; `01-rotation-centre-iris.png` montre les trois cas.

## 2. Une seule définition (suppression de redondances)

- `pointInPolygon` (`geometry/eye/primitives.ts`) remplace trois copies identiques du lancer de rayon (`lash-clearance.ts`, `verify/eye.ts`, `anatomy/relations.ts`, qui l'exportait vers `verify/orbit.ts`).
  Le test `eye-pass24` interdit la réapparition d'une copie dans ces dossiers.
- `irisShareInOpening` : la part d'iris visible (centre + 24 points, matrice locale) est calculée au même endroit pour `verifyEye` (`iris-meets-opening`) et pour le rappel du rendu.
- Hors périmètre, non touchés : `skull.ts` / `skull-cross.ts` ont leur propre test de point dans un polygone (non-yeux, à unifier séparément).

## 3. Épaisseur anisotrope des cils et du liner

Un ruban de largeur `w` peint sur la paupière, de direction tournée `t̂`, a après la matrice locale `J` une largeur perpendiculaire `w · f` avec
**f = |adj(J) · t̂| = |det J| · |J⁻¹ t̂|** (`ribbonWidthFactor`, `turn3d.ts`). Vérifié : `diag(a,1)` → ruban vertical × a, horizontal × 1 ; identité → 1 ; 40 matrices aléatoires
comparées à la largeur mesurée d'un ruban transformé (test).

- Cils : `eyeLashSet(..., jac)` multiplie `baseWidth` par le facteur de la direction base→pointe, plancher `LASH_MIN_WIDTH` (0,3, constante partagée avec le tirage).
- Liner : `linerGeometry(..., jac)` — haut, bas, aile (`hw0 × facteur local`) et liner inférieur ; le décalage des racines de cils (`rootShift`) utilise la même épaisseur, donc les cils restent posés sur le bord du liner.
- Le rendu (`renderLidsAndFold` → `renderLiner` / `eyeLashSet`) et `verifyEye` reçoivent `turned?.jac` ; sans matrice, sorties identiques.
- Mesure : épaisseur moyenne du liner de l'œil graine 3 à 60° : réduite d'au moins 20 % (test) ; la largeur de base de chaque cil dessiné égale celle de `eyeLashSet` (test sur le SVG).
- **Effet mesuré, par composant** (25 graines × 2 yeux ; rapport épaisseur / largeur d'ouverture, relatif à de face) : liner à 60° **6,8 → 2,0** (max 3,96) ; à 45° 2,4 → 1,65.
  Cils à 60° : médiane **6,8 → 6,1 seulement** — la plupart des cils tournés sont obliques, leur largeur ne se réduit presque pas ; seuls ceux proches de la verticale s'amincissent fortement. L'effet visible est surtout celui du liner.
- Pas de règle `verifyEye` à seuil ajoutée pour cela : à 45° l'ancien (2,4) et le nouveau (≤ 2,1) ne se distinguent pas par un seuil net ; la preuve est la formule (test sur matrices aléatoires) et le SVG rendu.
- Planches : `02-cils-liner-avant-apres.png`, `03-tete-yeux-avant-apres.png`, `03b-tete-entiere-avant-apres.png`.

Non fait : le trait de paupière (`th`) et le sourcil gardent une épaisseur isotrope.

## 4. Bande de lumière lisible à l'échelle d'une tête

À taille d'une tête l'iris fait ≈ 20 px : `0,32 × valeur × rayon` tombait sous 1 px. `bandWidth` (`appearance-levers.ts`) relève la largeur à `BAND_READABLE_PX` (1,6 px),
sans dépasser la largeur de la valeur 1 (`BAND_MAX_FRACTION`, 0,32 R) ni la place entre l'iris et la pupille (`BAND_PUPIL_GAP`). Sans effet en pleine précision (`pxPerUnit = null`) ni sous `BAND_MIN_IRIS_PX` (6 px de rayon : un œil minuscule garde la largeur nominale, `band-visible` y signale toujours le paramètre orphelin — un premier essai sans ce seuil faisait échouer `eye-pass20-verify`). Rendu (`globe-inner.ts`) et `verifyEye` lisent la même largeur.

Mesure (œil de 40 px, valeur 0,1, pixels réels) : sans la bande vs avec, écart moyen par pixel touché **29 → 72** (somme RVB), 56 → 67 pixels touchés.
`04-bande-lumiere-tete.png` isole ce que la bande ajoute : avant, un anneau faible et uniforme ; après, un croissant du côté de la lumière.

**Limite honnête** : le gain est réel mais subtil dans l'image finale (la bande reste à 45 % d'opacité). Une opacité ou un contraste adaptatifs au LOD n'ont pas été essayés.

## 5. Vérification

- Géométrie, anatomie : les règles existantes (`iris-center-in-opening`, `iris-meets-opening`, `highlights-confined`, `band-visible`, `band-clear-of-pupil`) lisent maintenant les mêmes fonctions que le rendu.
- Style : pas de règle nouvelle. **Non ajoutées** : règles `verifyEye` dédiées au centre d'iris sous rotation (déjà couvert par les trois règles ci-dessus) et à l'épaisseur anisotrope (seuil non discriminant, § 3) ; couvertes par les tests.

## 6. Non traité (demandé, à faire)

- ⬜ Audit ligne à ligne des enveloppes 01 (EYE-01A→01K) et 02 (EYE-02A→02G) contre le TODO.
- ⬜ emerald (réf. 07), ice (réf. 10b), fire (réf. 10a) : voir `EYES-REMAINING.md`, passes 14–16.
- ⬜ Cornée (03C / 03E / 03G / 03H), microrelief cutané (07D).
- ⬜ Épaisseur anisotrope du trait de paupière et du sourcil.

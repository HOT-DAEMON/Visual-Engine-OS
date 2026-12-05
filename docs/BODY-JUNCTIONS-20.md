# BODY-JUNCTIONS-20 — jonction tête / cou : tête entière, nuque, style

Suite de `BODY-JUNCTIONS-19.md`. Point de départ : `BODY-JUNCTIONS-19-REMAINING.md` (bande grise du cou par défaut, tête coupée à l'horizontale à 135°, contour noir en U de dos, trait noir sous l'oreille à 90°). Reste à faire : `BODY-JUNCTIONS-20-REMAINING.md`.
Preuves : `artefacts/body-20/` (planches 01 à 08 et `mesures/`). Tests : `tests/body-20.test.ts` (17 tests).

## 1. Diagnostic (mesuré avant de corriger)

La tête 3D est une IMAGE (PNG 720×840 intégré dans le SVG), pas des tracés. Jusqu'à l'itération 19 une droite horizontale (`nuchalClipY`) la tranchait quel que soit le lacet.
- De face, 45°, 90°, 135° : la droite passe sous le nez ou par la bouche (planches 01 et 08 : bouche et menton absents).
- De dos : queue de cheveux tronquée à plat, deux triangles de peau (angles de mâchoire) bordés d'un trait sombre, arc de base des cheveux qui fait « collier » (planche 02).
- « Trait noir sous l'oreille à 90° » : pointe triangulaire du tracé de silhouette de la peau, de la couleur du CONTOUR (46, 26, 21) et non des cheveux (25, 15, 8) ; ≈ 8 × 20 px à 900 px de large (planche 04).
- Bande grise du cou : l'intérieur du tube est visible dès 92° (228 px, 1088 px à 100°, 4718 px à 180° sans `neckTopFlat`) ; avec `neckTopFlat` = 1 il vaut 0 px à 92°, 95°, 97°, 100°, 105°, 110°, 135°, 180°.

## 2. Ce qui change

**Politique de coupe** (`src/body/head-back.ts`) : `headCutFor(yaw)` = `'none'` de 0° à 150° exclu (tête entière, sans son bloc de cou `neck: false`), `'nape'` de 150° à 210° (`NAPE_CUT_FROM_BACK_DEG = 30`). Seuil choisi sur la planche de transition de l'hôte 3 (le menton de la tête 3D n'apparaît sous les cheveux qu'à partir de 150°) : non revalidé hôte par hôte.

**Masques de la couche tête** (`src/body/head-mask.ts`, fonctions pures sur tableaux typés) :
- `classifyHead` : fond / peau / « sombre » (cheveux ou contour). Avec la peau de l'hôte (ΔE76 < 25), tout ce qui n'est pas peau est cheveux ou contour, quelle que soit la couleur des cheveux. La règle d'origine (tous canaux < 90) prenait les cheveux châtains de l'hôte 7 pour de la peau : corrigé.
- `napeMask` : ouverture morphologique pour séparer les masses de cheveux des traits ; garde les cheveux sous la ligne de coupe (queue entière), retire la peau et les traits latéraux au cou, garde la nuque dans la colonne du cou.
- `baldNapeMask` (crâne sans cheveux, `BALD_CORE_FRACTION = 0,02`) : repère = bas de l'oreille (pixels sombres intérieurs, pas la silhouette), raccord crâne / cou par smoothstep, trait de contour là où il y a de la peau (planche 03, hôtes 13 et 42).
- `spurMask` : retire les pointes sombres qui pendent de plus de `tol` px sous la peau la plus basse de leur colonne, hors masses de cheveux (planche 04).
- `maskRects`, `clipPathMarkup` : masque binaire → `clipPath` SVG (rectangles fusionnés verticalement).

**`neckTopFlat` automatique** : `neckTopFlatFor(yaw)` = 0 jusqu'à 75° de la face, 1 à partir de 90°, lissé entre les deux. Une première loi (rampe 100° à 125°) laissait 371 à 1499 px visibles de 105° à 120° : abandonnée. Défaut du volume inchangé (`neckTopFlat: 0` ≡ absent).

**Contour du corps** (`bodyOutline`, défaut `BODY_OUTLINE_W` = 1,2 unité de scène ≈ 3,6 px à 900 px) : filtre SVG (dilatation de l'alpha, brun `#2e1a15` = contour de la tête). Pour revenir au rendu des itérations 16 à 19 : `bodyOutline: 0`.

**`backFigure`** : nouvelles options `headCut` (`auto` | `flat` | `none` | `nape`), `keepSpurs`, `bodyOutline`, `neckTopFlat: 'auto'` (défaut) ; nouveaux champs `cut`, `neckTopFlat`, `seamY` (ligne nucale même tête entière : `backTint` s'y repère au lieu de `clipY`, qui vaut 1e5 sans coupe).

## 3. Couches de vérification

| Couche | Fichier | Mesure | Seuil | Statut |
|---|---|---|---|---|
| Géométrie | `src/verify/head-cut.ts` | plus longue suite horizontale de bord de tête exposé au fond, en hauteurs de tête | 0,125 h | nouvelle découpe 0,009–0,110 (33 cas) ; ancienne 0,106–0,284 (14 cas, 12 détectés) |
| Style | `src/verify/style-coherence.ts` | écart de fraction de silhouette à contour sombre, tête contre corps | 0,35 | avec contour 0,043–0,219 ; sans 0,775–0,94 (`mesures/style.jsonl`) |
| Anatomie | `src/verify/neck-proportions.ts` | longueur / largeur du cou en h ; largeur du cou / largeur de la tête de dos | bandes 0,10–0,35 / 0,25–0,65 / 0,25–0,75 | hôtes 1, 3, 7, 13, 42 : 0,147–0,232 / 0,346–0,535 / 0,31–0,44 |

Les trois seuils sont EMPIRIQUES (mesures de cette itération). Aucune référence anatomique ou artistique externe n'a été vérifiée : la couche d'anatomie détecte une dérive, pas une conformité démontrée.
Variante essayée et abandonnée pour `head-cut` : ne compter que les bords sans trait ; sur une peau sombre (hôte 13) la peau elle-même a la couleur d'un trait.

## 4. Tests

`tests/body-20.test.ts` : politique de coupe et lois (3), masques sur données synthétiques (6), couches de vérification sur données synthétiques (4, dont l'ombrage rouge du corps non pris pour un contour et les témoins négatifs d'anatomie), sur images (4 : tête entière à 90° contre `headCut: 'flat'`, nuque sur les hôtes 3, 7, 42, style avec / sans contour, intérieur du cou à 80°, 100°, 120°, 135°).
Régression : tests 16 (10), 17, 18 (10), 19 (15) passent sur l'état final. Un test ancien modifié : `tests/body-16.test.ts`, cas « toddler, hôte 11, recul 0,12 », reçoit `neckTopFlat: 0` (son protocole d'origine : la loi automatique y faisait passer le bord plat de 6 à 41 px ; avec le recul automatique, configuration réelle, il reste à 1–7 px pour toddler, baby, child, adultMale, seuil 8).

## 5. Reproduire

- Rendu : `npx tsx scripts/body-20/shot.ts adultMale 3 90 /tmp/s.png` (arguments : arch, graine, lacet, sortie, viewBox, headCut, neckTopFlat, bodyOutline).
- Mesures : `cut-probe.ts`, `style-probe.ts`, `nape-probe.ts`, `interior-probe.ts`, `calib-head-colors.ts` (même dossier).
- Planches : `python3 scripts/body-20/assemble-sheets.py <RAW> artefacts/body-20`.

# Yeux — passe 25

Base : `784cd49` (passe 24). Preuves : `artefacts/eyes-pass25/` (planches 01 à 05 + `mesures.md`), `scripts/artefacts-eyes-pass25.ts`, `tests/eye-pass25.test.ts` (9), `tests/eye-pass25-periocular.test.ts` (16).

## 1. Épaisseur anisotrope du trait de paupière, de l'aile et du sourcil (demandé à la passe 24)

**Cause.** Le bord libre était un `stroke-width` SVG constant : isotrope À L'ÉCRAN. Sous la matrice locale `J` de la rotation (modèle `sphere`) la géométrie était déjà tournée, mais l'épaisseur restait celle de face.

**Correction (un seul endroit, pas de moteur ajouté).** `src/geometry/eye/lid-stroke.ts` : `lidStrokeRibbon(polyligne, w, J)` construit un contour REMPLI dont la demi-largeur locale vaut `w/2 × strokeWidthFactor(t̂, J)` (même formule que les cils et le liner, passe 24, plus un plancher `STROKE_MIN_FACTOR = 0,25`). Un `stroke-width` constant ne peut pas porter une largeur variable le long de la courbe, d'où le ruban.
- Bords libres supérieur et inférieur : ruban seulement quand `J` n'est pas l'identité (`isIdentityJac`). De face : trait historique, sortie identique à l'octet.
- Aile : `stroke-width` par segment × facteur de sa tangente.
- Sourcil : `browGeometry(..., jac)` multiplie ses `widths` par le même facteur ; `renderEyebrow` reçoit `turned?.jac`.

**Plancher.** Sans lui le facteur tombait à 0,04 (lacet 70°) et le bord disparaissait. Un bord vu presque de profil reste un trait fin lisible (comme `LASH_MIN_WIDTH` pour les cils).

**Mesure** (`mesures.md`, 25 graines × 2 yeux) : largeur relative du bord supérieur, nominal = 1.

| lacet | médiane du minimum | minimum absolu | médiane de la moyenne |
|---|---|---|---|
| 0° | 1,000 | 1,000 | 1,000 |
| 30° | 1,000 | 0,665 | 1,013 |
| 45° | 0,993 | 0,425 | 0,996 |
| 60° | 0,850 | 0,250 | 0,922 |
| 70° | 0,722 | 0,250 | 0,846 |

L'effet est NUL à 30°, modeste à 45–60° et net à 70°. Avec l'épaisseur maximale autorisée (`lids.thickness` 0,2) l'ancien trait écrasait l'ouverture à 60° et 70° ; le ruban la dégage (planche 01). Preuve indépendante de la formule : sur 40 matrices aléatoires l'aire du ruban construit dans l'espace tourné égale à 3 % celle d'un ruban de face déformé par `J`.

**Règle `verifyEye` pour l'épaisseur anisotrope : toujours aucune.** La passe 24 avait refusé un seuil décoratif ; je confirme : un seuil sur la largeur ne distingue pas l'ancien du nouveau à 45° (médiane 0,993). La preuve est le test en pixels et la mesure ci-dessus, pas une règle.

**Limite.** Le sourcil réutilise la matrice locale de l'ŒIL, pas celle du front : ce n'est pas une reprojection sur la sphère du front (🟡 inchangé).

## 2. Trois éléments absents du code, désormais dessinés

Tous opt-in : valeurs par défaut `null` / `0`, rendu historique inchangé (`regress` EXIT 0, 26 exacts + 8 « close », identique à la passe 24).

| Élément | Spec | Paramètres (schéma) | Géométrie | Rendu |
|---|---|---|---|---|
| Plica semilunaris | 02D | `canthi.inner.plica.{amount, curvature, reach}` | `plicaOf` (`canthi-fold.ts`, ancre partagée avec la caroncule) | `globe-inner.ts`, avant la caroncule |
| Paupière inférieure | 01C, 01F | `lids.lower.{bulge, crease.{visibility, curvature, softness, segments}}` | `lowerLidGeometry` (`lower-lid.ts`) | `lids-fold.ts`, avant les bords libres |
| Projection cornéenne | 03G | `cornea.projection` (+ `depth`, `curvature` existants) | `limbalReach` (partagée avec le halo 03F), `projectionShift` | `cornea.ts`, à côté du halo |

- **Plica** : croissant LATÉRAL à la caroncule (côté globe), arc convexe vers le globe. `amount` épaisseur et opacité, `curvature` arc, `reach` hauteur.
- **Paupière inférieure** : bourrelet entre le bord libre RÉEL (bord perturbé compris) et une courbe décalée ; pli décalé sous le bourrelet, découpé en 1 à 4 tronçons ; `softness` = trois passes translucides (0 = trait net). En fini `flat` : traits francs, pas de remplissage.
- **Projection cornéenne** : le SVG whitelisté n'a pas de `<mask>` (la garde l'a refusé). Deux anneaux radiaux au profil du halo, l'un clair décalé de δ VERS la lumière, l'autre sombre décalé à l'OPPOSÉ ; `δ = projection × k × rx × (0,6 + 0,4·depth/0,61)`, plafonné à 0,95 k·rx. Sans bord dur (une première version à croissants géométriques était rejetée visuellement : second contour d'iris).

**Preuves en pixels** (`tests/eye-pass25-periocular.test.ts`) : paupière inférieure : 0 pixel modifié à l'intérieur de l'ouverture, chacun des 5 paramètres change des pixels ; plica : tous les pixels près du canthus interne côté globe, `amount` et `reach` agrandissent la surface ; projection : une masse claire ET une masse sombre de part et d'autre du centre de l'iris, croissance avec `projection`, `depth` augmente la séparation.

**Mesuré, corrigé dans les énoncés.** La projection ne reste PAS strictement hors de l'iris : le bord de l'iris est translucide. 0 pixel modifié sous 0,88 du rayon, 0,1 % de l'effet sous 0,90, 12 % sous 0,95. Le corps de l'iris est intact.

## 3. Couche de vérification (géométrie · anatomie · style)

`src/verify/eye-periocular.ts`, branchée dans `verifyEye`, mêmes fonctions que le rendu, bord réellement dessiné. Silencieuse sur un œil ordinaire (aucune règle ajoutée).

| Couche | Règles |
|---|---|
| géométrie | `lower-lid-finite`, `lower-lid-outside-opening`, `lower-crease-segments`, `plica-finite`, `plica-inside-opening`, `projection-iris-clear` |
| anatomie | `lower-crease-depth` (≤ 0,5 h), `lower-crease-between-canthi`, `plica-lateral-to-caruncle`, `plica-near-inner-canthus`, `cornea-dome-reach` (≤ 25 % du rayon d'iris) |
| style | `lower-bulge-visible`, `lower-crease-visible`, `plica-visible` (paramètre orphelin à cette taille : avertissement), `projection-flat-inert` |

Les règles échouent quand il le faut (tests sur contours truqués). Balayage 30 graines × extrêmes : 0 erreur (`mesures.md`).

## 4. Bug trouvé par l'audit des paramètres orphelins

`lowerLidGeometry` produisait un `NaN` (`sin(π·u)` négatif de 1e-16 à `u = 1 + ε`, puis `** 0,8`) : `compileScene` levait et `eye-param-audit` avalait l'exception en « orphelin ». Argument du sinus borné. Audit après correction : 278 feuilles, 0 orphelin pour un corpus ≥ 4 par galerie (défaut 20). Avec 3, 24 faux orphelins `iris.detail.*` apparaissent (corpus sans ces familles ; préexistant, sans lien).

## 5. Vérifications exécutées

- Tests yeux / cils / liner / cornée : tous verts (~48 fichiers, galeries 1 à 4 comprises).
- Composition tête + yeux : `rotation-eyes`, `head-turn*`, `random-face*`, `hair-grammar-eye-gradient`, `head-turntable*` (brow, host, roll, lit-verify), `pipeline-head-3d` : verts.
- `tsc` : propre hors trois erreurs d'autres auteurs (`artefacts-figure-perf.ts`, `hand-shot.ts`, `artefacts-pass13.ts`). Erreur du test `eye-pass23-follow.test.ts` corrigée.
- `tests/engine.test.ts` : l'empreinte de `first-eye` ne correspond pas, mais elle échoue AUSSI sur `784cd49` non modifié : préexistant, non causé par la passe.
- **Non lancé** : ~150 fichiers hors yeux (sandbox à 1 CPU) ; `face-engine-verify` a dépassé 90 s sans verdict. Voir `EYES-REMAINING.md`.

## 6. Non traité

Emerald / ice / fire, cornée (03C, 03E, 03H non audités ; fibres), microrelief (07D). Audit 01 / 02 : voir `EYES-PASS-25-AUDIT.md`.

# Yeux — passe 23 : le reflet secondaire quitte la pupille ; règle `follow` des têtes

Statut : ✅ fait et testé · 🟡 partiel · ⬜ non fait. Suite des passes 21 et 22 (`EYES-PASS-21.md`, `EYES-PASS-22.md`).

## 1. Constat mesuré
Le reflet **secondaire** (petit reflet opposé à la source, ancré à la lumière) était posé à −0,6 × le vecteur médian local. À 55° d'élévation ce vecteur
est court (|H| ≈ 0,30) : le disque se retrouvait à ≈ 0,18 R du centre, pour une pupille de 0,32 R.

| mesure (60 visages générés, lumière de scène par défaut) | avant | après |
|---|---|---|
| yeux portant un secondaire historique | 74 | 74 |
| secondaire recouvrant la pupille (> 5 % du diamètre) | **74** | **0** |
| recouvrement médian (fraction du diamètre du disque ; > 1 = entièrement dans la pupille) | 1,63 | 0 |
| recouvrement max | 4,18 | 0 |

Balayage complémentaire (6 formes de pupille × 6 tailles × 6 azimuts, chemin historique) : 0 recouvrement après correction.
Preuves : `artefacts/eyes-pass23/` (`rapport-avant.json` / `rapport-apres.json`, planches `01-oeil-seul-*` et `02-visages-*`).

## 2. Ce qui a changé (une seule règle, réutilisée)
- `geometry/eye/highlight-clearance.ts` : `pupilContoursAll(eye, rx, ry)` — contours de la pupille de TOUTE forme (ronde incluse). La règle de dégagement
  existante (`clearHighlightOfPupil` : pousse vers l'extérieur, puis pivote ≤ 70° du côté opposé, puis repli au limbe) est inchangée.
- Chemin historique : `render/eye/helpers.ts › highlightOffsets` dégage le secondaire (seulement s'il existe : sans `highlights.secondary`, position historique).
- Liste détaillée : `geometry/eye/highlights.ts › PlaceCtx.keepOutSecondary` (optionnel). Un secondaire de rôle `secondary` ancré à la LUMIÈRE est dégagé ;
  ancré à l'IRIS il ne bouge pas (sa position est une donnée de la famille). Sans `keepOutSecondary`, comportement historique — les appelants non migrés sont identiques.
- Appelants migrés : `render/eye/highlights-render.ts`, `verify/eye.ts`.
- Le reflet **primaire** d'une pupille ronde garde sa convention (à cheval sur le bord, `pupilKeepOut` = null) : non modifié, testé.

## 3. Vérification géométrique / anatomique / style (`verify/eye-clearance.ts › checkSecondaryHighlight`)
| id | catégorie | règle | gravité |
|---|---|---|---|
| `secondary-clear-of-pupil` | geometry | disque recouvrant ≤ 5 % de son diamètre sur la pupille | avertissement (pas de place → repli au limbe) |
| `secondary-opposes-light` | anatomy | produit scalaire avec le vecteur médian ≤ 0 (reste du côté opposé à la source) | **erreur** |
| `secondary-inside-iris` | anatomy | centre + rayon dans l'iris | erreur |
| `secondary-visible` | style | rayon ≥ 0,8 px à la taille de rendu (sinon paramètre orphelin à l'écran) | avertissement |

Émis pour le chemin historique (dans `checkEyeClearance`) et pour la liste (dans `verifyEye`, par secondaire ancré à la lumière). Aucun contrôle si l'œil n'a pas de secondaire.

Convention notée en passant : pour le rôle `secondary` la liste applique k = −`along` × 0,7 ; `along` > 0 donne donc le côté OPPOSÉ à la source (défaut 0,85 ≈ la position historique 0,6).
Un `along` négatif sur un `secondary` ancré à la lumière le place côté lumière — c'est ce que `secondary-opposes-light` signale.

## 4. Tests
`tests/eye-pass23.test.ts` (23 tests) : 6 formes × 4 tailles × 6 lumières (hors pupille, côté opposé, dans l'iris) ; jamais plus près du centre que la position historique ;
position inchangée quand déjà dégagée ; sans secondaire ; primaire inchangé ; repli au limbe (pupille 0,7) ; liste (avec / sans `keepOutSecondary`, ancrage iris) ;
vérification G/A/S (réussite et un cas d'échec par règle) ; **preuve en pixels** (rendu avec et sans secondaire : les pixels ajoutés tombent hors de la pupille — ronde 0,36 / 0,5, étoile, fente).

## 5. Règle dédiée à `follow` dans la tête (`verify/head-eyes-follow.ts`)
Avant : `follow` était branché dans `hostEyesU` (passe 22) mais AUCUNE règle de la tête ne le contrôlait. Émise seulement si un œil posé a `follow` > 0 (les têtes sans `follow`
gardent exactement leurs contrôles) ; ids `head3d.<id>.head-follow-*` via `checkHead3d`. Elle ne lit que des paramètres existants (`follow`, `model`, `light`, `size`) : aucun paramètre nouveau.

| id | catégorie | règle | gravité |
|---|---|---|---|
| `head-follow-matches-face` | geometry | rapport d'aire pupille / iris de la tête = celui du rendu de face (écart ≤ 1 %, invariant à la rotation, au miroir et à l'échelle) — détecte `follow` ignoré ou appliqué deux fois | erreur |
| `head-follow-direction` | anatomy | taille(intensité 1) ≤ taille(intensité 0) : plus de lumière, pupille plus petite | erreur |
| `head-follow-human-range` | anatomy | taille effective dans [0,15 ; 0,75] de l'iris | avertissement |
| `head-follow-consensual` | anatomy | écart relatif des deux pupilles ≤ 10 % (anisocorie voulue = avertissement) | avertissement |
| `head-follow-has-effect` | style | la pupille bouge d'au moins 5 % sur la plage d'intensité (sinon `follow` est orphelin à l'écran : modèle `fixed`) | avertissement |

Refactor : `render/eye/helpers.ts › eyePupilContours` devient la SOURCE UNIQUE des contours de pupille du rendu de tête et de la règle (la construction locale de `head-3d-eyes.ts` est supprimée).
Tests : `tests/eye-pass23-follow.test.ts` (11 tests : aucun contrôle sans `follow`, 5 contrôles valides en scène sombre / normale / vive, valeur mesurée < 1 %, sensibilité, direction, plage, orphelin, anisocorie, intégration à `checkHead3d`).
Preuves : `artefacts/eyes-pass23/03-follow-tete-entiere.png`, `04-follow-yeux.png`, `rapport-follow.json`.

## 6. Vérifié
- `npm run regress` : EXIT 0, 34 cas `exact` ou `close` (rms ≤ 0,10) — aucune référence à régénérer (les cas de régression n'ont pas de secondaire historique au centre).
- Tests yeux déjà verts après le changement : 27 fichiers (dont `eye-pass14`, `eye-pass19`, `eye-gallery-ext3`, `eye-pass21`, `eye-pass22`, `eye-envelope-verify`).

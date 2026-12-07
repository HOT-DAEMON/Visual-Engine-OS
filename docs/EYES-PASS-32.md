# Yeux — passe 32 : crête de l'arcade mesurée, cernes calibrés, canthi d'emerald et d'ice

Base : `edd7c6d` (passe 31). Principe tenu : **aucun nouveau moteur, aucune recette par référence** ; les mesures recalent des constantes et des feuilles existantes. Tests : `tests/eye-pass32.test.ts` (14), `tests/eye-pass31.test.ts` et `eye-gallery-ext3` mis à jour (leurs attentes figeaient l'état d'avant). Les 58 fichiers `eye-*`, `engine`, `random-face*` et `regression-visual` ont été rejoués : verts.

## 1. Crête de l'arcade et épaisseurs de la marge (mesure étendue)
- Outil : `scripts/py/measure_periocular.py`. Références 07 et 09 annotées en plus de 04, 05, 06, 11 (**6 références, 36 colonnes** ; preuve `artefacts/eyes-pass32/01-mesure-sur-references.png`).
- **Correction de méthode** : une colonne n'était écartée que parce que la fenêtre (0,4 w) dépassait l'image. Elle est maintenant gardée si la crête est **confirmée** (le profil redescend d'au moins 3 % derrière elle, avec ≥ 0,05 w d'échantillons) ; un maximum collé à la fin de la fenêtre reste écarté.
- **Règle d'adoption** (dans le JSON, `aggregate.rule`) : ≥ 5 colonnes, ≥ 3 références, demi-intervalle de confiance à 90 % (bootstrap sur les colonnes, graine fixe) ≤ 50 % de la médiane. Le script s'arrête si une constante lue par le moteur n'est plus adoptée.

| constante (w) | médiane | n / réfs | IC90 | statut |
|---|---|---|---|---|
| `UPPER_CREST_W` | 0,177 | 8 / 4 | 0,150–0,230 | **adoptée** (estimation 0,2 supprimée) |
| `LOWER_CREST_W` | 0,2345 | 7 / 4 | 0,165–0,276 | adoptée (0,246 en passe 31) |
| `MARGIN_LOWER_THICK_W` / `MARGIN_UPPER_THICK_W` | 0,128 / 0,113 | 7 / 8 | 0,091–0,150 / 0,076–0,168 | **adoptées** (le moteur avait 0,09 / 0,10 réglés à l'œil) |
| `UPPER_FOLD_STEP_W` | 0,0996 | 10 / 5 | 0,071–0,170 | adoptée, **mais IC large** : 0,080 en passe 31 ; ordre de grandeur |
| `LOWER_FOLD_FIRST_W` | 0,088 | 7 / 4 | 0,069–0,125 | adoptée |
| `LOWER_BAND_DEPTH` (creux de marge / plateau) | 0,147 | 7 / 4 | 0,119–0,250 | adoptée → règle `margin-shade-within-measure` (§ 2) |
| `LOWER_FOLD_STEP_W` | 0,058 | **1** / 1 | — | **non adoptée** : 1 seule mesure aux trois seuils de proéminence testés (0,02 / 0,03 / 0,04) → inobservable sur ces images |
| `LOWER_BAND_GAIN`, `UPPER_BAND_GAIN`, `UPPER_FOLD_FIRST_W`, `LOWER_SHADOW_DEPTH` | mesurées | — | IC > 50 % ou non consommées | non branchées (restent dans le JSON) |

## 2. Cernes sous peau mate (planche `03-cernes-avant-apres.png`)
- **Diagnostic mesuré, pas supposé** : l'ombre n'était PAS trop profonde (chute de luminance rendue 0 à 0,17, contre 0,147 de médiane mesurée). La cause visible : la crête était éclaircie par `lighten` (mélange vers le blanc), ce qui la **désaturait** (4 à 23 % de la saturation de la peau conservée) en anneau gris-rosé, étroit, à bout pointu aux canthi.
- Corrections : `core/color.ts › lightenKeepHue` (même luminance cible, chromaticité conservée : 76–82 %) pour la crête ; bande aux épaisseurs mesurées ; **fondu aux canthi** (`MARGIN_END_FADE` / `MARGIN_END_SPAN` dans `geometry/eye/orbit-margin.ts`, 4 arrêts de dégradé).
- `LOWER_BAND_DEPTH` est consommée : `marginShadeDrop()` (couches cumulées × `MARGIN_SHADE_DARKEN` × poids max) comparée à la mesure par la règle **`margin-shade-within-measure`** (anatomie, avertissement). Le maximum que le schéma autorise (volume 1, marge 1) reste dans la mesure : aucun cerne par construction.
- Preuves pixels (`tests/eye-pass32.test.ts`) : 3 peaux × 70 et 140 px × 3 positions, chute ≤ borne haute de l'IC90 ; saturation du pixel le plus clair de la bande ≥ 0,7 × celle de la peau (0,06 avant).

## 3. Canthi d'emerald (07) et d'ice (10b)
- Outil : `scripts/eye-refs/measure_canthi.py` → `references/eyes/measures-canthi.json` (preuve `02-canthi-references.png`). Distances en rayons d'iris (R, `measures-iris-photos.json`) : la largeur d'ouverture est invalide pour ces deux yeux.
- **Lu** : 07, angle d'ouverture du canthus interne **107,8°** (cordes ≈ 0,1 w) ; 10b, caroncule rouge **`#b41319`**, largeur 0,365 R. **Non lu, et non inventé** : canthus externe de 07 (coupé par le bord de l'image), de 10b (pas de coin net, diagonale rosée) ; caroncule de 07 (cachée par la marge rose et les cils).
- Moteur : `geometry/eye/canthus-angle.ts` (angle d'un canthus par les mêmes cordes que la mesure ; `roundnessForInnerAngle` inverse la géométrie réelle, pas de table), `caruncleSizeForRx` (inverse de la taille de caroncule, à côté de `caruncleRx`), `generation/eye-canthus-fit.ts` appelé par `applyIrisPreset` quand la famille porte une mesure (`PHOTO2_IRIS_MEASURES[f].canthus`, comparée au JSON par le test). Sans mesure : œil inchangé (même objet).
- Limites vérifiées : sur `chibi` / `angular` / `round`, `canthi.inner.roundness` ne peut pas atteindre 107,8° (plage < 2° ou angle fixé par la silhouette) : **rien n'est posé** (pas de paramètre orphelin). La caroncule d'ice est **plafonnée à 1** : la caroncule maximale du moteur (0,08 w) est plus petite que la référence → la planche `04` montre un point rouge, pas le triangle de 10b.

## 4. Vérification et artefacts
- `artefacts/eyes-pass32/` : 01 mesures sur les 6 références · 02 repères des canthi · 03 cernes avant/après (3 peaux × marge 0,6 / 0,8) · 04 canthi emerald (almond, sharp, drooping) et ice avant/après · 05 et 06 têtes entières (graines 7 et 23, `eyeLidDetail: 'auto'`, ×1 et ×6) · `rapport.json`. Les « avant » sont rendus depuis un worktree de `edd7c6d` (script `scripts/artefacts-eyes-pass32.ts`, `MODE=before`).
- Têtes entières : seuls la marge et les coins de compression changent (diff d'éléments SVG), aucun élément d'iris ni de regard. 15 visages × yeux : 30 yeux, 0 erreur, règle de marge évaluée 30 fois, aucun avertissement nouveau.

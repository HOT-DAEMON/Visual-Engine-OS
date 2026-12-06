# Passe 31 — mesures

## Constantes mesurées sur les références (médianes, en largeur d'ouverture)

- LOWER_FOLD_FIRST_W = 0.0917 (n = 6, ADOPTÉE)
- LOWER_FOLD_STEP_W = 0.0579 (n = 1, non branchée)
- UPPER_FOLD_FIRST_W = 0.1136 (n = 12, non branchée)
- UPPER_FOLD_STEP_W = 0.0798 (n = 9, ADOPTÉE)
- LOWER_CREST_W = 0.2464 (n = 6, ADOPTÉE)
- UPPER_CREST_W = 0.1809 (n = 4, non branchée)
- LOWER_SHADOW_DEPTH = 0.25 (n = 7, non branchée)

UPPER_CREST_W (n<5 après exclusion des fenêtres tronquées par le bord de l'image), LOWER_FOLD_STEP_W (n=1), UPPER_FOLD_FIRST_W (= le pli palpébral lui-même, déjà réglé par lids.crease.height) et LOWER_SHADOW_DEPTH (luminance relative, pas une distance) ne sont pas branchés.

## Balayages (pixels changés, bas → haut)

| paramètre | bas | haut | pixels | seuil |
|---|---|---|---|---|
| lids.compression.upper | 0 | 1 | 1944 | 60 |
| lids.compression.lower | 0 | 1 | 1929 | 120 |
| lids.compression.follow | 0 | 1 | 3560 | 100 |
| periocular.orbit | absent | [object Object] | 8800 | 400 |
| periocular.orbit.brow | 0 | 1 | 8022 | 300 |
| periocular.orbit.malar | 0 | 1 | 2978 | 200 |
| periocular.orbit.margin | 0 | 1 | 2718 | 300 |

## Vérification (œil avec marge 0,5 + compression 0,5 / 0,5)

| règle | couche | gravité | état | valeur | limite |
|---|---|---|---|---|---|
| compression-finite | geometry | error | ok | 1 | 1 |
| compression-lower-outside-opening | geometry | error | ok | -0.0162 | 0.002 |
| compression-lower-folds-ordered | geometry | error | ok | 1 | 1 |
| compression-folds-in-cheek-band | anatomy | warn | ok | 0.3408 | 1.15 |
| compression-upper-above-crease | geometry | error | ok | 1 | 1 |
| compression-human-range | anatomy | warn | ok | 0.5 | 0.95 |
| compression-fold-counts | anatomy | error | ok | 0.6667 | 1 |
| compression-lower-has-lid | style | warn | ok | 1 | 1 |
| compression-upper-has-crease | style | warn | ok | 1 | 1 |
| compression-separated | style | warn | ok | 26.4096 | 2 |
| margin-finite | geometry | error | ok | 1 | 1 |
| margin-outside-opening | geometry | error | ok | -0.1564 | 0.002 |
| margin-upper-above-crease | geometry | error | ok | 48.1644 | 40.9644 |
| margin-lower-below-bulge | geometry | error | ok | 37.536 | 9.8314 |
| margin-crest-outside-shade | anatomy | error | ok | 9.4388 | 0 |
| margin-upper-crest-measured | anatomy | error | ok | 0 | 0.03 |
| margin-lower-crest-measured | anatomy | error | ok | 0.0002 | 0.03 |
| margin-arcade-thicker-mid-than-ends | anatomy | error | ok | 9.4388 | 1.152 |
| margin-human-range | anatomy | warn | ok | 0.5 | 0.85 |
| margin-visible | style | warn | ok | 0.1904 | 0.03 |
| margin-readable-size | style | warn | ok | 11.3265 | 2 |
| margin-flat-inert | style | warn | ok | 1 | 1 |

## Branchement generateRandomFace (eyeLidDetail 'auto', 15 graines)

| config | yeux | erreurs | orphelins | avec compression | avec marge |
|---|---|---|---|---|---|
| échelle 1 | 30 | 0 | 0 | 11 | 30 |
| cel | 30 | 0 | 0 | 11 | 0 |
| flat | 30 | 0 | 0 | 11 | 0 |
| ×3 | 30 | 0 | 0 | 11 | 30 |
| ×3 ext4 | 30 | 0 | 0 | 14 | 30 |
| ×3 cel | 30 | 0 | 0 | 11 | 0 |
| ×3 flat | 30 | 0 | 0 | 11 | 0 |

## Familles d'iris (emerald et ice inclus)

- prism-star : erreurs 0, avertissements aucun, élagué compression-follow-has-squeeze
- emerald-facets : erreurs 0, avertissements aucun, élagué compression-follow-has-squeeze
- lime-cyan : erreurs 0, avertissements iris-over-opening-height-max, iris-visible-fraction, élagué compression-follow-has-squeeze
- fire-halo : erreurs 0, avertissements aucun, élagué compression-follow-has-squeeze
- ice-star : erreurs 0, avertissements aucun, élagué compression-follow-has-squeeze

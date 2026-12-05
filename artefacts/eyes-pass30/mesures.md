# Passe 30 — mesures

## Balayages (pixels changés, bas → haut)

| paramètre | bas | haut | pixels | seuil |
|---|---|---|---|---|
| lids.compression.upper | 0 | 1 | 1902 | 60 |
| lids.compression.lower | 0 | 1 | 1899 | 120 |
| lids.compression.follow | 0 | 1 | 3541 | 100 |
| canthi.inner.visibility | 1 | 0 | 249 | 20 |
| periocular.orbit | "absent" | {"brow":0.8,"malar":0.8} | 8800 | 400 |
| periocular.orbit.brow | 0 | 1 | 8022 | 300 |
| periocular.orbit.malar | 0 | 1 | 2978 | 200 |

## Vérification (œil complet, trois couches)

**geometry** : compression-finite ✓, compression-lower-outside-opening ✓, compression-lower-folds-ordered ✓, compression-upper-above-crease ✓, orbit-finite ✓, orbit-centers-outside-opening ✓, inner-visibility-in-unit ✓

**anatomy** : compression-folds-in-cheek-band ✓, compression-human-range ✓, compression-fold-counts ✓, orbit-brow-above ✓, orbit-rim-above-brow-shade ✓, orbit-trough-below ✓, orbit-trough-inner-side ✓, orbit-medial-inner-side ✓, orbit-malar-outer-side ✓, orbit-human-range ✓, inner-visibility-covered-by-fold ✓

**style** : compression-lower-has-lid ✓, compression-upper-has-crease ✓, compression-visible ✓, orbit-has-volume ✓, orbit-flat-inert ✓, orbit-brow-visible ✓, orbit-malar-visible ✓, inner-visibility-has-target ✓, inner-visibility-visible ✓

## Branchement à generateRandomFace (15 graines × 2 yeux)

| configuration | yeux | erreurs | orphelins (famille des feuilles) |
|---|---|---|---|
| échelle 1 | 30 | 0 | 0 |
| cel | 30 | 0 | 0 |
| flat | 30 | 0 | 0 |
| ×3 | 30 | 0 | 0 |
| ×3 ext4 | 30 | 0 | 0 |
| ×3 cel | 30 | 0 | 0 |
| ×3 flat | 30 | 0 | 0 |

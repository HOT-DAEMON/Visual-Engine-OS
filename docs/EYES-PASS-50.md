# Passe 50 — 13 iris à part, 14 enveloppes de paupière, marge, fard, pli renforcé

> **Passe 51** : les 14 enveloppes, le fard, la marge et le pli renforcé décrits ici ont été retirés (`EYES-PASS-51.md`). Seuls les 13 iris et les motifs restent.

Principe repris : **une référence = un iris à part**, jamais greffé sur l'iris d'une autre. Les références nourrissent les atomes du moteur existant ; aucun moteur par référence.

## 1. Références exploitées
| Réf. | Iris (famille) | Enveloppe (famille) |
|---|---|---|
| 30 | `forget-me-not` (fleur à 5 pétales veinés) | `forget-blue` |
| 33 | `sakura` (pétales échancrés, étamines) | `sakura-wing` (fard rose + aile) |
| 34 | `camellia` (2 couronnes de pétales, pompon magenta) | `plum-rose` |
| 36a / 36b / 36c | `sun-flare` / `full-moon` / `galaxy-lime` | `sun-orange` / `moon-ash` / `star-lagoon` |
| 37 | `scallop-bloom` (liseré festonné, quatre-feuilles) | `gilt-doll` (double pli) |
| 38 | `crimson-star` (pupille en étoile rouge) | `crimson-smoke` (fumée) |
| 39 | — | `ink-sketch` (traits lourds, pas de fard) |
| 40 | `molten-core` | `ember-dusk` |
| 42a / 42c | `wheel` / `sun-medallion` | `wheel-steel` / `sun-sand` |
| 43 | `frost-sparkle` | `frost-lilac` |
| 46 | `amber-lantern` (facettes ambrées) | `amber-halo` |

## 2. Mesuré / interprété
- **Mesuré** : `scripts/eye-refs/extract_iris_photo4.py` (réutilise `measure()` de `extract_iris_photos.py`, aucun code de mesure dupliqué) → `references/eyes/measures-iris-photo4.json` : limbe, couleurs sombre / claire / vive par bande, aspect. `PHOTO4_IRIS_MEASURES` est comparé au JSON par les tests.
- **Annoté à la main** : centre et rayons d'iris de 13 yeux (planches quadrillées) ; le limbe est ensuite ajusté par gradient. Reflets de 41 / 44 / 45a / 45b relus par le même script (blobs V > 0,93) : **mesurés, non adoptés** (les familles gardent des reflets interprétés).
- **Interprété** : nombre de pétales, de perles, de rayons, tailles, teintes du fard (pipettes sur la zone peinte, non mesurées au pixel), tous les seuils de `eye-dressing50.ts`.

## 3. Nouveaux composants
- `iris.detail.motifs` (`render/eye/iris-motifs.ts`) : `rosette` (contour r(θ) à `petals`, `sharp` festons / rayons, rempli et / ou tracé) et `beads` (perles à graine propre, `elong`, `taper`, `spread`, `jitter`). Naissent au bord de la pupille ; `pupil.visible = false` → bord 0.
- `iris.detail.flower.whorl` : seconde couronne décalée d'un demi-pétale, graine dédiée.
- `pupilStyle` (familles) : remplissage, lobes, profondeur, visibilité de la pupille ; propagé en mode `rich`.
- `lids.margin` : bande claire sous le bord libre inférieur, nulle aux canthi ; **les cils du bas naissent de son bord externe**.
- `lids.shadow` : fard (couleur → couleur2, hauteur, aile, bande du bas, points de pigment) ; 12 couches translucides en ombré, un aplat en `flat` / `cel`.
- `lids.crease.weight` / `echo` : ruban effilé + liseré de peau éclairée ; seconde ligne de pli.
- Géométrie unique : `geometry/eye/lid-dressing.ts` (rendu, cils, vérification).

## 4. Pose dans le moteur
- `irisFamilySwap` : 2e flux `seed ^ IRIS50_SALT` (20 % des yeux que le flux de la passe 49 laisse) ; les 16 % de la passe 49 ne bougent pas.
- `envelopeFamilyPick` : `seed ^ ENV50_SALT`, 34 % des yeux, apparié à l'enveloppe de la même référence (60 %) quand l'iris vient de la photo 4. La silhouette de l'ouverture reste celle de l'identité.
- **Greffe de la fleur supprimée** (`eye-iris-variation48.ts` retiré, 12 % des yeux en mode `rich` avant) : la fleur vit dans ses trois familles.
- Fini `flat` / `cel` : les motifs survivent (aplats francs) ; le reste du détail d'iris reste retiré.
- Têtes en rotation : `HostEye.look` porte `motifs` et `flower.whorl`, peints par pixel.
- LOD : marge dès 0,7 px d'épaisseur, pli renforcé dès 60 px, points dès 140 px ; élagage des feuilles orphelines (`lid-margin-visible`, `shadow-dots-visible`, `shadow-contrasts-skin`, `crease-echo-above`).

## 5. Vérification (`src/verify/eye-dressing50.ts`, branchée dans `verifyEye`)
- **Géométrie** : marge finie et fermée aux canthi, contour du fard fini, motifs dans l'iris, rosace non cachée par la pupille, symétrie d'ordre N, contour fini.
- **Anatomie** : marge ≤ 18 % de la hauteur, marge hors de l'ouverture, cils du bas enracinés sur la marge, fard au-dessus de l'ouverture, aile ≤ 30 % de la largeur, double pli décollé du pli.
- **Style** : fard qui contraste avec la peau, dégradé ≤ 150° de teinte, perles ≤ 45 % de l'iris, tailles ≥ 0,5 px.
- Bornes interprétées, chacune justifiée dans le fichier. Silencieuse quand rien n'est allumé.

## 6. Preuves
- `tests/eye-pass50.test.ts` : 35 tests (contrats du schéma, géométrie, mesures, familles, consommation en pixels par paramètre — y compris `flat` / `cel` —, vérification, mode `rich` sur 14 visages, hôte en rotation).
- Tests adaptés : passe 46 (une famille à pupille invisible n'a pas de réponse pupillaire à tirer), passe 49 (part d'échange = familles de la photo 3), passe 48 (greffe supprimée).
- Rejoués verts : passes 43 à 50, hôte, `regression-visual`. `face-variety` : 2 échecs identiques sur la base (bouche / joue). Passe 46 : 2 tests dépassent leur délai, **aussi sur la base** (machine lente).
- `artefacts/eyes-pass50/` : `planche-familles-iris.png` (13 × 2), `planche-enveloppes.png` (14 sur le même œil), `planche-parures-paupieres.png`, `tete-naturelle-{3,12,26,30}.png` (têtes riches telles que tirées), `tete-forcee-*.png` (6 familles forcées sur le visage 12), superposition des mesures. Régénération : `npx tsx scripts/artefacts-eyes-pass50.ts [iris|lids|envelopes|heads]` ; `scripts/eye-stats50.ts` = statistiques sur N visages.

## 7. Reste à faire
Voir `EYES-REMAINING.md`, section « Passe 50 ».

# Yeux — passe 31 : références mesurées, marge orbitaire osseuse, lisibilité à l'échelle 1

Base : `61afa09` (passe 30). Principe tenu : **aucun nouveau moteur, aucune recette par référence** ; les mesures recalent des feuilles et des constantes existantes (plis de compression, orbite). Une seule feuille ajoutée, opt-in (`periocular.orbit.margin`), éteinte = SVG identique octet pour octet.

## 1. Mesure sur les références (passe 30 : « valeurs réglées à l'œil »)
- Outil : `scripts/py/measure_periocular.py` (annotations manuelles `scripts/py/periocular-annotations.json`). Pour chaque réf. photo-réaliste (04, 05, 06, 11), 3 colonnes sous le bord libre inférieur et 3 au-dessus : profil de luminance vertical (13 px de large), lissage gaussien 0,015 w (les cils, ≈ 0,005 w, disparaissent ; les plis cutanés ≥ 0,02 w restent), creux secondaires = plis, maximum après l'ombre = crête. Distances en largeur d'ouverture w.
- Garde-fous ajoutés après relecture de la planche de preuve (`artefacts/eyes-pass31/01-mesure-sur-references.png`) : colonnes dont la fenêtre est coupée par le bord de l'image écartées ; maxima collés à la fin de la fenêtre (≥ 0,38 w, pente monotone) écartés.
- Sortie : `references/eyes/measures-periocular.json` (profils, `aggregate`) ; `src/geometry/eye/periocular-ref.ts` est GÉNÉRÉ (jamais édité à la main), et un test vérifie qu'il porte exactement les médianes adoptées.

| constante (w) | médiane | n | statut |
|---|---|---|---|
| `LOWER_FOLD_FIRST_W` (1er pli du raccord) | 0,092 | 6 | adoptée → `lid-compression.ts` |
| `UPPER_FOLD_STEP_W` (pas des plis de peau repoussée) | 0,080 | 9 | adoptée (le moteur avait 0,075 h ≈ 0,034 w) |
| `LOWER_CREST_W` (crête infra-orbitaire) | 0,246 | 6 | adoptée → `orbit-margin.ts` (dispersion 0,16–0,34) |
| `UPPER_CREST_W` (crête de l'arcade) | 0,181 | 4 | **non adoptée** : estimation locale 0,2 w |
| `LOWER_FOLD_STEP_W` | 0,058 | 1 | non branchée |
| `UPPER_FOLD_FIRST_W` | 0,114 | 12 | non branchée (c'est le pli palpébral, déjà `lids.crease.height`) |
| `LOWER_SHADOW_DEPTH` | 0,25 | 7 | non branchée (luminance relative, pas une distance) |

Limites assumées : 4 références, coins annotés à la main (±5 %), images générées (modelé stylisé, étincelles, mèches) : **ordre de grandeur, pas une métrologie**. Seuil d'adoption : 5 colonnes fiables.

## 2. Plis de compression aux distances mesurées
- Inférieurs : le 1er pli est à ≈ `LOWER_FOLD_FIRST_W × w` du bord libre (distance TOTALE, bourrelet compris, jamais collé au bourrelet) ; pas entre plis suivants `LOWER_FOLD_STEP` = 0,06 h (non mesuré, exporté pour que le rendu et la règle de résolution lisent la même valeur).
- Supérieurs : pas = `upperFoldStepH(g)` = `UPPER_FOLD_STEP_W × w / h`.

## 3. Lisibilité à l'échelle 1 (œil < 140 px)
- Cause réelle : le générateur éteignait la compression sous 140 px **puis** la règle `compression-visible` (calée sur le trait nominal) élaguait le reste.
- `render/eye/legibility.ts` (source unique) : `legibleStroke` (trait ≥ 0,9 px, opacité conservée), `resolvable` (deux plis à moins de 2 px : le second est omis). `pxPerUnit = eyePx / shape.width` ; `null` (rendu hors scène) = valeurs nominales, octet pour octet.
- `compression-visible` → `compression-separated` (le 1er pli doit se séparer du bord libre : ≥ 2 px, soit un œil d'au moins 22 px). Le générateur n'a plus de seuil de taille propre à la compression ; l'élagage (`PRUNE`) décide.
- Preuve : `artefacts/eyes-pass31/04-lisibilite-echelle.png` (140 → 25 px), `05-tete-complete.png`, `06-tete-gros-plan-x6.png` (seed 7, `drowsy`, œil ≈ 70 px : plis supérieurs et inférieurs lisibles ; avant : élagués).

## 4. Orbite en relief osseux — `periocular.orbit.margin` (0–1, défaut 0)
- Géométrie `geometry/eye/orbit-margin.ts` : deux bandes (arcade au-dessus du pli, rebord infra-orbitaire sous le bourrelet), courbes parallèles au bord libre le long de la NORMALE sortante de chaque paupière ; moitié intérieure = ombre, moitié extérieure = crête. Épaisseurs (0,10 / 0,09 w) et gabarit le long de la paupière = anatomie, **non mesurés** : arcade épaisse au tiers interne, rebord plus mince côté nez (gouttière) et plus épais côté externe (malaire).
- La crête reste sur sa valeur (`expectedCrestW`) : si le pli ou le bourrelet monte plus haut, la bande s'amincit (≥ 0,04 w) et la crête est repoussée juste au-delà — l'os n'est jamais entre le pli et le bord libre.
- Rendu `render/eye/orbit-margin-render.ts` : 6 couches cumulées par côté (sans filtre), bords étalés (`MARGIN_FEATHER`), poids ombre/crête le long de la paupière par dégradé linéaire sur l'axe des canthi ; lumière par le haut = arcade plus lumineuse. Inerte en fini plat (dégradés) et quand `volume` ou `visibility` sont nuls.
- Vérification `verify/eye-margin.ts` (12 contrôles) : géométrie (finis, hors de l'ouverture, au-dessus du pli, sous le bourrelet), anatomie (crête au-delà de l'ombre, crête attendue, arcade plus épaisse au milieu, plage humaine), style (opacité lisible, ≥ 2 px d'épaisseur à cette taille, inerte en plat). Un défaut rend la marge ORPHELINE → élaguée (`PRUNE`).
- Preuves pixels : `periocular.orbit.margin` dans `eye-param-sweeps.ts` (≥ 300 px changés, 0 pixel dans l'ouverture) ; planche `02-marge-orbitaire.png`.

## 5. Branchement `generateRandomFace` (`eyeLidDetail: 'auto'`)
- Tirage de `margin` ajouté EN DERNIER (les tirages précédents ne bougent pas) ; `compression` posée dès que `squeeze ≥ 0,15`, sans seuil de taille.
- `rapport.json` : 7 configurations × 15 graines (210 yeux) : **0 erreur, 0 orphelin** de la famille des feuilles ; marge présente en fini ombré uniquement (retirée en cel et flat par la règle « inerte »).

## 6. Défauts et familles
- `engine.test.ts` (`first-eye`) : cause trouvée par bisection (`ee9b21d`, passe 23 : reflet secondaire 9,96 / −10,63 → 25,73 / 19,96, hors pupille). Une ligne de snapshot recalée ; le moteur était correct.
- emerald : l'œil par défaut passe `verifyEye` sans avertissement ; les 2 orphelins de la passe 29 venaient de l'artefact qui forçait `outer.tension` et `epicanthus.curvature`. `07-familles-iris.png` : les 5 familles avec détail posé par `lidDetailPatch` + `pruneLidDetail`. Aucune modification des iris emerald / ice.

## 7. Tests
`tests/eye-pass31.test.ts` (17) : constantes = JSON (rien d'orphelin dans le module généré), n ≥ 5 pour toute valeur adoptée, plis aux distances mesurées, éteint = octet pour octet, pixels hors ouverture, monotonie 0,3 < 0,6 < 1, inerte en plat, crête, règles de vérification (nominal / pli haut / plage / volume nul), plancher de trait, résolution, élagage à 12 px, branchement à l'échelle 1. Rejoués verts : 57 fichiers `eye-*`, 12 fichiers hors yeux touchant générateur / visage. Typecheck : aucune nouvelle erreur.

## 8. Reste à faire (repris dans `EYES-REMAINING.md`)
Crête de l'arcade et pas des plis inférieurs à mesurer sur plus de références (≥ 5 colonnes fiables) ; épaisseurs de la marge à mesurer ; cernes un peu marqués sur peau mate à l'échelle 1 ; patte d'oie couplée à `compression` ; canthi / épicanthus d'emerald et d'ice non recalés ; ~230 fichiers hors yeux non rejoués.

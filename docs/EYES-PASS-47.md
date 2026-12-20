# Yeux — passe 47 (2026-12-20) : cils du bas, pupilles organiques et profondeur, caroncule inclinée, préréglage `full`

Consigne : corriger les cils inférieurs qui rentrent dans la sclère ; brancher les iris récentes au pipeline principal ; varier iris / pupilles / reflets (position, forme, nombre, ombres, humidité, nombre et orientation des pupilles) ; pupilles « noires et trop géométriques » ; caroncule et canthus interne « juste posés » ; paupières « trop géométriques » ; couche de vérification géométrique / anatomique / de style.
Aucun nouveau moteur : tout passe par le moteur d'yeux existant. Preuves : `artefacts/eyes-pass47/` (`tete-*.png` têtes entières, `gros-*.png`, `cils-bas-avant-apres.png`, `planche-pupilles.png`, `caroncule-zoom-0-12-24-moins12.png`, `verification-pass47.json`), script `scripts/artefacts-eyes-pass47.ts`, tests `tests/eye-pass47.test.ts`.

## 1. Cils inférieurs plantés dans la sclère
- **Causes mesurées** (80 visages, mode `rich`) : 61 cils du bas sur 914 (12 yeux sur 160) dépassaient, jusqu'à 1,55 épaisseur de paupière (`th`).
  1. La tolérance du dégagement (0,5 th) venait du HAUT, dont le trait épais cache 0,5 th ; le trait du bas vaut `th × 0,35` et n'en cache que **0,175**.
  2. La zone de racine (s < 0,5) n'était jamais testée, alors que la base d'une mèche du bas atteint 2 th de large.
  3. `rootFuse` enfonçait la racine de 0,9 · rootFuse th vers l'ouverture (0,63 th pour 0,7), caché par la paupière supérieure mais pas par l'inférieure.
  4. L'éclaircissement LOD (`thinLashes`, ×1/k de largeur) passait APRÈS le dégagement.
- **Correction** : `LASH_ROW` (`hide` et `rootSkip` par rangée ; le HAUT garde 0,5 / 0,5, octet pour octet), `lashIntrusion` (contour dessiné pour le bas), plafond d'enfoncement de racine `maxSink` (bas seulement), `thinLashes` avant le dégagement du bas, amincissement jusqu'à `LASH_MIN_WIDTH` avant suppression (8 pas au lieu de 4). Résultat : 0 cil du bas au-delà de 0,175 th, aucun cil supprimé (914 → 914).
- **Contour partagé** `src/geometry/eye/lash-outline.ts` : `lashEdges` / `cubicSides` déplacés tels quels du rendu (SVG identique), `lashOutlinePoints` mesure ce qui est réellement peint. `LASH_MIN_WIDTH` y est défini une fois (plus de copie).
- **Coût** : la mesure initiale multipliait le temps de `eyeLashSet` par 7 ; sortie anticipée (`stopAbove`) et saut des points hors ouverture : 371 ms pour 309 ms avant (100 yeux × 5).
- **Vérification** : règle `lower-lash-bodies-hidden-by-lid` (géométrie, erreur) dans `eye-lashes.ts`.

## 2. Pupille
- **Silhouettes** (`PUPIL_SHAPES`) : `lens` (fente féline à deux arcs, `orientationDeg` 90 la couche), `teardrop`, `heart`, `crescent` ; profils centrés, rayon ≤ 1. `lens` : hauteur 0,74 de l'iris (0,70 après `IRIS_FIT`, sous la limite 0,80 de `pupil-to-iris`).
- **`pupil.lobes.curve`** ∈ [−1, 1] : arcs des côtés des étoiles / polygones / losanges / croix. < 0 : étoile scintillante ; > 0 : fleur, coussin. Sans effet sur `round`, les fentes et les nouvelles formes (voulu : leur contour est déjà courbe).
- **`pupil.depth`** (EYE-05K) : `core` (+ `coreSize`, `focus`, `coreOpacity`), `rim` (+ `rimWidth`, `rimOpacity`), `shade`. Peints par-dessus le remplissage, bornés au contour, un jeu par pupille multiple. Valeurs neutres : SVG identique (test).
- **Variation** (`src/generation/eye-pupil-variation.ts`, mode `rich`, flux `seed ^ 0x47c0ba11`, appelé en dernier) : silhouette (ronde conservée 56 %, lentille 12 %, goutte 7 %, scintillante 7 %, fleur 5 %, croissant 4 %, cœur 4 %, multiples 3 %, invisible en `cel` 2 %), cœur teinté dérivé de l'iris (luminance 0,02–0,06, écart au fond ≥ 0,008 sinon non tiré), liseré, ombre de paupière couplée à `castShadow` (posée seulement avec un cœur : sur un aplat noir elle serait invisible), reflets déplacés (± 6 % de l'iris, ± 15 % de taille, seuls les ronds / ellipses ; un reflet en étoile est un atome de recette) ou composés depuis le lexique mesuré (`SPRITE_HIGHLIGHTS`, `INK_HIGHLIGHTS`, désormais exporté). Un œil dont une étoile centrée noie la pupille (réfs 04 / 10a / 10b) n'est pas modifié. Un œil `flat` garde pupille et reflets.
- Le module émet le différentiel (clés modifiées), pas le bloc entier.

## 3. Canthus interne
- **`canthi.inner.tilt`** (−35…35°, 0 = historique) : le groupe de la caroncule tourne autour de son centre, signé par le sens du globe ; le bout libre (`caruncleTip`) et la plica suivent. Le mode `rich` tire 6–18° pour tout œil à caroncule.

## 4. Branchement au pipeline principal
- **`eyePreset: 'full'`** (`RandomFaceOptions`) : `eyeSource 'extended4'` + `eyeLidDetail 'auto'` + `eyeFeatureVariation 'rich'`, chaque option explicite de l'appelant gardant le dernier mot. Sans lui : visages identiques (`face-variety`, `regression-visual`, `random-*` verts).

## 5. Vérification (`src/verify/eye-pupil47.ts`)
| Couche | Règle | Gravité |
|---|---|---|
| géométrie | `caruncle-tilt-tip-inside-lids`, `pupil-silhouette-finite`, `lower-lash-bodies-hidden-by-lid` | erreur |
| anatomie | `pupil-core-darker-than-iris` (erreur), `pupil-core-dark`, `caruncle-tilt-human-range` (0–25°, jamais vers le haut) | erreur / avertissement |
| style | `pupil-silhouette-area-min` (≥ 0,10) / `-max` (≤ 1,25), `pupil-core-visible`, `pupil-shade-visible`, `pupil-rim-visible` | avertissement |
Bornes interprétées (aucune référence ne mesure l'inclinaison de la caroncule ni la teinte du fond de pupille). `pupil-response-matches-shape` accepte `lens` ↔ `vertical_slit`.
Mesure : 200 yeux (100 visages, preset full) : 0 échec des règles de la passe 47 ; 90 cœurs teintés, 42 liserés, 8 lentilles, 16 gouttes, 6 croissants ; les autres avertissements au niveau de la base, sauf `pupil-to-iris` 12 → 14.

## 6. Tests et audit
`tests/eye-pass47.test.ts` (23) ; 15 balayages en pixels ajoutés à `eye-param-sweeps.ts` (formes, `curve` concave / convexe, 8 paramètres de `depth`, `tilt`) ; contexte d'audit `pupil.depth` ajouté à `eye-param-audit.ts` (0 orphelin). `eye-pass46` : un test adapté (une forme organique tirée ensuite a sa propre réponse). Rejoués verts : tous les `eye-*`, `random-*`, `face-variety`, `regression-visual`, `pipeline-head-3d`, `compound-gem-eye`, `lash-engine`, `face-engine-verify`. `engine.test.ts` : l'empreinte `first-eye` échoue déjà sur la base (confirmé). Non rejoués : cheveux, corps, nez, têtes en rotation.

## 7. Ce qui n'est pas fait (détail dans `EYES-REMAINING.md`, passe 47)
Paupières à rendre moins « traits » (marge palpébrale), caroncule « dégagée » du trait supérieur, nouvelles références non ré-extraites, reflets non relus visuellement sur large échantillon, hôte d'yeux des têtes en rotation (version simplifiée), erreurs préexistantes de `verifyEye`.

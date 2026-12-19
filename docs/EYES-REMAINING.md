# Yeux — ce qui reste à faire, par composant

Légende : ✅ fait et testé · 🟡 partiel (précisé) · ⬜ non fait · ❔ existant avant ce chantier, **non audité** dans cette passe.

## 01 Enveloppe palpébrale / 02 Canthi
- 🟡 (passe 25) EYE-01A→01K, EYE-02A→02G : audité contrôle par contrôle contre le TODO (`EYES-PASS-25-AUDIT.md`) : feuille dédiée consommée / approximée / absente. Créés cette passe : plica (02D), paupière inférieure (01C, 01F). ✅ (passe 28) créés : 01B surface de la paupière supérieure (`lids.upper`), 02C relief de la caroncule (`canthi.inner.relief`), 02G relief du bord lacrymal (`tearFilm.ridge`). ⬜ ~17 contrôles encore sans feuille : tension de la paupière inférieure, netteté du bord supérieur, profil / contraste du bord inférieur, longueur / continuité du pli supérieur, peau périoculaire (volume, transitions, raccords), courbure de l'épicanthus, tension globale des paupières, position / profondeur du canthus interne, visibilité / tension du canthus externe, raccord paupière-joue (02E). La mention « plica » de cette ligne était inexacte : aucune plica dans le code avant la passe 25.
- ✅ (passe 18) Rotation : l'iris et les reflets sont mesurés tels que dessinés et le centre de l'iris suit la matrice locale (`EYES-PASS-18.md` § 1) ; ✅ (passe 24) le cas résiduel à 60° est résolu (cause réelle : centre de la boîte tournée excentré, pas un cisaillement) : projection exacte + rappel dans le contour dessiné, 0 échec sur 480 poses (`EYES-PASS-24.md` § 1).
- ✅ Rotation 3D de chaque enveloppe (modèle `sphere`). ✅ (passe 24) l'épaisseur des cils et du liner suit la matrice locale (ruban peint : |adj(J)·t̂|, `EYES-PASS-24.md` § 3).
  ✅ (passe 25) Le trait de paupière, l'aile et le sourcil sont anisotropes (ruban rempli, plancher 0,25 ; `EYES-PASS-25.md` § 1). 🟡 Le sourcil réutilise la matrice locale de l'ŒIL : il n'est pas reprojeté sur la sphère du front.
- ✅ (passe 15 : correction d'un constat périmé) Intégration au visage : `face/pose/eye-pose.ts` passe déjà `headTurn.model = 'sphere'`, l'azimut et `parallax: false` aux yeux des visages en rotation.
- ✅ (passe 15) Reflets : suivent la matrice locale de la projection sphérique comme l'iris (`EYES-PASS-15.md`). La pupille la suivait déjà (constat antérieur faux). 🟡 Matrice locale au centre seulement, pas de reprojection point par point.

## 03 Globe / sclère
- ✅ Humidité naturelle (film lacrymal + ménisque), vaisseaux, chroma, occlusion locale, marques.
- 🟡 (passe 16, `EYES-PASS-16.md` § 2) Cornée opt-in : réfraction réelle par lancer de rayon (03D, OPT-02) et transition cornéosclérale (03F). ✅ (passe 25) 03G : projection du dôme (`cornea.projection`, `EYES-PASS-25.md` § 2). ✅ (passe 28) 03C limbe net (`iris.detail.limbal.sharpness`), 03E surface antérieure (`microdetail.surface`), 03H contact des paupières (`microdetail.lidContact`) : feuilles créées, prouvées en pixels (`EYES-PASS-28.md`) ;
  `appearance.refraction` reste l'effet du moteur partagé. ⬜ OPT-03 diffusion sous-surface.

## 04 Iris
- ✅ Couches de couleur (masques, gradients radial/angulaire, spots, fusion émulée, halo, irrégularité à graine).
- ✅ (passe 35) Audité contre la spec (`EYES-PASS-35.md` § 3) : 04A, B, C, E, F, G, H/I, M ✅ ; 04D, J, L 🟡 (cryptes sans taille ni position, pas de réglage d'asymétrie) ; 04O mesuré (§ 1) et expliqué en passe 36 ; 🟡 04K relief et 04N ramifications : feuilles opt-in livrées en passe 36 (voir § passe 36), non mesurées / non adoptées par défaut.
- 🟡 `blend` limité à normal / multiply / screen, **émulés** par pré-mélange avec la couleur dominante (pas de `mix-blend-mode` en SVG whitelisté).
- 🟡 Dégradé angulaire : secteurs de 7,5° ; des traînées radiales fines peuvent apparaître sur les grands iris (augmenter `stepsFor` si besoin).

## 05 Pupille
- ✅ A, C, D, E, F, G (par `light` explicite), H, I, J. ✅ (passe 21) G : `pupil.response.follow` lie `light` à `LightVector.intensity` (`EYES-PASS-21.md` § 3) ; ✅ (passe 22) `follow` aussi dans les têtes en rotation (`head-3d-eyes.ts`) et `checkEyeAppearance` (`EYES-PASS-22.md` § 1) ; défaut de double application de la réponse lumineuse corrigé ; ✅ (passe 23) règle de vérification dédiée à `follow` dans la tête (`head-follow-*`, 5 contrôles G/A/S, `EYES-PASS-23.md` § 5).
- 🟡 Contours concentriques des profils : traits centrés recouverts par le remplissage — approximation correcte pour opacité 1, pas pour des contours translucides.
- ✅ (passe 21) Le reflet primaire glisse hors des pupilles non rondes (`highlight-clearance.ts`, `EYES-PASS-21.md` § 2) ; ✅ (passe 22) repli au limbe quand aucune place (étoile 0,7, croix 0,6 / 0,7 : recouvrement −95 %). Pupille ronde : le reflet PRIMAIRE à cheval sur le bord est la convention (74 / 76, mesuré), non modifié ; ✅ (passe 23) le reflet SECONDAIRE quitte la pupille de toute forme, ronde comprise (74 yeux sur 74 → 0, `EYES-PASS-23.md` § 1–3).
- ⬜ Mode `fast` du flou de bord (`edge.softness`) : reste un filtre.

## 06 Cils — ✅ (2026-11-15) 10 familles tirées des réfs 12–16, 3 paramètres ajoutés (`bendDeg`, `rootFuse`, `span`), vérification dédiée : voir `EYES-LASHES.md` et `EYES-LASHES-VERIFY.md`. Reste à faire : fin de `EYES-LASHES.md` (écart visuel aplats/dégradés, mèches sur l'iris) ; yeux très inclinés mesurés conformes (0 sur 400, passe 44).

## 07 Microanatomie
- ✅ A, B, C, F, H + LOD + (passe 16) E irrégularité des bords palpébraux. ✅ (passe 28) D microrelief cutané (`microdetail.skinRelief` : pores, ridules, variation de normale ; LOD `fine`). 🟡 il n'est pas visible sur tête entière (œil < 70 px : retiré par le LOD, voulu). ⬜ pas de microrelief sur le front, la joue ni le nez (c'est la peau du visage, pas l'œil). ✅ G petits plis des canthi (passe 20).
- ✅ (passe 16) LOD automatique : `lod.eyePixels: null` est dérivé de la largeur × échelle monde × `pixelRatio`. 🟡 Ni les cils ni le raccourcissement par `headTurn` n'y participent.

## 08 Expression / 09 Extensions non humaines
- ❔ Expression (`expressions/`) non retouchée ; ⬜ le système de matériaux unifié de la §4 (contrat commun sclère/iris/pupille/cornée/paupières/bord lacrymal/cils/
  extensions) n'est pas créé : les matériaux existants (`ColorSource` + `MaterialRef`) et le moteur d'apparence sont réutilisés, sans nouveau contrat.
- ⬜ Cornée translucide, sclère sombre minérale, œil artificiel : réalisables avec `iris.layers` + `appearance.emission`, non présentés dans les artefacts.

## Vérification (`verifyEye`)
- ✅ (2026-11-14) Paire d'yeux rattachée à `checkFaceEngine` : `src/verify/eye-pair.ts` (6 contrôles : coins externes opposés, roulis commun, asymétrie d'échelle, hauteur, identité commune). 🟡 (passe 19) Le FINI des yeux est accordé au style de la tête (`eyeFinish`, règle `eyes-finish-matches-head`, 10 contrôles) ; ⬜ pas de cohérence de
  TEINTE avec la palette cel de la tête ; `style` mesure le poids/filtres/contraste, pas une adéquation à un style cible nommé.
- ✅ (passe 28) Couche « surface & peau » `src/verify/eye-skin.ts` (22 contrôles G/A/S : limbe 03C, cornée 03E, contact 03H, microrelief 07D, paupière 01B, caroncule 02C, bord lacrymal 02G), qui lit les mêmes fonctions que le rendu. ⬜ aucune règle dédiée pour les ~17 contrôles 01 / 02 restants.
- 🟡 Contrôles anatomiques paramétrés pour des yeux humains : les styles stylisés produisent des avertissements, jamais des erreurs (choix volontaire).

## Performance
- 🟡 Voir `EYES-PERF.md` : filtres opt-in restants (glow d'iris, douceur de reflet, bord de pupille, effets d'apparence).
- ⬜ Cache de compilation non utilisé par `verifyEye`.

## Passes 1 à 13 → `EYES-REMAINING-2.md` ; passes 14 à 27 → `EYES-REMAINING-3.md`
Archives déplacées telles quelles ; leurs points ouverts encore valables sont repris, composant par composant, dans les sections 01 à 09 ci-dessus et dans les passes 28 à 31 ci-dessous.

## Passe 28 (détail : `EYES-PASS-28.md`)
- ✅ emerald (réf. 07) : part sombre 0,049 → **0,101** (réf. 0,101), écart radial 35,1 → 33,6. Cause : tout le noir de la réf. est en moitié HAUTE (ombre de paupière), le moteur le répartissait au hasard. `facets.shadeSide` (croissant d'ombre) + `bubbles.cluster` (grappes) ; recette : `rim` 0,55, anneau externe 0,35, `lift` 0,1.
- ✅ nouvelles feuilles, toutes opt-in (éteintes : SVG identique octet pour octet) : 03C `limbal.sharpness`, 03E `surface {gloss, wear}`, 03H `lidContact {depth, lower, softness}`, 07D `skinRelief {pores, lines, bump}`, 01B `lids.upper {bulge, visibility}`, 02C `canthi.inner.relief`, 02G `tearFilm.ridge`.
- ✅ audit des paramètres : 0 orphelin ; `eye-params-consumed` 68/68 ; `eye-pass28` 35 tests, `eye-pass28-verify` 10 tests ; `verifyEye` gagne 22 contrôles.
- ⬜ ice (écart 69) non touché ; emerald : luminance 133 pour 128,8 (toujours au-dessus), bulles encore plus nettes que la réf., pas d'étoiles de 10b.
- ⬜ le microrelief, le contact et l'arc spéculaire ne se voient pas sur tête entière (œil < 70 px, LOD) ; seuls 01B, 02C et 02G (hors LOD fine) y apparaissent. Valeurs des feuilles : réglées à l'œil sur planche, **pas mesurées** sur les références.
- 🟡 suite complète : **124 fichiers sur 287** rejoués (yeux, visage, vérification, galeries, schéma, pose, expressions, gem), 0 régression ; **163 non rejoués** (corps, figures, cheveux, etc.). `engine.test.ts` (`first-eye`) échoue déjà sur la base.

## Passe 29 (détail : `EYES-PASS-29.md`)
- ✅ 16 feuilles opt-in créées pour les contrôles 01 / 02 sans feuille : `lids.tension.{upper, lower}`, `lids.edge.{upperSharpness, lowerProfile, lowerContrast}`, `lids.crease.{span, continuity}`, `periocular.{visibility, volume, transition, cheekJoin.{shadow, lift}}`, `canthi.inner.{position, depth}`, `canthi.outer.{visibility, tension}`, `epicanthicFold.curvature`. Éteintes : SVG identique octet pour octet (24 yeux + 3 visages) ; `regress` 26 exacts + 8 close.
- ✅ 21 tests en pixels, 13 tests de vérification (34 contrôles géométrie / anatomie / style), `eye-params-consumed` 86/86, 0 orphelin ; `EYES-PASS-25-AUDIT.md` mis à jour ; artefacts dans `artefacts/eyes-pass29/` (tête entière incluse).
- ⬜ valeurs réglées à l'œil, **non mesurées** sur les références (aucune ne montre ces détails) ; sur tête entière seuls le volume périoculaire et le raccord à la joue se lisent (LOD < 70 px) ; l'anneau orbitaire est une ellipse douce, pas un modelé anatomique.
- ⬜ non branchées à `generateRandomFace` ; compression des paupières, plis du raccord paupière-joue et visibilité propre du canthus interne restent 🟡 (feuilles voisines) ; emerald / ice non touchés ; suite complète non rejouée (corps, figures, cheveux, galerie 4 : ~160 fichiers).

## Passe 30 (détail : `EYES-PASS-30.md`)
- ✅ 3 feuilles opt-in (éteintes : SVG identique octet pour octet, `npm run regress` identique à la base) : `lids.compression {upper, lower, follow}` (plis du raccord paupière-joue, peau repoussée, pilotée par `shape.openness`), `periocular.orbit {brow, malar}` (orbite anatomique : arcade, paroi médiale, gouttière lacrymale, pommette ; remplace l'ellipse douce), `canthi.inner.visibility` (couplée à l'épicanthus).
- ✅ **Branchées à `generateRandomFace`** : `eyeLidDetail: 'auto'` (flux dérivé, selon le fini et la taille réelle de l'œil, élagage par les règles de `verifyEye`) : 210 yeux, 0 erreur, 0 orphelin de la famille des feuilles.
- ✅ 3 défauts de la passe 29 corrigés (commissure externe hors ouverture sur `triangle`, anneau qui n'enveloppait pas les ouvertures prolongées, raccord à la joue au-delà des canthi) ; vérification dédiée (27 contrôles G/A/S) ; 25 tests, `eye-params-consumed` 93/93, audit 0 orphelin, 56 fichiers yeux verts (698 tests), artefacts `artefacts/eyes-pass30/` (têtes entières incluses).
- 🟡 mesure sur références : bord libre inférieur ≈ 0,052 × l'ouverture (réf. 01, 4 colonnes) ; **toutes les valeurs des trois feuilles restent réglées à l'œil**. ⬜ sur tête à l'échelle 1 (œil < 140 px) seuls l'enveloppe, l'orbite et le raccord se lisent ; l'orbite est un volume doux (ellipses à gradient), pas un modelé osseux ; pas de patte d'oie couplée à `compression`. → **repris en passe 31**.
- ⬜ emerald (`outer.tension`, `epicanthus.curvature` sans effet ; bulles, étoiles) et ice non touchés ; `engine.test.ts` (`first-eye`) échoue déjà sur `59d4807` ; ~230 fichiers hors yeux non rejoués. → **repris en passe 31**.

## Passe 31 (détail : `EYES-PASS-31.md`)
- ✅ **Mesure sur références** (réfs 04, 05, 06, 11 ; 24 colonnes ; `scripts/py/measure_periocular.py`, JSON `references/eyes/measures-periocular.json`, preuve `artefacts/eyes-pass31/01-*.png`) : 3 constantes adoptées (n ≥ 5) et branchées — 1er pli du raccord ≈ 0,092 w, pas des plis supérieurs ≈ 0,080 w (le moteur avait 0,034 w), crête infra-orbitaire ≈ 0,246 w (dispersion 0,16–0,34). ✅ (passe 32) crête de l'arcade adoptée (8 colonnes) ; pas des plis inférieurs : n = 1 à tout seuil, inobservable. Annotations des coins manuelles (±5 %).
- ✅ **Lisibilité à l'échelle 1** : plancher de trait 0,9 px et omission des plis à moins de 2 px (`render/eye/legibility.ts`) ; règle `compression-separated` remplace `compression-visible` ; le générateur n'éteint plus la compression sous 140 px (l'élagage décide). Vérifié sur têtes entières (œil ≈ 70 px).
- ✅ **Orbite en relief osseux** : feuille `periocular.orbit.margin` (biseau ombre → crête continu sur arcade et rebord infra-orbitaire, éteinte = SVG identique) + 12 règles G/A/S, balayage de preuve, élagage.
- ✅ `engine.test.ts` (`first-eye`) : empreinte périmée depuis la passe 23 (reflet secondaire déplacé), recalée après relecture du diff. 17 tests nouveaux, 7 fichiers marge-sensibles rejoués verts, 57 fichiers `eye-*` rejoués verts.
- 🟡 emerald / ice : aucun changement de moteur ; l'œil emerald par défaut passe `verifyEye` sans avertissement (les 2 orphelins de la passe 29 venaient de l'artefact qui forçait `outer.tension` / `epicanthus.curvature`) ; rendu 07 des 5 familles avec détail posé par le générateur + élagage. ✅ (passe 32) canthi recalés, voir ci-dessous ; ⬜ `epicanthus` non recalé.
- ✅ (passe 32) cernes calibrés et épaisseurs de marge mesurées ; ⬜ pas de patte d'oie couplée à `compression`.
- ⬜ **non rejoués** : environ 230 fichiers hors yeux (corps, cheveux, mains, cou…) qui ne lisent pas ces feuilles ; seuls 12 fichiers hors yeux touchant le générateur de visage / la périoculaire ont été rejoués (verts) (sur 1 CPU un fichier de corps dépasse la minute).

## Passe 32 (détail : `EYES-PASS-32.md`)
- ✅ **Mesure étendue** (6 réfs, IC bootstrap, règle d'adoption ≥ 5 colonnes / ≥ 3 réfs / demi-IC ≤ 50 %) : `UPPER_CREST_W` 0,177 w, épaisseurs de marge 0,128 / 0,113 w, `LOWER_BAND_DEPTH` 0,147 adoptées et consommées. 🟡 `UPPER_FOLD_STEP_W` passe de 0,080 à 0,0996 (IC 0,07–0,17 : ordre de grandeur). ⬜ `LOWER_FOLD_STEP_W` : n = 1 aux trois seuils → non adopté, convention du moteur conservée.
- ✅ **Cernes** : cause mesurée = crête désaturée (`lighten`), pas une ombre trop profonde ; `lightenKeepHue`, fondu aux canthi, règle `margin-shade-within-measure`. ✅ (passe 33) tache claire à bords nets = ellipses `orb-malar` + `cheek-lift-el` (dégradé à palier + éclat blanchâtre), corrigée : `EYES-PASS-33.md` § 1–2. ✅ (constat de la passe 35) orbite (`tone`, `glow`) : déjà en `lightenKeepHue` depuis la passe 33 — la mention « encore éclaircie par `lighten` » était périmée.
- ✅ **Canthi emerald / ice** : angle interne 107,8° (07) et caroncule `#b41319` (10b) posés par `applyCanthusMeasure`. ⬜ canthus externe de 07 (coupé par l'image) et de 10b (sans coin net) non mesurables ; ✅ (passe 33) caroncule d'ice : plage étendue à `CARUNCLE_MAX` 1,5 (prolongement linéaire, yeux 0–1 inchangés) ; 🟡 plafonnée à 0,106 w sur très grand iris ; ⬜ silhouettes `round` / `chibi` / `angular` : angle hors de portée, rien posé ; ⬜ prism-star (04), lime-cyan (08), fire-halo (10a) : canthi non mesurés.
- ⬜ **non rejoués** : ~230 fichiers hors yeux (corps, cheveux, mains, cou…), `face-engine-verify` et `npm run regress` complets (1 CPU).

## Passe 33 (détail : `EYES-PASS-33.md`)
- ✅ **Tache claire** : cause = deux ellipses claires (`orb-malar`, `cheek-lift-el`) à dégradé linéaire (palier au bord 0,64–0,91 du pas max) et éclat mélangé vers le blanc ; profil en cosinus partagé (`render/eye/soft-falloff.ts`, palier 0–0,25) et `lightenKeepHue` avec plafond de chroma (saturation conservée 0,30–0,68 → 0,46–0,87). Pixels testés sur 3 peaux.
- ✅ **Caroncule** : `canthi.inner.caruncle` ∈ [0, 1,5] ; ice posée et dessinée à ± 3 % sur iris standard ; 🟡 plafonnée à la plage humaine (0,12 w) sur très grand iris (77 % de la mesure).
- ✅ Vérification `src/verify/eye-orbit-tone.ts` (7 règles G/A/S, contrôles négatifs) ; `tests/eye-pass33.test.ts` (14) ; artefacts `artefacts/eyes-pass33/`.
- ⬜ amplitude de l'éclat sur peau foncée non retouchée (non mesurée) ; ⬜ canthi de prism-star, lime-cyan, fire-halo, épicanthus recalé, silhouettes `round` / `chibi` / `angular`, canthus externe de 07 et 10b : non faits ; ⬜ ~230 fichiers hors yeux non rejoués.

## Passe 34 (détail : `EYES-PASS-34.md`)
- ✅ **Canthi mesurés par polylignes annotées** (bootstrap + lectures A/B, règle d'adoption ≤ 12°) : prism-star **externe 132,4° ± 10,9°** posé ; fire-halo **caroncule `#8c2227`, 0,287 R** posée ; `roundnessForCanthusAngle` (côté externe) remplace la duplication.
- 🟡 **Mesurés mais NON adoptés** (incertitude > 12°, consignés dans `measures-canthi.json`) : prism-star interne (106,9° ± 20,1°), lime-cyan (arcs, ± 28°), fire-halo interne (83,4° ± 15,7°). ⬜ fire-halo externe : sous les cheveux.
- ⬜ Silhouettes `round` / `chibi` / `angular` : angles du moteur relevés (§ 4), aucune référence lisible ne les départage ; rien posé. ⬜ rattacher les 32 silhouettes des planches 13/15/17 aux styles du moteur.
- ✅ Épicanthus : aucun pli lisible sur 04, 05, 06, 07, 09, 11 → défaut 0 cohérent ; constat à l'œil, non mesuré.
- ⬜ Éclat sur peau foncée : aucune référence à peau foncée, non calibrable ; ⬜ canthus externe de 07 et 10b ; ⬜ caroncule triangulaire de 10b (forme absente du moteur) ; ⬜ ~230 fichiers hors yeux non rejoués.

## Passe 35 (détail : `EYES-PASS-35.md`) — aucune modification de `src/`
- ✅ **EYE-04O mesuré** : détecteur `fibre_sectors` (pupille et reflets exclus ; une première version faussée par le bord de la pupille a été corrigée) ; hypothèse « pas angulaire uniforme » **réfutée** (cv moteur 0,39 médian pour 0,21 en références) ; aucun paramètre ajouté.
- ✅ (passe 36) **Biais angulaire commun** : il suit la lumière de la scène, ce n'est pas une propriété des fibres (`EYES-PASS-36.md` § 1).
- ✅ **Dette de vérification** : 119 fichiers hors yeux rejoués (face, random, head, neck, skull, 25 hair, nose, ear, pipeline), 3 100 tests ; 1 échec (`nose-visibility`, empreinte) expliqué par diff structurel (oreilles + yeux, nez identique) et recalé. ✅ (passe 36) les 138 fichiers restants sont rejoués : 136 verts, `body-12` et `body-13` en échec sur la base.
- ✅ Audit de l'iris 04 (§ 3) ; ligne périmée sur l'orbite corrigée.
- 🟡 (passe 36) Frange de la graine 7 : cause localisée (`hair-lock.ts:114`), détecteur + `it.fails` livrés, correction à l'auteur de `hair-grammar`.


## Passe 36 (détail : `EYES-PASS-36.md`)
- ✅ **04O** : biais angulaire = lumière de la scène (1,44 à 330°, 0,95 à 240°) ; les reflets en expliquent une part (1,21 sans eux). Aucun défaut de fibres, aucune correction du moteur.
- ✅ **04N** `iris.detail.branching` et **04K** `iris.detail.relief` : feuilles opt-in (relief : plafond mesuré 0,2 en passe 39, 0 référence sur 7 porte un biseau), consommées et prouvées en pixels (croissance 1,90 → 2,67 ; corrélation de texture sous deux lumières 0,98 → ≈ 0,6 / ≈ 0,07), vérifiées G/A/S (`eye-iris-fibres.ts`), 0 orphelin à l'audit.
- 🟡 Références : aucune croissance de densité des fibres mesurable (médiane 0,98) ⇒ ramification dans aucune recette ; relief non mesurable sur photos (⬜ à mesurer sur références éclairées de direction connue) ⇒ valeurs réglées à l'œil.
- 🟡 Irises « détail » du moteur : croissance de densité 1,9 pour ≤ 1,8 mesuré ; le détecteur de fibres lit 66 % d'énergie sans aucune fibre (à durcir) ; reste du biais de lumière (ombrage, ombre de paupière) non décomposé.
- ✅ **Caroncule hors de l'ouverture** (galerie 4 n° 17, préexistant, passe 34) corrigée dans `caruncleOf`.
- ✅ Rejeu : 86 fichiers yeux verts ; 138 hors yeux : 136 verts.
- ⬜ Hors yeux : `body-12` / `body-13` (raccord cou / épaules, préexistants, piste : itérations 20–23 du corps) ; cheveux : reflet cel des mèches bouclées (`hair-lock.ts:114`). ✅ (passe 37) `highlight` n'est pas orphelin (12 rendus différents sur 14 graines).

## Passe 37 (détail : `EYES-PASS-37.md`) — `src/verify/eye.ts` seul, aucun changement de rendu
- ✅ **Détecteur `fibre_coherence`** (amplitude des stries radiales) : références 2,55–38,3, moteur 4,9–16,5, iris plat sans fibres 0,2 ; `measures-iris-coherence.json`. 🟡 N'isole pas les fibres des autres stries radiales (yeux de galerie sans fibres : amplitude conservée sur #5, #11) : le cas des « 66 % » n'est amélioré que sur 4 yeux sur 6.
- ✅ **Vérification de rendu des fibres** (`scripts/lib/verify-eye-fibres.ts`, G / A / S, 0,60 / 1,0 / 57,5, testée avec contrôles négatifs) ; outil de campagne, non branché à `verifyEye`.
- ✅ **`highlights-confined`** : faux positif corrigé pour les reflets d'iris sur œil quasi fermé (identité 447) ; `highlights-clipped-share` (style, avertissement) ajouté. 🟡 un reflet d'iris entièrement caché n'est plus qu'un avertissement.
- ✅ `hair.highlight` consommé (garde-fou) ; ⬜ 2 graines sur 14 sans effet, non diagnostiquées.
- ⬜ Constat : écart de teinte ombre de la tête / encre de paupière 10,8° (médiane), 25° (max) ; aucune correction. ⬜ Croissance de densité 1,9 (détail) ; ⬜ isoler les fibres ; ⬜ `body-12` / `body-13` ; ⬜ ~140 fichiers hors yeux non rejoués cette passe.

## Passe 38 (détail : `EYES-PASS-38.md`)
- ✅ **Détecteur de fibres** : défaut trouvé (le flou angulaire mélangeait les pixels exclus à leurs voisins, ±9°) ; flou normalisé par le masque. « 66 % sans fibres » résolu : #5 71 % → 10 %, #11 18 % → 11 % ; références 0,569–0,936 / 2,54–22,9 ; constantes recalées (0,5 / 34,3).
- ✅ **Isolation par ablation** (`fibre-ablation.ts`, `fibre-attribution.ts`) : exacte sur le moteur, par composant. 🟡 Sans objet sur les références (une image) ; couches au flux de tirage partagé non ablatées une à une. ✅ (passe 39) #14 et #31 : l'énergie radiale hors fibres est celle des **facettes** (résidu 0,40 → 0,12 et 0,23 → 0,04 sans elles), voulue, aucun correctif (`EYES-PASS-39.md` § 4).
- ✅ **04N `iris.detail.fibreFlatten`** (opt-in) : croissance 1,90 → 0,98 ; adopté dans 8 familles sur 9 ; galerie : médiane 1,64 → 1,17, 21 → 2 yeux au-dessus de 1,8 ; règle de rendu `fibres-density-growth`. 🟡 `fire-halo` exclue (cellules 92 > 88). ✅ (passe 39) #23 : artefact d'estimateur (rapport de deux anneaux), croissance ajustée sur 7 anneaux 1,84 → 1,70 avec aplatissement ; #71 : `teal-gem` aplatie, 2,20 → 1,19 ; seuil de rendu 1,8 → 2,04 (`EYES-PASS-39.md` § 1-2).
- ✅ **`eyeShade: 'head'`** (opt-in, `generateRandomFace`) : écart de teinte ombre tête / yeux 10,8° → 0,2° (médiane). ✅ (passe 39) **adopté par défaut** (`null` = ancien), pris en compte par le fini `cel` (0 → 8 visages sur 8 changés), liseré parasite supprimé, écart médian 0,57° ; `flat` garde l'encre de paupière (références au trait : encre neutre mesurée).
- ✅ `hair.highlight` : les 2 graines sans effet (4, 13) sont chauves ; test.
- ⬜ `body-12` / `body-13` diagnostiqués (seuils antérieurs aux itérations 20–23 du corps : onset 1,33 u > 1 ; marche 0,063 < 0,085 ; `baby` pincement) : à reprendre par l'auteur du corps. ⬜ Reflet cel des mèches (`hair-lock.ts:114`), à l'auteur des cheveux.
- ⬜ ≈ 163 fichiers corps / cheveux / oreilles / nez / crâne / cou / figure non rejoués (158 autres verts) ; reste du biais de lumière (ombrage, ombre de paupière) non décomposé.

### Passe 39 (`EYES-PASS-39.md`)
- ✅ Croissance de densité : estimateur ajusté (7 anneaux), références recalculées (médiane 1,03, max 2,04), galerie 2 : 0 œil au-dessus de 2,04. ⬜ Les cryptes / paillettes abaissent encore le comptage à ρ = 0,5.
- ✅ Teinte d'ombre : défaut `head`, fini `cel`, `rimStrength: 0`, vérification G/A/S (`verify-eye-shade.ts`), références visuelles régénérées (34/34). ⬜ Les lumières (bombé de paupière) gardent la teinte de peau.
- ✅ Relief 04K mesuré (`relief_coherence`, `measures-iris-relief.json`) : 0 / 7 références, plafond 0,2. ⬜ Détecteur calibré sur le biseau du moteur : un relief en dégradé doux ne serait pas vu ; 3 références sur 10 non mesurables (< 60 px ou sans reflet).
- ⬜ Reflet cel des mèches (`hair-lock.ts:114`) : à l'auteur des cheveux (inchangé). ⬜ `body-12` / `body-13` (inchangés).
- 🟡 Tests : 198 fichiers rejoués (196 verts, 2 échecs attendus) ; ⬜ 125 non rejoués (cheveux 53, corps 25, nez 16…), sans visage ni yeux, attendus inchangés (`EYES-PASS-39.md` § 6).

### Passe 40 (`EYES-PASS-40.md`)
- ✅ Bulles réf. 07 : bord **plus clair** que l'intérieur et l'extérieur (6 bulles mesurées), contour sombre supprimé. ✅ Caroncule : demi-ellipse adossée au canthus, largeur mesurée 2·rx, 12 enveloppes. ✅ Pli inférieur de canthus à canthus (t 0,01 → 0,99, convergence). ✅ Plis empilés plafonnés (1 pli de peau par paupière ; la passe 30 n'avait mesuré que la distance du 1er).
- ✅ `iris.detail.constellation` (opt-in) : 8 étoiles, 8 pétales, bras, points, halo ; recette `ice-star` ; vérification G/A/S `eye-anatomy40.ts` (0 échec sur 96 yeux).
- ⬜ **Étoiles ice-star ≈ 2× trop grandes à l'œil**, nébuleuse moins noire (calées sur le Feret du détecteur) ; ⬜ `fire-halo` (10a), texture de la sclère / iris, croissance de la pupille et de l'iris non traités ; ⬜ plica à son ancrage historique ; ⬜ convergence des bords libres au canthus non mesurée.
- 🟡 Tests : `eye-pass40` 58 verts, anciens tests recalés (28, 32, 33, 37, 11–13, photo2) ; 9 empreintes `face-variety` mises à jour ; `regress` 34 « close ». ⬜ Fichiers hors yeux / visage non rejoués.

### Passe 41 (`EYES-PASS-41.md`)
- ✅ **Étoiles ice-star** : cible de la passe 40 contaminée (Feret 0,473 = éclat central fusionné) ; détecteur « étoiles seules » `star_extents` (réf. 0,324 R, passe 40 : 0,659, passe 41 : 0,385) ; lueur à dégradé partagé, nébuleuse à bords fondus, recette recalée sur les bandes radiales. ✅ Tolérances des passes 12 / 13 remplacées par des critères mesurés + contre-exemple.
- ✅ **`fire-halo` (10a)** recalé (anneau ρ 0,54–0,64, liseré bleu central, éclats réduits ; part sombre 0,36 / 0,373, profil radial 32 ≤ 36). ✅ **Plica** accrochée au bout libre de la caroncule (écart max 8,6 % → 0 ; 12 enveloppes). ✅ Vérification `eye-iris-style41.ts` (G / A / S) + `plica-abuts-caruncle-tip`.
- ⬜ Nébuleuse ice-star encore moins noire, centre brûlé, limbe sombre ; ⬜ `fire-halo` : anneau uniforme, extérieur violet (réf. marine) ; ⬜ texture sclère / iris, croissance pupille / iris, convergence des bords libres au canthus non traitées (voir `EYES-PASS-41.md` § 7).


### Passe 42 (`EYES-PASS-42.md`)
- ✅ `ice-star` : centre 233 → 175 (réf. 96), limbe 36 → 78 (réf. 101), part sombre des bandes 0,2–0,6 à 0,418 / 0,588 (réf. 0,444 / 0,607) ; ⬜ noyau central encore trop large, bande des étoiles 159 pour 112. ✅ `fire-halo` : anneau anisotrope (secteur jaune-blanc au bas, haut sombre), extérieur indigo (254° réf.), centre 228 → 142, gros points retirés ; ⬜ bande 0,4–0,6 trop claire, bord 32 pour 93.
- ✅ **`lids.edge.upperTaper`** (EYE-01F) : le bord supérieur converge vers les canthi (jusqu'à 15 % de l'épaisseur ; tiré 0,3–0,7 par le générateur, plancher = bord inférieur), vérification G/A/S + élagage. ✅ **`microdetail.scleraTexture`** (EYE-07I, opt-in) : grain + marbrures, dans l'ouverture et hors de l'iris (0 pixel changé dans l'iris), vérification G/A/S ; ⬜ non tiré par `generateRandomFace` (aucun microdétail de l'œil ne l'est).
- ✅ Constats : texture de l'iris dans la plage des références (aucun paramètre ajouté) ; la pupille effective est déjà consommée par l'iris (test). ⬜ Les anneaux des recettes ne suivent pas la pupille ; ⬜ mesure du bruit fin de la sclère insensible au grain épars ; ⬜ bandes dans le dégradé de la sclère.
- 🟡 Tests : `eye-pass42` 11 verts ; les 68 fichiers `eye-*`, `face-variety` et `regression-visual` rejoués verts (audit des orphelins : `scleraTexture` allumé dans `eye-param-audit.ts`) ; ⬜ fichiers hors yeux non rejoués.

### Passe 43 (`EYES-PASS-43.md`)
- ✅ 04 Iris × 05 Pupille : `iris.pupilFollow` — anneaux, collerette, vides, arcs, constellation, braises, arc-en-ciel et fentes suivent le bord de la pupille (limbe fixe), opt-in, activé sur les 5 familles photo2 ; vérification G/A/S `eye-pupil-follow43.ts`, audit, preuve en pixels. `irisPupilRho` partagé avec `iris-detail.ts`.
- ✅ `ice-star` (noyau 175 → 98 pour 96, bande des étoiles 159 → 130 pour 112) et `fire-halo` (écart de profil 37,7 → 25,9, bande 0,4–0,6 : 0,24 → 0,317 pour 0,47) recalés sous les contraintes des passes 12, 13, 16, 26, 42.
- ✅ 03 Sclère : nouvelle mesure de grain sensible au grain épars (`sclera_grain.py`, références 0,41–1,54, moteur 0,695 → 0,936).
- 🟡 Restent : cœur lilas-blanc d'`ice-star` (pupille un peu grise), luminance d'`ice-star` à 95 pour 103,3, largeur d'étoiles instable au détecteur ; bord de `fire-halo` (41 pour 93, contraint par la part sombre) et bande 0,2–0,4 ; largeurs hors `layers` : arcs et braises étirés en passe 44, le reste (fentes, arc-en-ciel : bornes déjà suivies) ; grain de sclère non mesuré par zone.
- ⬜ Hors yeux, à leurs auteurs : `body-12` / `body-13`, reflet cel des mèches (`hair-lock.ts:114`), empreinte de `first-eye` dans `engine.test.ts` (échoue déjà sur la base) ; cheveux / corps / nez / oreilles / crâne / cou non rejoués.

### Passe 44 (`EYES-PASS-44.md`)
- ✅ 06 Cils : un seul pigment pour les deux rangées (`applyEyeAxes`, `random-eye.ts`) ; 178 yeux sur 400 (visages 1 à 200) avaient > 20 de ΔL* entre haut et bas, 0 après ; règle `lash-rows-same-pigment` (borne interprétée).
- ✅ 04 Iris × 05 Pupille : `followScale` — la largeur radiale des arcs et l'écart des braises suivent la pente locale du suivi de pupille ; vérifications `pupil-follow-width-stretched` (G) et `pupil-follow-band-outside-pupil` (A) ; preuve en pixels à centre identique (±0,2).
- 🟡 Restent : trait de paupière noir sous cils clairs (style non tranché), écart de contraste des cils du bas devenus gris sur peau, cœur d'`ice-star`, bord de `fire-halo`, grain de sclère par zone ; hors yeux : `body-12` / `body-13`, `hair-lock.ts:114`, `first-eye` de `engine.test.ts` (échoue sur la base).

### Passe 45 (`EYES-PASS-45.md`)
- ✅ Génération : `eyeFeatureVariation: 'auto'` (`eye-feature-variation.ts`) — deux latents `wear` (← `persona.age`) et `moist` pilotent les feuilles de `microdetail`, la ligne humide et le relief de la caroncule ; pupille (décentrage nasal, irrégularité, fente, bord), cils (dispersion, `arch` du bas) tirés à part ; +40 feuilles variées (188 constantes sur 428 → 186 sur 466) ; opt-in, octet pour octet sans l'option.
- ✅ Élagage étendu (`eye-lid-prune.ts`, 14 règles) et garde « pas de `microdetail` partiel » ; vérification G/A/S `eye-variation45.ts` (décentrage nasal et humain, cohérence usure / humidité, fini) ; 37 tests ; 78 fichiers rejoués verts ; aucune règle de `verifyEye` en échec en plus (60 visages) ; artefacts `artefacts/eyes-pass45/`.
- 🟡 Restent : `pupil.response` / `lobes` / `multiple`, `lashes.lower.*` hors `arch`, `lids.liner`, `appearance`, `iris.material` non variés ; atomes d'iris des recettes tirés seulement par recette ; plages et seuils interprétés ; 14 % des ridules de canthi remises à 0 par l'élagage ; effet de la variation modéré à l'écran (0,5 à 12 % de pixels selon le levier) ; hors yeux / visage non rejoués.

### Passe 46 (`EYES-PASS-46.md`)
- ✅ Mode `eyeFeatureVariation: 'rich'` (`eye-feature-variation-rich.ts`) : plages d'usure / d'humidité élargies, réponse pupillaire qui suit la lumière, apparence (reflets ↔ humidité, ombre ↔ usure), cils du bas, liner (18 %), atomes d'iris des recettes ; pixels changés : 21 % (`auto`) → 48 % (`rich`) par rapport à l'œil sans variation ; aucune règle de `verifyEye` en échec en plus. Seuils mesurés / dérivés : décentrage (10 références), `WEAR_SPREAD_MAX` = 0,25, `MOIST_WET_DRY_MAX` = 0,17 ; vérification `eye-variation46.ts`, 20 tests, `artefacts/eyes-pass46/`.
- 🟡 Restent : taille réelle explicite (`lod.eyePixels`) pour lever la perte de ridules de 13,8 % (diagnostiquée, correctif partiel : élagage en échelle `STAGED`, gain de production nul), `ppu = 1` de `canthus-lines-visible`, arc interne des ridules dans l'ouverture (≈ 12 % des yeux ronds), `skin-line-parallel-to-lid` / `pupil-follow-shift-visible`, `iris.material.*` sans effet visible, `appearance.contrast / saturation / emission / glow` non lus par l'œil, cils du bas peu visibles, bornes élargies non mesurées sur références, décalage vertical de la pupille non adopté, règle pair `pupils-consensual` absente, body-12 / body-13, hors yeux non rejoués.

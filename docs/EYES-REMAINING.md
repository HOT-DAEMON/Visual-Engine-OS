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
- ❔ Régions, collarette, fibres, cryptes, anneaux (EYE-04A→G, J, K, N) : `iris.detail` existant, non audité. ⬜ Relief stromal (04K) réel (normales).
- 🟡 `blend` limité à normal / multiply / screen, **émulés** par pré-mélange avec la couleur dominante (pas de `mix-blend-mode` en SVG whitelisté).
- 🟡 Dégradé angulaire : secteurs de 7,5° ; des traînées radiales fines peuvent apparaître sur les grands iris (augmenter `stepsFor` si besoin).

## 05 Pupille
- ✅ A, C, D, E, F, G (par `light` explicite), H, I, J. ✅ (passe 21) G : `pupil.response.follow` lie `light` à `LightVector.intensity` (`EYES-PASS-21.md` § 3) ; ✅ (passe 22) `follow` aussi dans les têtes en rotation (`head-3d-eyes.ts`) et `checkEyeAppearance` (`EYES-PASS-22.md` § 1) ; défaut de double application de la réponse lumineuse corrigé ; ✅ (passe 23) règle de vérification dédiée à `follow` dans la tête (`head-follow-*`, 5 contrôles G/A/S, `EYES-PASS-23.md` § 5).
- 🟡 Contours concentriques des profils : traits centrés recouverts par le remplissage — approximation correcte pour opacité 1, pas pour des contours translucides.
- ✅ (passe 21) Le reflet primaire glisse hors des pupilles non rondes (`highlight-clearance.ts`, `EYES-PASS-21.md` § 2) ; ✅ (passe 22) repli au limbe quand aucune place (étoile 0,7, croix 0,6 / 0,7 : recouvrement −95 %). Pupille ronde : le reflet PRIMAIRE à cheval sur le bord est la convention (74 / 76, mesuré), non modifié ; ✅ (passe 23) le reflet SECONDAIRE quitte la pupille de toute forme, ronde comprise (74 yeux sur 74 → 0, `EYES-PASS-23.md` § 1–3).
- ⬜ Mode `fast` du flou de bord (`edge.softness`) : reste un filtre.

## 06 Cils — ✅ (2026-11-15) 10 familles tirées des réfs 12–16, 3 paramètres ajoutés (`bendDeg`, `rootFuse`, `span`), vérification dédiée : voir `EYES-LASHES.md` et `EYES-LASHES-VERIFY.md`. Reste à faire : fin de `EYES-LASHES.md` (écart visuel aplats/dégradés, mèches sur l'iris, cils non adaptés aux yeux très inclinés).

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

## Passes 1 à 13 (références mesurées, cils, iris, galeries) — voir `EYES-REMAINING-2.md`
Archive déplacée telle quelle ; ses points ouverts encore valables sont repris, composant par composant, dans les sections 01 à 09 ci-dessus et dans les passes 14 à 18 ci-dessous.

## Passe 14 (détail : `EYES-PASS-14.md`)
- **Fait** : flous de reflets partagés (ice 18 → 12 filtres), règle `pupil-darker-than-iris` unifiée avec les pixels (`pupilOccludedByStar` ; 30 → 0 avertissement), emerald recalée sur la réf. 07 (part sombre 0,167 → 0,104 ; cellules 50 → 97 pour 105 ; petite pupille à fin halo), test d'identité 300 de `eye-gallery-ext3` réparé (empreinte de tirage vérifiée identique à la passe 10).
- **emerald (07) — non fait** : bulles trop grandes et uniformes, cerclées de sombre (la réf. a des grappes de tailles variées, sans cercle) ; facettes triangulaires étroites et grain turquoise du haut de l'iris ; fentes 16 pour 6 ; luminance 136 pour 129 (en hausse) ; première étoile 0,84 R pour 0,58 ; dérive des fentes 6,9 pour 3,6 °/ρ.
- **`svg-weight`** : 44 yeux sur 100 de la galerie 4 dépassent 140 ko (max 233 ko), de 850 à 1 050 tracés d'iris (facettes, cellules). Mesuré : le temps de rastérisation corrèle à 0,69 avec le nombre de filtres et à 0,39 avec les ko ; médiane 237 ms (lourds) contre 185 ms (légers). Le seuil de 140 ko est un mauvais proxy du coût : à remplacer par une règle composite (filtres, tracés, ko), non fait.
- **Partage de filtres sans gain de temps** : resvg applique le filtre à chaque élément ; pour gagner du temps il faut moins d'éclats flous (`softness`) ou un flou appliqué à un groupe d'éclats, non fait.
- **✅ LOD automatique (résolu en passe 16)** (07) : `lod.eyePixels` n'est calculé nulle part. Il faudrait ajouter l'échelle en pixels de la scène à `CompileCtx` (aujourd'hui : lumière, hôtes, orbites, yeux, sexe du corps) et la composer avec `transform.scale` de l'œil posé ; `null` valant pleine précision, tout œil petit changerait de rendu : les empreintes de non-régression des visages seraient à régénérer. Non touché.
- **⬜ Non retouchés** (inchangés depuis les passes 11–13) : intégration `headTurn.model = 'sphere'` dans `FaceParams`, reflets et pupille non déformés par la projection sphérique, cornée / réfraction réelle, microrelief cutané, bords palpébraux irréguliers, fire (part sombre 0,316 pour 0,373) et ice (fentes 2 pour 4), facettes taillées de 07 fidèles, braises et anneau de 10a, galerie 4 « nouvelles enveloppes » (`circle` / `diamond`, plafond d'aspect 0,8), `svg-weight`.
- **Vérifié** : suite complète sur l'état fusionné avec la branche (221 fichiers) : 4 004 tests verts, 1 échec : `tests/nose-visibility.test.ts` « garde-fou du pivot » (hash d'une tête complète `1401677…` pour `995eb7f…`), **préexistant** : identique sur la branche distante seule (`662e1e7`, passe 5 des oreilles) et avec l'ancien rendu des reflets ; hash non recalé ici, à recaler par la session des oreilles.

## Passe 15 (détail : `EYES-PASS-15.md`)
- ✅ Reflets sous rotation sphérique (preuve en pixels, 3 cas échouaient avant) ; ✅ `svg-weight` remplacé par `svg-cost` (coût mesuré : filtres, ko) ; galerie 4 : 0 avertissement.
- 🟡 `svg-cost` : R² 0,45, ms propres à la machine de calibration, plafond 120 ms non rattaché à un budget de frame ; `filter-budget` (14) inchangé.
- ⬜ Pas de règle `verifyEye` sur les reflets sous rotation (tautologique en géométrie) ; contrôle en pixels seulement, hors `verifyFace`.
- ⬜ **Non touchés** (inchangés depuis la passe 14 ; LOD automatique et braises de 10a traités en passe 16) : emerald (bulles, facettes triangulaires, fentes 16 pour 6, première étoile 0,84 R pour 0,58) ; fire (part sombre 0,316 pour 0,373), ice (fentes 2 pour 4) ; anneau de 10a (facettes et braises : passe 16) ; galerie 4 (`circle` / `diamond`, plafond d'aspect 0,8) ; microrelief cutané (07) ; teinte de style cel de la paire d'yeux.
- ⬜ `scripts/artefacts-eyes-pass14.ts` compte encore l'identifiant `svg-weight` (supprimé) : ses compteurs de cette règle restent à 0.

## Passe 16 (détail : `EYES-PASS-16.md`)
- ✅ LOD automatique (iris, microdétails, `verifyEye`) · ✅ bords palpébraux irréguliers (`microdetail.edge`) · 🟡 cornée (`cornea` : réfraction, halo) · ✅ atomes `shard`, `dust`, `sizeSpread`, `rim`, braises `lance` / `scatter` (tous opt-in).
- ✅ fire : part sombre 0,316 → 0,360 (réf. 0,373). 🟡 emerald : bulles variées et éclats, **métriques maintenues, non améliorées** (part sombre 0,104 → 0,080 pour 0,101 ; étoiles 0,343 pour 0,312 ; luminance 136 pour 129). `rim` 0,65 imposé par le détecteur d'étoiles.
- ⬜ ice (fentes 2 pour 4) · ⬜ emerald : fentes 16 pour 6, première étoile 0,84 R pour 0,58, 54 cellules pour 105, poussière peu visible · ⬜ fire : anneau 10a en halo large avec rayons.
- ⬜ Cornée : fibres historiques et cellules non réfractées ; mesure de pupille en pixels inutilisable sur pupille claire (feu : 0 px) ; haze discret à l'écran ; `cornea` sans effet sur les reflets (voulu).
- ✅ (passe 17) Bords : cils, pli et caroncule suivent le tracé perturbé. ✅ (passe 17) Poids SVG remesuré : voir `EYES-PASS-17.md` §5.
- Vérifié : tous les tests `*eye*` + 30 autres fichiers ; 1 échec préexistant (`nose-visibility`) ; suite complète de 233 fichiers **non exécutée**.

## Passe 17 (détail : `EYES-PASS-17.md`)
- ✅ Bord irrégulier suivi par cils, pli (×0,6), caroncule, ligne humide, liseré et ombre des paupières (`eyeEdges` source unique) · ✅ LOD des cils (couverture d'encre conservée) · ✅ LOD sensible à la rotation de tête (`apparentWidthRatio`, modèle `sphere`).
- ✅ EYE-07G `microdetail.canthusLines` (4 paramètres, preuve en pixels, fini flat conservé) · ✅ paire d'yeux : fini, présence et force des microdétails (6 → 9 contrôles) · ✅ outils d'artefacts mutualisés.
- ⬜ Rotation : `iris-meets-opening` et `highlights-confined` échouent à lacet 60° + azimut 22° (préexistant, vérifié sur la passe 16) ; LOD du modèle `flat` de rotation non traité.
- ⬜ Plis des canthi : pas de pli de la paupière inférieure ni de lien avec l'âge ou l'expression ; teinte propre à la peau seulement (pas de cohérence mesurée avec le style cel de la tête).
- ⬜ Reste de la passe 16 inchangé : emerald (fentes, première étoile, cellules), ice (fentes 2 pour 4), fire (anneau 10a), cornée (fibres non réfractées, pupille claire non mesurable), microrelief cutané ; tête de graine 23 à 25° : 16 Mo de SVG, à expliquer.
- Vérifié : suite complète exécutée fichier par fichier (46 fichiers yeux / cils / liner + 190 autres) ; 1 échec préexistant (`nose-visibility`, hash `e27bacc…` identique sur le code de la passe 16). Plis de canthus : invisibles sur une tête entière (œil < 70 px → LOD), lisibles en gros plan.

## Passe 18 (détail : `EYES-PASS-18.md`)
- ✅ `iris-meets-opening` et `highlights-confined` à lacet 60° / azimut +22° : cause A = vérification qui mesurait l'iris non comprimé (`applyTurnAbout`, `turnedHalfExtents`, partagés avec le rendu) ; cause B = centre d'iris qui ignorait la matrice (`irisCenter(eye, g, jac)`). 9 yeux sur 20 à iris < 0,2 → 0 ; centre hors de l'ouverture 2 → 1. Preuves : `artefacts/eyes-pass18/`.
- ✅ Cause des 16 Mo (tête de graine 23 à 25°) : cheveux (`densify` à 0,002 W sur les mèches posées + clip de reflet de 166 528 segments), pas les yeux ; la tête chauve pèse 0,75 Mo. ⬜ Non corrigé (moteur de cheveux, tests à empreintes) ; piste dans `EYES-PASS-18.md` § 3.
- ✅ Plis des canthi sur une tête : LOD mesuré (`fine` 0 / 0,35 / 1 à 40 / 120 / 245 px) ; ⬜ restent discrets même à 245 px, pas de réglage d'opacité par taille.
- ⬜ Rotation : 1 cas sur 20 à 60° (almond très haut + regard baissé, hypothèse de cisaillement non mesurée) ; `gazeT` absent de la mesure de l'iris ; cils et liner non recalculés anisotropiquement ; LOD du modèle `flat`.
- ⬜ Inchangés depuis les passes 16–17 (non touchés ici) : emerald (fentes, première étoile, cellules), ice (fentes 2 pour 4), fire (anneau 10a), cornée (fibres non réfractées), microrelief cutané (07D), cohérence de teinte avec le style cel de la tête, ⬜ suite complète du dépôt et `npm run regress` non exécutés.

## Passe 19 (détail : `EYES-PASS-19.md`)
- ✅ `faceIsCel` (définition unique), `RandomFaceOptions.eyeFinish` (`shaded` / `flat` / `cel` ; `auto` accorde tête et yeux dans les deux sens, opt-in, visages par défaut identiques à l'octet), règle `eyes-finish-matches-head` (avertissement) ; mesure : 14 têtes lisses à yeux d'encre sur 120 visages des galeries étendues sans `auto`, 0 avec ; correction de `eyes-same-finish` (valeur par défaut `'painted'` hors énumération).
- ⬜ La tête cel n'est pas plate : grain de peau (`texture: grain`), blush et cheveux gardent leurs dégradés ; le terminateur d'ombre dur et les ovales de reflet plats de la peau cel rendent la tête « cel » obtenue par `auto` sur les yeux d'encre PAS meilleure à l'œil (planche 02). Chantier du moteur de peau, non touché.
- 🟡 Fini `cel` (flat + ombre portée dure, `EYES-PASS-19.md` §2b) : l'ombre de paupière existe en aplat ; ⬜ limbe, fibres, bord dentelé, virage chaud (jaune → orange) et scission nette de l'iris en deux tons de la réf. 01 non reproduits ; profondeur (0,45) et opacité (0,4) estimées, non ajustées à une mesure.
- ⬜ Inchangés depuis la passe 18 (non touchés ici) : rotation (1 cas sur 20 à 60°, cils et liner non recalculés anisotropiquement, LOD du modèle `flat`), emerald / ice / fire, cornée (fibres non réfractées), microrelief cutané (07D : à reconsidérer, le style cel des références n'en a pas), enveloppes non auditées (01/02), 16 Mo de cheveux (hors yeux).
- Vérifié (avec `cel`) : 50 fichiers de tests verts (38 `eye-*` hors `eye-gallery-ext4` + 12 fichiers de visage / vérification) ; `npm run regress` EXIT 0, 4 cas « close » préexistants, valeurs identiques à l'ancien code. ⬜ Suite complète (250 fichiers) **non exécutée** ; `eye-gallery-ext4`, cheveux, cou et corps non rejoués.

## Passe 20 (détail : `EYES-PASS-20.md`)
- ✅ **Audit des paramètres orphelins** (`scripts/lib/eye-param-audit.ts`, `tests/eye-pass20-audit.test.ts`) : 268 feuilles de `EyeSpec`, 0 orphelin ; 6 l'étaient (`appearance.opacity`, `reflection.intensity` / `size`, `shading.mode` / `castShadow` / `highlightBand`), désormais lus par `render/eye/appearance-levers.ts`, avec preuve en pixels (`eye-pass20-levers.test.ts`) ; œil par défaut identique à l'octet (SHA-256 de 120 yeux de galeries).
- ✅ Vérification G/A/S des leviers (`src/verify/eye-appearance.ts`) : bande hors de la pupille (géométrie), opacité lisible et reflets bornés (anatomie), levier visible à la taille de rendu (style) ; règle de fini de la paire accordée au fini effectif.
- 🟡 L'audit est une condition NÉCESSAIRE (le SVG change), pas une preuve de beauté ; 9 paramètres ne se voient que si un voisin est allumé (consignés dans `rapport.json`). `appearance.gradient` (tableau) n'est pas balayé.
- 🟡 Bande de lumière : discrète à l'échelle d'une tête entière (œil ≈ 90 px) ; croissant sur l'iris seulement (pas de bande sur la sclère ni la cornée) ; le côté suit `direction2D(L)` de la lumière de la scène.
- ⬜ **Fini `cel` sur une tête entière** (constaté sur les planches de la passe 20, identique à l'octet avec `finish: 'cel'`, donc hérité de la passe 19b) : un arc fin de pli de paupière paraît détaché au-dessus de l'ouverture ; les yeux de la graine 7 paraissent divergents. Non investigué.
- ⬜ Non touchés, inchangés depuis la passe 19 : rotation (1 cas sur 20 à 60°, cils et liner non recalculés anisotropiquement, LOD du modèle `flat`), reflet primaire qui masque les pupilles non rondes, `light` de pupille non liée à `LightVector.intensity`, audit des enveloppes 01 / 02, emerald / ice / fire, cornée (fibres), microrelief 07D.

## Passe 21 (détail : `EYES-PASS-21.md`)
- ✅ Fini `cel` : l'arc de pli est rattaché à la paupière par un aplat dur (`celCreaseFill`) ; ✅ reflet primaire hors des pupilles non rondes ; ✅ `pupil.response.follow` (lumière de scène → pupille) ; règles `verifyEye` : `highlight-clear-of-pupil`, `highlight-keeps-light-side`, `cel-crease-readable`.
- ✅ `regress` relancé : changement voulu du reflet des pupilles en fente, 25 références mises à jour (`EYES-PASS-21.md` § 4) ; tests `*eye*` (67 fichiers) et `hair-*` (60 fichiers) verts avant rebase. ⬜ Suite complète du dépôt non exécutée.
- ⬜ Non touchés, inchangés depuis la passe 20 : bande de lumière discrète sur tête entière, cas à 60° de lacet (1 sur 20), audit des enveloppes 01 et 02, emerald / ice / fire, cornée, cils et liner non recalculés anisotropiquement.
- ⬜ Hors yeux, signalé : `src/hair-grammar/profiles/bob.ts` (clé dupliquée dans un littéral, erreur `tsc` amont, non corrigée ici) ; `scripts/artefacts-figure-perf.ts` (chemin `/tmp/orig`, erreur `tsc` amont).

## Passe 22 (détail : `EYES-PASS-22.md`)
- ✅ `follow` dans les têtes en rotation et `checkEyeAppearance` ; ✅ double application de la réponse lumineuse corrigée (pupilles non rondes) ; ✅ reflet primaire : repli au limbe sur les grandes pupilles non rondes. `regress` EXIT 0 (0 changé).
- ⬜ Pupille ronde : reflet à cheval sur le bord (74 / 76), convention conservée ; dégager = choix de style + régénération de toutes les références, à trancher.
- ⬜ NON TRAITÉS dans cette passe : bande de lumière discrète sur tête entière, cas à 60° de lacet (1 sur 20), audit des enveloppes 01 et 02, emerald / ice / fire, cornée (fibres), microrelief cutané (07D), cils et liner non recalculés anisotropiquement, reflet secondaire non dégagé.
- ⬜ Hors yeux, signalé, non corrigé : `src/hair-grammar/profiles/bob.ts` (clé dupliquée, erreur `tsc` amont), `scripts/artefacts-figure-perf.ts` (chemin `/tmp/orig`).

## Passe 23 (détail : `EYES-PASS-23.md`)
- ✅ Reflet secondaire hors de la pupille (chemin historique et liste, ancrage lumière) : 74 yeux sur 74 → 0 ; 4 contrôles G/A/S (`secondary-*`) ; `regress` EXIT 0 (34 cas exact / close) ; 59 fichiers de tests yeux verts.
- ✅ Règle `follow` dans la tête 3D (`verify/head-eyes-follow.ts`) ; `eyePupilContours` source unique des contours de pupille (rendu de tête et règle).
- ⬜ NON TRAITÉS dans cette passe : bande de lumière discrète sur tête entière, cas à 60° de lacet (1 sur 20), audit ligne à ligne des enveloppes 01 et 02, emerald / ice / fire, cornée (fibres), microrelief cutané (07D), cils et liner non recalculés anisotropiquement.
- ⬜ Reflet secondaire ancré à l'IRIS (familles photo, étoiles) : position = donnée de la famille, non dégagée de la pupille (voulu) ; le contrôle `secondary-*` n'est émis que pour l'ancrage lumière.
- ⬜ `follow` : pas de contrôle en pixels sur la tête entière (valeurs et aires seulement) ; la plage [0,15 ; 0,75] est une borne humaine, les styles stylisés avertissent.
- ⬜ Hors yeux, signalé, non corrigé : `src/hair-grammar/profiles/bob.ts` (clé dupliquée, erreur `tsc` amont), `scripts/artefacts-figure-perf.ts` (chemin `/tmp/orig`), `scripts/body-refs/hand-shot.ts` et `scripts/hair-grammar/artefacts-pass13.ts` (variables inutilisées, erreur `tsc` amont).

## Passe 24 (détail : `EYES-PASS-24.md`)
- ✅ Rotation à 60° / 70° : centre d'iris = projection exacte sur la sphère + rappel dans le contour dessiné ; 0 échec sur 480 poses (avant : 3 à 60°, 10 à 70°).
- ✅ Cils et liner : épaisseur anisotrope (`ribbonWidthFactor`). ✅ `pointInPolygon` et `irisShareInOpening` : une seule définition (trois copies supprimées).
- 🟡 Bande de lumière : largeur relevée à 1,6 px sur les petits iris (`bandWidth`) ; gain mesuré mais subtil (écart moyen 29 → 72 sur les pixels touchés) : pas d'opacité adaptative.
- ⬜ **Non traités dans cette passe** : audit ligne à ligne des enveloppes 01 / 02 ; emerald / ice / fire ; cornée ; microrelief (07D) ; règles `verifyEye` dédiées au centre d'iris sous rotation et à l'épaisseur anisotrope (couvertes par `tests/eye-pass24.test.ts` seulement).

## Passe 25 (détail : `EYES-PASS-25.md`, audit : `EYES-PASS-25-AUDIT.md`)
- ✅ Épaisseur anisotrope du bord libre, de l'aile et du sourcil (`lid-stroke.ts`, plancher 0,25) : effet nul à 30°, net à 70° ; aucune règle `verifyEye` dédiée (un seuil ne distingue pas l'ancien du nouveau à 45° : médiane 0,993), preuve en pixels.
- ✅ Plica semilunaris (02D), paupière inférieure (01C / 01F), projection cornéenne (03G) : opt-in, rendu par défaut inchangé (`regress` EXIT 0, 26 exacts + 8 « close »), 25 tests dont des preuves en pixels, 14 règles G / A / S dans `verify/eye-periocular.ts`.
- ✅ Bug corrigé : `NaN` du pli inférieur (arrondi flottant), révélé par l'audit des orphelins (278 feuilles, 0 orphelin pour un corpus ≥ 4).
- 🟡 La projection cornéenne laisse paraître ~12 % de son effet sous 0,95 du rayon de l'iris (bord translucide, mesuré) ; elle est inerte en fini `flat` (la règle `projection-flat-inert` le signale). À échelle d'une tête entière, bourrelet, pli et plica font moins de 2 px (planche 04 : lisibles à l'œil nu seulement en gros plan).
- ⬜ NON TRAITÉS : emerald / ice / fire ; cornée 03C / 03E / 03H (fibres réfractées) ; microrelief cutané (07D) ; ~20 contrôles 01 / 02 sans feuille (bombement, tension de la paupière inférieure, netteté et profil des bords, longueur du pli, enveloppe périoculaire, etc.).
- ⬜ Vérifications NON exécutées : environ 150 fichiers de tests hors yeux (sandbox à 1 CPU) ; `face-engine-verify` a dépassé 90 s sans verdict. Les ~48 fichiers yeux et 13 suites de composition tête + yeux sont verts.
- ⬜ Préexistant, signalé : `tests/engine.test.ts` (empreinte de `first-eye`) échoue sur `784cd49` non modifié ; erreurs `tsc` d'autres auteurs (`artefacts-figure-perf.ts`, `hand-shot.ts`, `artefacts-pass13.ts`).

## Passe 26 (détail : `EYES-PASS-26.md`)
- ✅ emerald et fire recalés sur le **profil radial** mesuré des réfs 07 / 10a (écart 49,6 → 35,1 et 48,4 → 31,5) ; `facets.depth` / `facets.lit` (facettes à contre-jour / plein jour) ; rosaces par `accent` ; rebord d'emerald plus noir ; 10 tests, planches 01–04.
- ⬜ **ice non amélioré** (écart 69 : halo des six étoiles calibrées à 0,39 R ; séparer taille et halo) · ⬜ emerald : part sombre 0,049 / 0,101, rebord 72–86 / 101–106, facettes trop grandes, bulles trop nettes · ⬜ fentes radiales (04), cellules de fire/ice
- ⬜ NON TRAITÉS : cornée 03C / 03E / 03H (fibres réfractées) ; microrelief cutané (07D) ; ~20 contrôles 01 / 02 sans feuille ; suite complète (~150 fichiers hors yeux) et `face-engine-verify` non relancés (1 CPU) ; `tests/engine.test.ts` (empreinte de `first-eye`) à vérifier sur base non modifiée.

## Passe 27 (détail : `EYES-PASS-27.md`)
- 🟡 ice : diagnostic mesuré, **recette inchangée**. La « taille » des étoiles est celle de leur corps blanc (les lames ne comptent pas) ; le flou `softness` du helper `flare` rogne ce corps et étale un voile, ce n'est pas un halo. Un corps net donne 69 → 51,8 mais casse luminance (83,9 pour 103 ± 10) et cellules (79 pour ≤ 62).
- ⬜ ice : il manque l'atome des **six pétales sombres** (vides angulaires) ; piste en § 4 de `EYES-PASS-27.md`. Rebord lumineux (réf. 101–117, moteur 30–49) et étincelles colorées non faits.
- ⬜ (non traités en passe 27, repris en passe 28) : emerald, cornée, microrelief, contrôles 01 / 02, règles dédiées.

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
- 🟡 mesure sur références : bord libre inférieur ≈ 0,052 × l'ouverture (réf. 01, 4 colonnes) ; **toutes les valeurs des trois feuilles restent réglées à l'œil**. ⬜ sur tête à l'échelle 1 (œil < 140 px) seuls l'enveloppe, l'orbite et le raccord se lisent ; l'orbite est un volume doux (ellipses à gradient), pas un modelé osseux ; pas de patte d'oie couplée à `compression`.
- ⬜ emerald (`outer.tension`, `epicanthus.curvature` sans effet ; bulles, étoiles) et ice non touchés ; `engine.test.ts` (`first-eye`) échoue déjà sur `59d4807` ; ~230 fichiers hors yeux non rejoués.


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

## Passes 1 à 13 → `EYES-REMAINING-2.md` ; passes 14 à 27 → `EYES-REMAINING-3.md` ; passes 28 à 46 → `EYES-REMAINING-4.md`
Archives déplacées telles quelles ; leurs points ouverts encore valables sont repris, composant par composant, dans les sections 01 à 09 ci-dessus et dans la passe 47 ci-dessous.

### Passe 47 (`EYES-PASS-47.md`)
- ✅ Cils du bas : plus aucun ne s'enfonce dans l'ouverture au-delà de ce que le trait inférieur cache (0,175 th ; 61 sur 914 avant) ; règle `lower-lash-bodies-hidden-by-lid`, contour partagé `lash-outline.ts`.
- ✅ 05 Pupille : silhouettes organiques `lens` / `teardrop` / `heart` / `crescent`, `lobes.curve`, bloc `pupil.depth` (cœur, liseré, ombre) ; vérification `eye-pupil47.ts`.
- ✅ 02 Canthi : `canthi.inner.tilt` (inclinaison de la caroncule). ✅ `eyePreset: 'full'` branche le moteur riche au tirage de visages ; variation de pupille / reflets / canthus dans le mode `rich`.
- ⬜ Paupières « trop géométriques » : aucun nouveau rendu de la marge palpébrale (seul le preset active les leviers existants). ⬜ Caroncule « dégagée de l'enveloppe » : seule l'inclinaison est faite, le trait supérieur épais recouvre encore le coin interne de certaines enveloppes.
- ⬜ Nouvelles références (`references/eyes` : 46 images) non ré-extraites pixel par pixel ; iris : variété par recomposition seulement. ⬜ Reflets variés non relus visuellement sur un large échantillon. ⬜ Les têtes en rotation (`head-turntable/eye-host-tex.ts`) peignent une version simplifiée de l'œil : ni pupille organique ni caroncule inclinée.
- ⬜ Erreurs préexistantes inchangées : `inner-lake-inside-opening`, `outer-corner-inside-opening`, `lashes-point-away-from-eye`, `pupil-effective-in-iris` (12 yeux sur 200 en preset full) ; empreinte `first-eye` de `engine.test.ts` (échoue sur la base).

### Passe 48 (`EYES-PASS-48.md`)
- ✅ 01 Paupières : `lids.edge.innerClear` (pointe au canthus interne, caroncule dégagée) et `tarsalPeak` (tarse renflé) ; tirés dès 60 px d'œil. ⬜ marge palpébrale (bande claire sous le trait), pli supérieur plus explicite.
- ✅ 04 Iris : atomes `iris.detail.flower` (réfs 30 / 33 / 34) et `iris.detail.halftone` (réf. 44), variés en mode `rich` (≈ 26 %). ⬜ mesure pixel par pixel de ces références ; réfs 35 à 46 (boussole 41, croissants 45) non exploitées.
- ✅ Têtes en rotation : `HostEye.look` (fleur, trame, profondeur de pupille, reflets ronds, profil du bord). ⬜ miroir du côté gauche, cils et caroncule inclinée de l'hôte.
- ✅ Vérification `eye-lids48.ts`, `eye-iris48.ts` (géométrie / anatomie / style). ⬜ reflets non relus sur un large échantillon, erreurs préexistantes de `verifyEye`, fichiers hors yeux non rejoués.
- ⬜ Pupilles multiples (3 disques) encore noires et plates : à rendre organiques comme les pupilles simples de la passe 47.

### Passe 49 (`EYES-PASS-49.md`)
- ✅ 04 Iris : 4 familles à part (réfs 41, 44, 45a, 45b), mesurées, variées dans la famille ; atome `emblem` ; iris de la réf. 10 varié (constellation, braises). ✅ trame (réf. 44) = son propre iris. ⬜ fleur (réfs 30 / 33 / 34) encore greffée sur d'autres iris : à convertir en famille à part.
- ✅ 05 Pupille : pupilles multiples organiques (`taper`, `aim`, `scatter`, `satellite`, `orbit`), cœur et liseré par pupille ; vérification `eye-pupil49.ts`. ⬜ pont organique entre pupilles ; pupilles multiples non relues sur un large échantillon.
- ⬜ Réfs 35 à 40, 42, 43, 46 non exploitées (la 42 montre des pupilles en points et une roue). ⬜ Centre / rayon d'iris des réfs 41 / 44 / 45 annotés à la main ; aucun reflet mesuré.
- ⬜ Les nouvelles familles n'existent que dans le mode `rich` (pas dans les galeries d'identités). ⬜ Tête en rotation : `eye-host-tex.ts` ne connaît ni `emblem` ni pupilles organiques ; miroir de la fleur, cils et caroncule de l'hôte non faits.
- ⬜ 01 Paupières : marge palpébrale (bande claire sous le trait), pli supérieur plus explicite. ⬜ Fini `flat` : aucun atome d'iris (les artefacts de rotation imposent l'ombré).
- ⬜ `halftone-dot-px` : corrigé par élagage, non mesuré sur les 80 yeux ; ⬜ resvg : cause exacte du plantage non isolée (seuil étoile ≥ 0,84 + reflet graphique).

### Passe 50 (`EYES-PASS-50.md`)
- ✅ 04 Iris : 13 familles à part (réfs 30, 33, 34, 36a / b / c, 37, 38, 40, 42a, 42c, 43, 46), mesurées, variées dans la famille ; fleur = 3 familles, **greffe supprimée** ; atome `motifs`, `flower.whorl`, `pupilStyle`. ⬜ réfs 35 et 39 sans iris ; sous-iris pluie et neige de la réf. 42 ; contour d'iris festonné de la réf. 37 (le liseré est dessiné dans un disque rond) ; la roue (42a) a des évidements ronds, pas les branches triangulaires de la référence (passe 51).
- ❌ 01 Paupières : marge, double pli, fard et 14 familles d'enveloppe **retirés en passe 51** (rendu refusé). Les silhouettes tracées sur références sont faites (passe 51).
- ✅ Fini `flat` : les motifs sont dessinés. ⬜ fibres, lueurs et dégradés d'iris restent retirés en `flat`.
- ✅ Têtes en rotation : motifs et couronne de la fleur. ⬜ pupille en étoile / remplissage de famille, miroir de la fleur, cils, caroncule et emblème de l'hôte .
- ✅ Vérification des motifs (`eye-motifs50.ts`). ⬜ bornes interprétées (aucune référence ne les mesure).
- ⬜ Reflets des réfs 41 / 44 / 45 mesurés (JSON) mais non adoptés. ⬜ `halftone-dot-px` non mesuré sur les 80 yeux ; ⬜ resvg : cause du plantage non isolée (étoiles toujours plafonnées à 0,72).
- ⬜ Têtes : les familles forcées n'ont pas été comparées à un échantillon large de têtes naturelles (4 seulement).
- ⬜ Non rejoués : fichiers hors yeux (cheveux, corps, nez) ; `face-variety` (2 échecs préexistants) ; passe 46 (2 délais dépassés, préexistants).

### Passe 51 (`EYES-PASS-51.md`)
- ✅ 01 Enveloppes : 20 familles relevées pixel par pixel (réfs 13, 14, 33, 34, 36a, 38), paupières continues, composition haut / bas / pli ; iris « photo 4 » retravaillés.
- ⬜ Couleur : seule l'encre sombre est reproduite (et le rouge de la réf. 38) ; liner rose (33), ombre lavande (14), pupilles et dégradés d'iris des références 13 / 14 non repris.
- ⬜ Références non relevées en enveloppe : 12, 16, 17, 35 (aquarelle), 37, 42, 45 (yeux fermés). Aucune forme d'œil fermé.
- ⬜ Cils d'un œil tracé : dessin fixe (ni mèches, ni courbure, ni dégradé réglables) ; liner, plis et marge procéduraux sans effet dessus.
- ⬜ Recombinaisons : certaines superposent deux plis voisins ; tirage sans jugement esthétique au-delà des proportions, jamais relu sur un large échantillon.
- ⬜ Points d'ouverture et iris posés à la main ; fidélité mesurée contre le masque extrait, pas l'image brute.
- ⬜ Têtes en rotation (`head-turntable`) : ni enveloppes tracées, ni modelé des motifs et pétales.
- ⬜ Les nouvelles formes n'existent que sur les visages en mode `rich` / preset `full` et par `shape.style` / `shape.ink`.
- ⬜ Sclère ombrée par le moteur alors que les références ont un blanc franc.
- ⬜ Spec universelle : seule la couverture par feuille jusqu'au pixel est faite (`EYES-COVERAGE-PIXELS.md` : suspects à examiner un par un) ; états combinés et masques par composant non faits.
- ⬜ Les points ouverts des sections 01 à 09 et des passes 47 à 50 non cités ici n'ont pas été traités.

### Passe 52 (`EYES-PASS-52.md`)
- ✅ Résout de la passe 51 : liner / fard / ombre lavande, cils tracés réglables, plis doublés, formes dans le pipeline par défaut, sclère franche, couverture au pixel.
- ⬜ **Yeux fermés** : aucune forme (réfs 38 droite, 42c, 45).
- ⬜ **Têtes en rotation** (`head-turntable`) : ni enveloppes tracées ni habillage ; seuls les nouveaux motifs d'iris y passent.
- ⬜ Encre : petits jours restants sur `doll`, `hooded`, `feline` ; fard à paliers visibles, très pâle sur `hooded`.
- 🟡 Iris encore en deçà des références : lune (cratères durs), flammes (pas d'éclaboussures), givre (grain trop régulier), fleurs sans texture peinte.
- ⬜ Iris en aplats et pupilles ovales des réfs 13 / 14 ; reflets groupés de la réf. 14 ; sous-iris pluie et neige de la réf. 42 ; réfs 35 et 39 sans iris.
- ⬜ Références non relevées en enveloppe : 12, 16, 17, 35, 37, 42, 45.
- ⬜ Spec universelle (`EYES-UNIVERSAL-COVERAGE-SPEC.md`) : états combinés et masques par composant non confrontés.
- ⬜ Coût de génération (~20× avec le défaut) ; `verifyEye` sans cache.
- ⬜ Vérification : pas de règle dédiée à la déformation des cils ni à la fidélité des couleurs ; recombinaisons non jugées sur un large échantillon.
- ⬜ Suite complète non rejouée d'un bloc ; fichiers sans rapport avec les yeux ou les visages non relancés.

### Passe 53 (`EYES-PASS-53.md`)
- ✅ Résout de la passe 52 : yeux fermés (avec la forme des cils), familles d'iris dans le pipeline par défaut, grain / éclaboussures / textures, roue à évidements anguleux, iris des têtes en rotation (fond, grain, ornements).
- ⬜ Familles 04, 07, 08a, 10a, 10b à retravailler sans dégrader leurs mesures calibrées.
- 🟡 Encore en deçà des références : 05 (reflets du ciel), 06 et 09 (arabesques), 36c, 42c.
- ⬜ Réfs 11, 18 à 29, 31, 32, 35, 39 sans famille d'iris ; sous-iris pluie et neige de la réf. 42.
- 🟡 Yeux fermés : second trait fin sous la ligne sur certaines formes tracées (`keen`, `glamour`) ; cils moins fournis qu'ouverts sur `upswept`, `feline`, `hooded` ; aucune transition animée (mi-clos → clos).
- ⬜ Têtes en rotation : mèches (`filaments`) non peintes.
- ⬜ Variantes : tirage sans jugement esthétique ; certaines combinaisons chargent l'iris.
- ⬜ Spec universelle : matrices multi-résolutions (§ 7) et par contexte (§ 8) non faites.
- ⬜ Suite complète non rejouée d'un bloc après les derniers changements.

### Passe 54 (`EYES-PASS-54.md`)
- ✅ Résout de la passe 53 : références 11, 18 à 29, 31, 32, 35, 39 et pluie / neige de la 42 avec leur famille ; variantes jugées ; détails fins sur 04, 07, 08a, 10a ; mèches et emblème en rotation.
- ⬜ 04 Iris : 10b non retravaillé ; `gold-gem`, `rain-ring`, `koi-flame`, `kaleido-star` encore éloignés de leur référence (ΔE ≈ 19 à 20) ; flammes peu peintes (`dragon-ember`), mosaïque moins dense (25), lavis sans grain d'aquarelle (35).
- ⬜ Juge : borne la charge, ne juge ni la composition ni le contraste ; bornes interprétées, non mesurées.
- ⬜ Vérification : le budget par rapport à la famille n'est contrôlé que si on lui donne la famille d'origine (pas dans `verifyEye`).
- ⬜ Rotation : braises, facettes, fentes, constellation et bulles toujours propres à la face ; reflets en losange et en étoile non peints ; ligne humide, microdétail, périoculaire absents ; caroncule absente à 90° ; cils des formes tracées non portés.
- ⬜ Audit universel (`EYES-UNIVERSAL-AUDIT-54.md`) : § 3 et § 9 non traités, § 5, 7, 8, 10, 11 partiels.
- ⬜ Enveloppes, cils, canthi : non retravaillés dans cette passe.

### Passe 55 (`EYES-PASS-55.md`)
- ✅ Résout de la passe 54 : 10b, `gold-gem`, `rain-ring`, `koi-flame`, `kaleido-star` retravaillés ; en rotation ligne humide, microdétail, périoculaire, calques d'iris, constellation ; § 9 (graphe des relations).
- 🟡 04 Iris : ΔE encore entre 15,6 et 20,9 ; 10b bande 0,45–0,6 trop sombre ; `koi-flame` presque inchangé en mesure.
- 🟡 Rotation : cyan d'`ice-star` plus pâle que de face ; `gold-gem` perd sa mosaïque ; halos flous des calques non portés ; caroncule entre 50° et 80° non vérifiée.
- ⬜ Rotation : braises, facettes, fentes, bulles, reflets en losange et en étoile, cils des formes tracées.
- ⬜ Audit universel : § 3 (catalogue par famille) ; § 5, 7, 8, 10, 11 toujours partiels.
- ⬜ Enveloppes (formes d'yeux), cils, canthi : non retravaillés.
- ⬜ Vérification pixels : yeux fermés et tournés non couverts ; avertissements de style non corrigés.
- ⬜ Tests : les échecs préexistants listés dans `EYES-PASS-55.md` restent à corriger.

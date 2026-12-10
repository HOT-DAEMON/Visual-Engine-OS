# Nez : ce qui n'est PAS fait (suite de `docs/NOSE-REFS.md`, `NOSE-UNDERVIEW.md`, `NOSE-UNDERVIEW-CALIB.md`, `NOSE-REFS-03-05.md`, `NOSE-UNDERVIEW-LIT.md`)

Légende : ✅ fait et prouvé · 🟡 partiel · ⬜ non fait. Rien ici n'est prétendu fait ailleurs. Mise à jour du 18 nov. 2026 (section finale ; voir `NOSE-YAW-BOUNDS.md` et `NOSE-PRINCIPLES-AUDIT.md`) ; le reste date du 15 nov. 2026, 2e passe (voir `NOSE-BASE-MASS.md`, `NOSE-NOSTRIL-SLIT.md`, `NOSE-ASPECT-CEILING.md`, `NOSE-ARCHETYPE-WIRING.md` et `NOSE-MATERIAL.md`).

## Références
- ✅ `04.jpg` : traits de narines quantifiés (9 traits, majorant, `measures-04-nostrils.json`) ; quantifiée (ellipse + triangle) et désormais aussi **dans le repère propre de l'ellipse** (roulis compensé, nez à orientation ambiguë 7 et 8 exclus).
- ✅ `03.jpg` quantifiée (11 paires de narines sur 15 nez, un amas de deux nez fusionnés détecté et exclu) ; `05.jpg` quantifiée (grille 6 × 4, 16 paires de narines). Limites : `NOSE-REFS-03-05.md`.
- ✅ `02.jpg` quantifiée (8 nez au trait ; seul le L/H de la boîte est robuste, médiane 0,59 : `NOSE-ASPECT-CEILING.md` §4). 🟡 `01.jpg` : 17 amas valides sur 21 après contrôle visuel, L/H seulement ; narines, lobule et reflet de pointe NON mesurés (§5).
- ⬜ **Rougeurs de `05.jpg` : impossibles** (dessin au graphite en gris, aucune teinte). La moucheture mesurée est un proxy bruité (5.2 et 3.2 faux positifs probables).
- ⬜ Rapport lobule/base de `04.jpg` : seul le rapport triangle/ellipse est mesuré, pas la taille du lobule seul.
- 🟡 Planche 06 : **ajustement global v3** (`NOSE-PLATE06-GLOBAL.md`). ✅ Plat-trapèze reproduit (résidu 0,134 < 0,15, L/H 1,228) et exporté ; pyramide 0,071 et cloche-ailes 0,099. ⬜ Ellipse large (0,398) et losange (0,269) **toujours non reproduits** : leur L/H de référence (1,60 et 1,52) dépasse le plafond 1,399 de la silhouette de face.
- ✅ Le plafond 0,825 : **cause établie** (évasement à sa borne, largeur ≤ 0,28, `root.height` non exploré, longueur sous le plancher de zone inerte) ; plafond réel 1,40 ; ellipse large (1,60) et losange (1,52) hors de portée d'une silhouette de face qui part de la racine. Archétypes réajustés.
- ✅ Archétypes branchés dans le générateur aléatoire par l'option **opt-in** `noseArchetype` (`'pyramide' | 'cloche-ailes' | 'plat-trapeze' | 'random'`) : étude chiffrée, silhouette identique en `classic` et `structured` (écart de L/H < 0,002 sur 40 graines), preuve visuelle sur têtes complètes : `NOSE-ARCHETYPE-WIRING.md`. ⬜ Non activé par défaut (aucune graine existante ne change) ; ✅ Couplage nez → `round-dome-centered` **expliqué** (`NOSE-DOME-COUPLING.md` : hauteur d'oreille → mèches → rentrage `tuckBase`) ; ⬜ 1 visage sur 24 en pyramide échoue encore cette règle avec les archétypes v3 (aucun seuil relâché, aucun code de cheveux modifié).

## Calibration de la vue de dessous
- ✅ Défaut corrigé : le tangage n'est plus libre (identifié sur 2 observables), roulis compensé, erreurs normalisées, leave-one-out, comparaison à la médiane et à une régression, identifiabilité mesurée.
- ⬜ **Résultat négatif non résolu** : aucun jeu de constantes ne rend le modèle prédictif (LOO 1,09 contre 1,12 pour la médiane ; 1,35 contre 1,04 sur les 3 grandeurs prédites). Le rendu garde le jeu v1 a priori NON validé.
- ⬜ `lobuleRim` : identifié (plateau 0,14–0,32) mais seulement sous des ailes dégénérées : **non adopté** ; `alarBase` : NON identifié (optimum sur la borne). Hypothèse non testée : il manque des axes morphologiques par nez.
- ⬜ Lacet et roulis dans la comparaison : **lus**, mais le lacet est limité à |lacet| et à des vues où l'ellipse reste valide ; les nez 1, 5, 9, 11, 13 saturent à tangage 0° et 3, 10 prennent un lacet de 52°.
- ⬜ Bootstrap d'identifiabilité à B = 8 : indicatif seulement.

## Angle de caméra
- 🟡 Vue de dessous / dessus / trois quarts : géométrie projetée avec tangage + lacet + roulis, éclairée ; profil pur (90° de lacet) comparé aux références : NON fait.
- 🟡 Narines vues de dessous : **fentes allongées** mesurées (allongement 2,2 par défaut, extrémité externe relevée de 23°, longueur 0,20 × la largeur du nez : `NOSE-NOSTRIL-SLIT.md`), prouvées sur l'image et par une règle ; restent plus claires que les traits noirs de la réf. 04, courbure et profondeur = choix NON mesurés ; épaisseur de paroi NON faite.
- 🟡 Columelle comme **masse** : fusionnée à l'ovoïde de la base (`base-mass.ts`), plus de tige (col ≥ 0,78 mesuré) ; construction toujours NON mesurée, et son V est à peine lisible.
- ⬜ Enveloppe lisse : l'enveloppe de `noseView` reste facettée (le rendu éclairé la lisse par moyenne de profondeur, pas la géométrie).

## Apparence
- 🟡 Matériau propre au nez : `skinMaterial.noseDetail` (`tipShine`, `alarBlush`), mesuré sur pixels, tests, planche gros plan : `NOSE-MATERIAL.md`. ⬜ **Pores du nez essayés puis retirés** (aucun effet lisible) ; ⬜ choix artistiques, pas des mesures (réf. graphite) ; ⬜ effet très discret sur tête complète ; ⬜ non branché sur la vue de dessous. Ancien constat conservé : ⬜ Matériau et texture propres au nez (brillance de la pointe, pores) : la peau est celle de l'hôte. Mesures 03/05 : 🟡 **résumés générés (`refs.generated.ts`) et lus par la règle de séparation** ; ⬜ aucune brillance/texture n'est dérivable (dessins gris, moucheture ≈ 1–2 points par nez).
- 🟡 Teinte partagée : la vue de dessous éclairée reçoit la couleur de peau de l'hôte ; cohérence nez/joues/membres supérieurs NON mesurée.
- ✅ La vue de dessous est éclairée par `src/relief` (même `LightModel`, aucune lumière propre) ; ⬜ ✅ la silhouette « champignon » est corrigée (`NOSE-BASE-MASS.md`) ; ⬜ l'ombre reste très sombre, lobule allongé du nez par défaut à 60°, encoche de « cloche-ailes », bandes fines à 40°.
- 🟡 Lisibilité : séparation des dômes, sillon alaire, ouverture des narines ne changent que ≈ 1–2 % des pixels dans la vue de face ; inchangé.
- ✅ **Séparation des narines** : corrigée (défaut 0,300 → 0,432 sur la silhouette, médiane de la réf. 03 : 0,431 ; 12 réglages dans 0,381–0,496) par la loi de placement de `nostrils.ts`, `docs/NOSE-NOSTRIL-PLACEMENT.md`. L'aspect et la longueur des ouvertures vues de dessous sont traités (`NOSE-NOSTRIL-SLIT.md`) ; la profondeur reste un choix non mesuré.

## Moteur
- ⬜ **La vue de dessous n'est toujours pas branchée dans `head_3d`** : 2 tentatives, retirées (1re : 1,6–2,5 % de pixels, échec de `head.roll.joined` ; 2e : 0,09–0,27 % de pixels de −40° à +40°, éclats de tons et ombre en coin, enfouissement sans effet) : `NOSE-BASE-MASS.md` §5, `NOSE-HEAD3D-BASE.md`. Piste : faire de la base le dessous du nez lui-même au lieu d'un patch.
- ⬜ Compilateur propre au nez : toujours non nécessaire (fonctions pures, pas un `kind` de scène) ; aucun enregistrement ajouté.
- ✅ Couche de vérification du rendu éclairé : règles `src/verify/nose-lit.ts` (géométrie, anatomie, style) dans `verifyFace`, avec détection prouvée de l'ancien défaut ; ⬜ le déterminisme et le contraste restent des tests ; cohérence nez/joues/membres non mesurée.
- ⬜ Asymétrie des ailes comme région, bosse osseuse volumétrique, cartilage supra-alaire.
- ✅ Estimateur d'ellipse : écart moments d'aire / moindres carrés **quantifié** (rapport d'axes médian 1,6 %, max 4,6 % ; angle max 0,6°) sur 36 enveloppes du moteur ; non mesuré sur contours rasterisés bruités.

## Ailes 3D et contour de la joue (16 nov. 2026, `NOSE-ALAR-SEAT.md`)
- ✅ Débordement de l'aile lointaine à 30° **mesuré** (rendus et calcul, concordants) et corrigé : aile posée sur la joue + contrainte de contour ; plat-trapèze 0,083 → 0,017 U au pire sur 40 graines, pyramide / cloche-ailes / libre → 0. Preuves : `artefacts/nez-ailes-contour/`. Règles `eng.nose.alar-contour` (bloquante) et `eng.nose.alar-pull` (informative).
- ✅ Plat-trapèze : **72,5 % rappelées et 4 saturées sur 40 → 10 % et 0** après l'ancrage du bord externe des ailes (`NOSE-WIDTH-3D.md`) ; ce n'était pas une limite du modèle 3D.
- ✅ **Nez 3D de face 1,5 × plus large que la silhouette 2D : tranché contre la planche de rotation** (tache du nez mesurée sur les pixels : 0,093–0,113 U ; 2D 0,103 ; 3D 0,155 → 0,103) et corrigé, règle `eng.nose.front-width`, preuves `artefacts/nez-largeur-3d/`. ⬜ La planche de nez 06 ne peut pas trancher (largeurs normalisées) ; ⬜ ellipsoïde d'aile (`ey`, `ez`) non validé contre une référence ; ⬜ anneau clair de l'aile lointaine encore visible.
- ✅ **45° mesuré contre la planche de rotation** (17 nov. 2026, `NOSE-YAW45.md`) : sur les pixels, le nez de la planche ne dépasse pas le contour de la joue à 45° (saillie à la corde 0,005–0,021 U = courbure de la joue ; nez seul 0), il le dépasse à partir de ≈ 60°. Borne posée : tolérance 0,0067 U (1 px de planche), rappel plafonné à 0,25 × alaX ; règle informative `eng.nose.alar-contour-45` ; preuves `artefacts/nez-45deg/`.
- ⬜ **Borne du 45° faible pour le plat-trapèze** (débordement max 0,058 → 0,057 U, 80 % au-dessus de la tolérance) : à pleine force (rappel ≤ 0,6) elle tient (0,028) mais efface les ailes de face ; arbitrage à trancher (`NOSE-YAW45.md` §5). Calibrée sur un seul nez stylisé ; 60° et 70° non bornés ; tangage ≠ 0 non validé ; seconde planche (`rotation_head_1.jpg`) non exploitée.
- ℹ️ Chiffres de la ligne « plat-trapèze 10 % rappelées, 0 saturée » ci-dessus : valables pour la contrainte à 30° seule ; avec la borne du 45° tous les plat-trapèze sont rappelés (médiane 0,25 × alaX).
- ⬜ Round-dome-centered de la pyramide (1 visage sur 24), matériau et texture propres au nez au-delà de l'existant, mesure de cohérence de teinte nez/joues, rougeurs de la réf. 05 (graphite, non mesurables), reste de `FACE-STRUCTURE-NOSE.md` : **non traités** (ni le 16 nov. ni le 17 nov., 2e passe : seul le 45° a été traité).

## Bornes de contour, tangage, seconde planche, audit (18 nov. 2026, `NOSE-YAW-BOUNDS.md`, `NOSE-PRINCIPLES-AUDIT.md`)
- ✅ **Borne du 45° tranchée** par un second levier, l'enfoncement de l'aile (z seul, silhouette de face intacte) : plat-trapèze 0,0565 → 0,0203 U à 45° (80 % → 10 % au-dessus de la tolérance), pyramide et cloche 0,035 → 0,0067 (0 %), libre 0 ; largeur de face inchangée. Remplace l'arbitrage « 0,25 ou 0,6 » de `NOSE-YAW45.md` §5.
- ✅ **60° et 70° bornés** (tolérance = débordement propre du nez de la planche 1 : 0,0265 et 0,041 U ; enfoncement seul) ; 🟡 résiduel au-dessus de la tolérance : plat-trapèze 100 % (≈ 0,022 U), pyramide 37,5–50 %, cloche 37,5–40 % ; règles info `alar-contour-60-70`, `alar-embed`. ⬜ 80°–90° non bornés.
- ✅ **Tangage ≠ 0 mesuré** : la contrainte ne tient pas telle quelle (nez entier jusqu'à 0,099 U à −30°) ; ce sont la bosse centrale et la pointe qui sortent à −30° (ailes 0–0,012), les ailes à +30° (0,029–0,041). ⬜ Non corrigé : bosse centrale et pointe sans borne, contrainte non généralisée au tangage.
- 🟡 **Seconde planche `rotation_head_1.jpg` exploitée** : profil mesuré (saillie du nez 0,050–0,055 H, contre 0,069–0,077 pour la planche 1 et ≈ 0,095 pour les nez du moteur) ; ⬜ trois-quarts NON mesurables (cheveux sur la joue lointaine) ; ⬜ aucun facteur de projection de style ajouté.
- ✅ **Anneau clair / boule de l'aile lointaine** : disparu à 45°–70° sur pyramide et cloche (preuve visuelle `planche-zoom.png`, non chiffré) ; 🟡 **tache claire ovale de l'aile proche à 45° (pyramide)** : mesurée, cause établie par ablation (rebond coupé par un seuil d'occlusion), corrigée (`bounceAo`, `NOSE-ALAR-SPOT.md`) ; rapport médian aile/joue 1,10 → 1,03, pas ramené à 1 ; ⬜ plat-trapèze garde une aile en plaque à 60°–70°.
- ✅ **Audit des principes** par 8 tests (`NOSE-PRINCIPLES-AUDIT.md`) : 6 tenus, 2 avec exception ou périmètre limité (oreille lointaine omise par règle à 8°–35° ; principe 2 non audité dans le sens complet). ✅ **Compilateur du nez revu** : un registre existe déjà, aucun compilateur propre au nez nécessaire (justifié).
- ⬜ **Non traités** : teinte nez/joues (aucune mesure), `round-dome-centered` de la pyramide (1 visage sur 24, aucun seuil relâché), rougeurs de la réf. 05 (graphite : impossibles, aucune teinte), reste de `FACE-STRUCTURE-NOSE.md`, vue de dessous dans `head_3d`, matériau/texture au-delà de `noseDetail`, planche 06 (ellipse large, losange).

## Tache de l'aile proche (18 nov. 2026, `NOSE-ALAR-SPOT.md`)
- ✅ Cause mesurée (ablation) et corrigée dans l'éclairage seul : occlusion de rebond de l'aile = celle de la face voisine ; preuves `artefacts/nez-aile-tache/` (nez ×3 et têtes complètes, avant/après), test `nose-alar-spot.test.ts`.
- ⬜ Rapport non ramené à 1 (médiane 1,03, max 1,07) ; ailes plus sombres que la joue sur 2 graines sur 6 ; ovale encore visible à 60° (cause non établie) ; cloche-ailes et plat-trapèze non mesurés après correctif ; style cel seul ; pas de règle `src/verify` ; suite complète non relancée.
- ⬜ Toujours non traités : teinte nez/joues, `round-dome-centered` de la pyramide, rougeurs de la réf. 05, reste de `FACE-STRUCTURE-NOSE.md`, vue de dessous dans `head_3d`.

## Aile proche, terminateur (18 nov. 2026, 3e passe, `NOSE-ALAR-SPOT-2.md`)
- ✅ **Erreur de mesure corrigée** : la mesure du `NOSE-ALAR-SPOT.md` portait sur l'aile lointaine ; `spotOf(..., which)` distingue proche / lointaine. ✅ Graines 2 et 5 « plus sombres » **expliquées** (contour de lumière de l'anneau ; sans lui 0,90–1,11 ; pas un défaut) ; cloche-ailes et plat-trapèze **mesurés après correctif** (tableau §6).
- ✅ **Ovale clair à 60° : cause établie** (15 % de normale d'ellipsoïde franchissant le seuil du cel ; part éclairée de l'aile proche 0,25 / 0,02 / 0,07 → 0,00) et corrigé (`terminatorClamp`, `wingLighter`) ; règle `eng.nose.alar-terminator` (style, bloquante, détecte l'ancien état : jusqu'à 0,29 des points à 45°), tests `nose-alar-terminator.test.ts`, preuves `artefacts/nez-aile-tache-2/`.
- ⬜ Plat-trapèze à 60° : petite tache résiduelle non quantifiée ; un seul éclairage (cel2 trois-quarts) ; marge 0,04 non calibrée sur référence ; métrique rapport / bord de l'aile lointaine biaisée, non remplacée.
- ⬜ Toujours non traités : plat-trapèze 60°–70° (contour), teinte nez / joues, `round-dome-centered` de la pyramide, rougeurs de la réf. 05, reste de `FACE-STRUCTURE-NOSE.md`, vue de dessous dans `head_3d`.

## Audit de visibilité des paramètres (19 nov. 2026) — détail dans `docs/NOSE-VISIBILITY-AUDIT.md`

- ✅ Audit mesuré de 45 axes sur tête complète (face, 3 graines) et en 3D (45°, 90°) : `scripts/nose-audit/`, tableau dans `artefacts/nez-audit-visibilite/tableau.md`
- ✅ Renforcés au rendu (défaut identique octet pour octet) : `philtrum.depth` 84 → 555 px, `philtrum.width` 0 → 165, `domes.prominence` 44 → 277, `groove.depth` 233 → 411, `base.depth` 132 → 251 ; test `tests/nose-visibility.test.ts`
- ⬜ Faibles ou invisibles, non corrigés : `philtrum.blend` (0 px), `tip.alarBlend`, `junction.orbital`, `columella.hang`, `junction.nasolabial`, `tip.highlight`, `nostrils.rim`, `domes.separation`, `nostrils.opening`, `nostrils.tiltDeg`
- ⬜ `head_3d` ne lit aucun axe de région du nez (0 px en 45° et 90°) : branchement non fait
- ⬜ Dispersion inter-graines forte (graine 11 : `philtrum.width` 0 px, `groove.depth` 76 px contre ≈ 580 pour 77 et 1203) : cause non diagnostiquée
- ⬜ Non mesuré : interactions entre axes, monotonie, autres éclairages, têtes avec cheveux/barbe ; « visible » n'est pas « convaincant » (jugement artistique non automatisé)
- ⬜ Non traités cette session : plat-trapèze 60°–70°, teinte nez/joues, `round-dome-centered` de la pyramide, rougeurs de la réf. 05, vue de dessous dans `head_3d`, reste de `FACE-STRUCTURE-NOSE.md`

## Suite du 8 déc. 2026

Les plages de variation du nez (problème A de `TODO-RENFORCEMENT.md`) sont traitées par `docs/NOSE-GRAMMAR.md` (axes `nose.morph`, fini `sculpted`, 14 familles, vérification) ; les autres composants par `docs/FACE-VARIETY.md` ; les restes et défauts trouvés sont dans `docs/NOSE-GRAMMAR-REMAINING.md`.

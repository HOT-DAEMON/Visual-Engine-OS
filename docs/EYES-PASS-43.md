# Yeux — passe 43

Reste de la passe 42 (`EYES-PASS-42.md` § 7 et `EYES-REMAINING.md`) : noyau central d'`ice-star` trop large et bande des étoiles trop claire ; bande 0,4–0,6 et bord de `fire-halo` ; anneaux des recettes qui ne suivent pas la pupille ; mesure du bruit fin de sclère aveugle au grain épars ; `body-12` / `body-13` et reflet cel des mèches (`hair-lock.ts:114`) à reprendre par leurs auteurs.
Principe tenu : aucun moteur par référence. Les références 10a / 10b ont recalé DEUX recettes d'un moteur existant ; les deux nouveautés (`iris.pupilFollow`, mesure de grain) servent tous les yeux.
Artefacts : `artefacts/eyes-pass43/` (régénération : `npx tsx scripts/artefacts-eyes-pass43.ts [dossier]` puis `python3 scripts/eye-refs/compare_pass43.py [dossier]`).

## 1. Les anneaux suivent la pupille : `iris.pupilFollow` (opt-in, 0 à 1)
Anatomie : le stroma est tendu entre le bord de la pupille (sphincter) et le limbe (ancré à la sclère). Quand la pupille change de taille, la collerette, les cryptes et les anneaux de couleur glissent avec son bord ; le limbe ne bouge pas.
- `src/geometry/eye/pupil-follow.ts` : `followRho(ρ, repos, maintenant, k)` (affine par morceaux : limbe fixe, l'ancien bord de pupille devient le nouveau, la fraction du chemin pupille → limbe est conservée) et `followIris`. Une seule fonction pour tous les atomes radiaux : `layers` (inner / outer), collerette, vides, arcs, constellation, braises, arc-en-ciel, fentes. Les tailles d'objets (étoiles, braises) ne sont pas étirées.
- `resolveEye` l'applique entre la taille de repos (`posed.pupil`) et la taille effective (réponse lumineuse), avant la cornée : tous les consommateurs (rendu, vérification, têtes 3D) voient l'iris effectif. Absent, nul, ou pupille inchangée (`response.model: 'fixed'`) : même objet, octet pour octet (30 SVG comparés avant / après, `face-variety` et `regression-visual` verts).
- `irisPupilRho` (rayon de pupille vu par le détail d'iris : rond = taille, sinon plafonné à 0,2) était écrit en dur dans `iris-detail.ts` : il est maintenant partagé, un seul endroit.
- Les 5 familles photo2 (`photoIrisFamily2`) posent `pupilFollow: 1` : leur structure radiale a été mesurée à la taille de pupille de la référence. `PhotoIris.pupilFollow` / `applyIrisPreset` le transmettent.
- Ne pas confondre avec `pupil.response.follow` (la pupille suit la lumière de la scène dans les têtes, passe 23).
- Preuve en pixels (`tests/eye-pass43.test.ts`, anneau 0,5–0,6 posé sur un iris noir) : centre mesuré 0,559 / 0,518 / 0,498 pour une pupille de 0,272 / 0,200 / 0,128 avec `pupilFollow: 1` ; 0,523 / 0,518 / 0,539 sans (biais de la fenêtre hors pupille). Valeurs de la spec : 0,545–0,636 puis 0,455–0,564. Image : `suivi-pupille-0-vs-1.png`.
- Vérification G/A/S (`src/verify/eye-pupil-follow43.ts`, rien d'émis si le suivi est absent) : géométrie (`pupil-follow-finite`, `pupil-follow-limbus-fixed`, `pupil-follow-order`), anatomie (`pupil-follow-rings-outside-pupil` : un anneau hors de la pupille au repos y reste), style (`pupil-follow-shift-visible`, avertissement sous 0,5 px, émis seulement si la pupille bouge). Les 6 têtes de l'artefact passent tous les contrôles.
- Audit des orphelins : contexte ajouté à `scripts/lib/eye-param-audit.ts` (pupille qui change de taille + atomes radiaux) ; `eye-params-consumed` : 95 verts.

## 2. `ice-star` (réf. 10b) — calage par recherche sous contraintes
Un optimiseur temporaire (descente par coordonnées sur profil radial, part sombre par bande, ton global, étoiles) a servi à trouver les valeurs ; seules les valeurs retenues sont dans la recette. Contraintes tenues : passes 12, 13, 16, 26, 42.
- Éclat central : taille 0,136 (plus grande que la pupille : exigence de l'exemption de pupille claire, `eye-iris-photo2`) mais opacité 0,42 ; reflet principal 0,104, secondaire 0,087 ; `pupilHalo` 0,04.
- Constellation `radial` 1,3 (≥ 1,3 exigé par la passe 12), lueur 0,55, 26 points ; arcs ρ 0,667, largeur 0,09 ; anneau cyan fin 0,539–0,557 ; vide central 0,1 ; `lift` 0,32 ; limbe sans liseré sombre.
- Mesuré (moteur / réf) : profil radial centre 98 / 96 (avant : 175) ; bande des étoiles 0,667–0,75 : 130 / 112 (avant : 159) ; part sombre globale 0,296 / 0,297 ; luminance 95 / 103,3 (tolérance ±10) ; bandes sombres 0–0,2 : 0,169 / 0,15, 0,2–0,4 : 0,394 / 0,444, 0,4–0,6 : 0,572 / 0,607.

## 3. `fire-halo` (réf. 10a)
- Cœur bleu réduit (ρ ≤ 0,34, glow 0,17), anneau de feu 0,588–0,682, vide du cœur plus sombre (0,85), vide intermédiaire 0,678–0,8 (0,43), limbe moins assombri (`limbalRing` 0,01, `limbal` 0,2 / 0,2, vide extérieur 0,1), contraste 0,38, `pupilHalo` 0,24, accent 0,3, braises 40.
- Mesuré (moteur / réf) : écart de profil radial 25,9 (avant : 37,7 ; seuil de `eye-pass26` : 36, qui échouait déjà sur la base) ; part sombre globale 0,351 / 0,373 ; luminance 83,5 / 89,1 ; bande 0,4–0,6 : 0,317 / 0,467 (avant : 0,24), luminance 88,5 / 84,4 ; bande 0,8–0,9 : 0,456 / 0,488.

## 4. Bruit fin de la sclère : `scripts/eye-refs/sclera_grain.py`
La mesure de la passe 42 lisait une luminance déjà floutée (σ 1,6 px dans `extract.py`) avec un écart-type winsorisé : le grain épars y est invisible. Nouvelle mesure : passe-bande fin FIXE (gaussiennes 0,6 / 1,5 px) sur le gris BRUT, dans la sclère érodée de R/12, hors reflets ; elle rend `sigma` (robuste, MAD), `sparse`, `tail`, `kurt`, `sd`. Même fonction pour les références (`extract.py` → `measures.json`, 56 lignes ajoutées, rien d'existant modifié) et pour le moteur (`scripts/lib/eye-sclera-grain.ts`).
- Références (7 yeux) : sigma de 0,41 à 1,54. Moteur : 0,695 (sans) → 0,768 → 0,873 → 0,936 pour un grain de 0 / 0,35 / 0,7 / 1 ; marbrures seules 0,696 (inchangé). Image : `sclere-grain-croissant.png`.
- Un grain de 0,7 reste dans la plage des références ; trois tests dans `eye-pass43.test.ts`.

## 5. Tests
Rejoués avec les recettes finales, tous verts : `eye-iris*` (93), `eye-pass17` à `eye-pass26`, `eye-pass28` à `eye-pass43`, les autres `tests/eye-*`, `eye-params-consumed` (95), `face-variety` + `regression-visual` (41). `eye-pass43` : 14. `eye-gallery-ext4` dure environ 2 min 45.
Hors yeux, rejoués et verts (33 fichiers liés aux yeux, aux visages et aux têtes : `schema`, `iris-*`, `pupil-*`, `verify-eye*`, `random-eye`, `random-face*`, `rotation-eyes`, `host-scene`, `head-turn*`, `head-turntable*`, `pipeline-head-3d`…), sauf `engine.test.ts` : 1 échec (empreinte de référence de `first-eye`) **identique sur la base `a1e172c`** (reçu `4537d30a…`), donc pas causé par cette passe — et la même empreinte avant / après prouve que le rendu de `first-eye` est inchangé.

## 6. Reste à faire (voir aussi `EYES-REMAINING.md`)
- `ice-star` : le cœur lilas-blanc lumineux de la réf. 10b n'est restitué qu'en partie (l'éclat central à 0,42 d'opacité laisse une pupille un peu grise) ; luminance moyenne 95 pour 103,3 (marge de 1,7 sous la tolérance) ; largeur des étoiles : le détecteur est instable (7 étoiles trouvées au lieu de 8 ; 0,256 sur le rendu des artefacts sans cils, 0,282 exigé par `eye-iris-pass13`, qui mesure la recette avec ses cils).
- `fire-halo` : bord extérieur (profil 41 pour 93) : la réf. y est bimodale (49 % de pixels sombres, luminance 68), l'éclaircir fait s'effondrer la part sombre contrainte à ±0,03 par `eye-iris-pass16` ; bande 0,2–0,4 : part sombre 0,154 pour 0,318 ; indigo extérieur plus saturé que le bleu nuit de la réf.
- `pupilFollow` : seules les positions radiales suivent ; les largeurs des anneaux hors `layers` (arcs, fentes) ne sont pas étirées ; pas de suivi sur les fibres de stroma (déjà liées au bord pupillaire par `rhoP`).
- Sclère : le grain du moteur est uniforme ; les références montrent aussi du grain épars concentré près des vaisseaux et du canthus (non mesuré par zone).
- Hors périmètre, à reprendre par leurs auteurs : `body-12` / `body-13` (raccord cou / épaules) et le reflet cel des mèches (`hair-lock.ts:114`) : non touchés.
- Tests hors yeux non rejoués : cheveux, corps, nez, oreilles, crâne, cou (≈ 235 fichiers, sans lien avec l'iris ; ceux du corps durent plus de 100 s chacun). `engine.test.ts` (empreinte de `first-eye`) échoue déjà sur la base : à ré-épingler par son auteur.

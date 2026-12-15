# Yeux — passe 42

Reste de la passe 41 (`EYES-PASS-41.md` § 7) : nébuleuse d'`ice-star`, centre brûlé, limbe sombre, anneau de `fire-halo`, texture de la sclère / de l'iris, croissance de la pupille / de l'iris, convergence des bords libres au canthus.
Principe tenu : aucun moteur par référence ; les mesures des références 10a / 10b ont recalé DEUX recettes d'un moteur existant, et les deux nouveautés (`upperTaper`, `scleraTexture`) sont des atomes réutilisables par toutes les formes d'œil.
Artefacts : `artefacts/eyes-pass42/` (régénération : `npx tsx scripts/artefacts-eyes-pass42.ts [dossier] [rendus de la passe 41]` puis `python3 scripts/eye-refs/compare_pass42.py`).

## 1. Outil de mesure : profils radiaux dans `calibrate-atoms.ts`
Au lieu d'un nouvel outil : `scripts/eye-refs/calibrate-atoms.ts` affiche désormais, par famille, la part sombre / luminance par bande radiale (réf. entre parenthèses) et le profil radial de luminance en 12 anneaux. Une variable `PATCH='{…}'` fusionne en profondeur une surcharge dans l'œil de la famille : on calibre sans toucher aux recettes.

## 2. `ice-star` (réf. 10b)
Mesuré avant : première bande radiale 233 pour 96 (centre brûlé), dernière 36 pour 101 (limbe sombre), bandes 0,2–0,6 : part sombre 0,37 / 0,50 pour 0,44 / 0,61.
- Disque violet élargi à ρ 0,42 (opacité 0,85, fondu 0,7) ; collerette pâle poussée à ρ 0,99 (le liseré sombre de 0,95 à 1 disparaît : `limbalRing` 0,77 → 0,1, `limbal.strength` 0,165 → 0,04).
- Reflets du centre réduits (primaire / secondaire 0,2 → 0,1, intensité 0,2) ; éclat central gardé à 0,12 (≥ la pupille 0,117 : le test « pupille claire occultée » le demande).
- Pétales 0,59 → 0,72 (nébuleuse plus noire), arcs cyan 0,8, lueur des étoiles 0,58 → 0,5 (à 0,3 les étoiles perdaient leur largeur : 0,242 pour 0,342).
- Après : part sombre des bandes 0,2–0,4 / 0,4–0,6 = 0,418 / 0,588 (réf. 0,444 / 0,607) ; globale 0,323 / 0,297 ; luminance 94,3 / 103,3 ; étoiles seules longueur 0,385 / largeur 0,301 (réf. 0,324 / 0,342).
- ⬜ Première bande 175 pour 96 (le noyau blanc fusionné reste trop large) ; ⬜ bande 8 (anneau d'étoiles) 159 pour 112 ; ⬜ dernière bande 78 pour 101 ; ⬜ luminance de la bande 0,4–0,6 : 52,6 pour 71,1 (la réf. a plus de poussières claires dans les pétales).

## 3. `fire-halo` (réf. 10a)
- **Anneau non uniforme.** Mesure de la réf. par secteurs de 45° sur ρ 0,5–0,7 : p90 de luminance 250 au bas, 224–239 à droite, 98 en haut (médiane 232 au bas, 13 en haut). Ajout d'un secteur jaune-blanc (`mask: 'sector'`, 150°, ρ 0,55–0,63, opacité 0,95) orienté vers le bas ; la convention de `angleDeg` est constatée par mesure (angle 205 ↔ bas à l'écran). Moteur : p90 245–250 de 45° à 180°, 120 en haut.
- **Extérieur.** Teinte médiane des pixels sombres de ρ 0,76–0,92 : réf. 254°, moteur 274° (violet) → couche indigo `#463fa0`, ρ 0,714–0,99 ; vide externe 0,7 → 0,4, `limbalRing` 0,72 → 0,35.
- **Centre brûlé.** Éclat central 0,175 → 0,1 (intensité 0,35) ; première bande 228 → 142 (réf. 114) ; cœur bleu opacité 0,97 → 0,38. Gros points blancs (`sparkles` 14) → 0 : la réf. n'a que des braises fines.
- Après : part sombre 0,368 / 0,373 ; luminance 79,4 / 89,1 ; bande 0,2–0,4 : 0,306 / 0,318.
- ⬜ Bande 0,4–0,6 : part sombre 0,24 pour 0,47 (les braises et le liseré clair éclairent la zone) ; ⬜ bords : 32 pour 93 sur la dernière bande ; ⬜ nombre de fentes 18 pour 7 ; ⬜ le « strié » du cœur de l'anneau n'est que celui des fibres existantes.

## 4. Convergence des bords libres au canthus — `lids.edge.upperTaper` (EYE-01F)
Constat : le bord supérieur était un trait d'épaisseur constante à bouts ronds ; le bord inférieur, lui, avait déjà un profil nul aux canthi (`lowerProfile`).
- `upperEdgeWidth(th, taper, u)` : épaisseur `th` au centre, `th × (1 − 0,85 × taper)` aux canthi (profil en sin^0,6) ; `upperTaperRibbon` trace le ruban (même gestion du jacobien que `lowerProfileRibbon`). 0 = trait historique, octet pour octet.
- Générateur : `eye-lid-detail.ts` tire `upperTaper` dans 0,3–0,7 (tirage AJOUTÉ EN DERNIER) : plancher anatomique, l'épaisseur au canthus reste ≥ 41 % de `th` (le bord inférieur y fait 35 %). Allumé seulement quand les détails fins le sont (œil ≥ 140 px).
- Vérification G/A/S (`eye-lids-canthi.ts`) : `upper-edge-finite`, `upper-edge-converges` (monotone, symétrique), `upper-edge-not-thinner-than-lower-at-canthus` (anatomie, avertissement), `upper-taper-visible` (style : < 0,5 px retirés = orphelin, élagué par `eye-lid-prune.ts`).
- Preuve : `bord-superieur-constant-vs-convergent.png` ; l'encre aux 12 % extrêmes de l'ouverture baisse d'au moins 15 % (test), identique à ± 3 % au milieu.

## 5. Texture de la sclère — `microdetail.scleraTexture` (EYE-07I, opt-in)
Mesure : bruit fin de la sclère (écart-type winsorisé 5–95 % d'un passe-bande σ = R/90) 0,7–2,7 sur 7 références utilisables ; moteur 0,3 (bandes de dégradé) sans texture.
- `src/geometry/eye/sclera-texture.ts` : `openingSpanAt` (ordonnées des paupières à l'abscisse x), `scleraTexture` : grain (points de rayon 0,0033–0,0077 × rayon d'iris, couverture ≈ 0,24 × `grain` de la sclère VISIBLE estimée par 4000 tirages) et marbrures (dégradés radiaux, jamais sur l'iris : demi-axe ≤ 95 % de la distance au limbe). Chaud vers les canthi, froid au centre.
- Invariants testés : toutes les marques dans l'ouverture et hors de l'iris, graine = marques, LOD (60 px) retire le grain et garde les marbrures, **0 pixel changé dans l'iris**, des centaines dans la sclère.
- Vérification `eye-sclera-texture42.ts` (branchée à `verifyEye`) : géométrie (finitude, hors iris, dans l'ouverture), anatomie (`sclera-stays-white` : assombrissement ≤ 6 %), style (grain / marbrures visibles, sinon orphelin).
- ⬜ `generateRandomFace` ne tire pas `microdetail` (aucun microdétail de l'œil n'est tiré : vaisseaux et imperfections non plus) : `scleraTexture` s'allume par spec explicite. ⬜ La mesure de bruit fin ne distingue pas le grain épars (la MAD le voit nul) ; la preuve est le test de pixels et l'image `sclere-sans-vs-avec-texture.png`. ⬜ Bandes visibles dans le dégradé de la sclère (hors sujet de la passe).

## 6. Texture de l'iris — constat, aucun changement
Énergie haute fréquence de l'iris (écart-type winsorisé d'un passe-bande, ρ 0,3–0,9) : références 2,6–19,9 (médiane ≈ 11), moteur ice-star 14,9 et fire-halo 12,0. Dans la plage : pas de nouveau paramètre. ⬜ Le relief fin de l'iris (aplat de la sclère aussi) n'est pas relié à une mesure plus fine.

## 7. Croissance de la pupille et de l'iris — constat et preuve
`resolveEye` remplace `pupil.size` par la taille effective (lumière, réponse) AVANT le rendu : la zone pupillaire, le halo et l'origine des fibres (`rhoP`) la suivent. Test : tailles 0,2 et 0,4 → rayon de la pupille rendue dans un rapport 1,7–2,3, l'iris restant fixe (`croissance-pupille.png`).
⬜ Les anneaux des recettes (disque violet d'`ice-star`, cœur bleu de `fire-halo`) sont fixés en coordonnées d'iris et ne suivent PAS la pupille ; une couche relative à la pupille reste à faire.

## 8. Tests et vérification
- `tests/eye-pass42.test.ts` (11 tests) : profil de `upperTaper`, pixels, vérification ; `scleraTexture` (null identique, géométrie, paramètres consommés, LOD, pixels, G/A/S) ; ice-star (bandes, centre, limbe), fire-halo (anisotropie), pupille.
- **Les 68 fichiers `tests/eye-*` ont été rejoués : tous verts**, plus `face-variety` et `regression-visual`. Un échec rencontré en route : l'audit des paramètres orphelins (`eye-pass20-audit`) signalait `scleraTexture.grain` et `.mottling` ; corrigé en allumant `scleraTexture` dans le contexte `microdetail` de `scripts/lib/eye-param-audit.ts` (consommation prouvée, pas d'exemption). `eye-gallery-ext4` et `eye-pass39` demandent plus de 120 s (verts à 280 s).
- Recalages liés aux recettes : l'éclat central d'`ice-star` à 0,12 (test « pupille claire occultée »), pétales 0,72 (luminance ±10 de la réf.), part sombre de `fire-halo` (test de la passe 16).
- ⬜ Non rejoués : les fichiers hors yeux / visage (cheveux, corps, nez, cou…), comme aux passes précédentes (`EYES-PASS-39.md` § 6).
- Gros plans (`tete-12-gros-plan*.png`, échelle 3) : les yeux générés portent `upperTaper` 0,38 ; `verification-g-a-s.json` : tous les contrôles de la passe à `ok`.

## 9. Reste à faire
Voir les ⬜ des § 2, 3, 5, 7 ; en plus : `body-12` / `body-13`, reflet cel des mèches (`hair-lock.ts:114`), fichiers hors yeux non rejoués (inchangé).

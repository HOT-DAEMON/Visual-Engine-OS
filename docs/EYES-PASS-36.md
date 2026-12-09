# Yeux — passe 36 : biais angulaire des fibres (04O), ramifications (04N), relief stromal (04K), caroncule, frange de la graine 7

Base : `a269600` (passe 35). Modifie `src/` : deux feuilles opt-in de `iris.detail` (absentes = rendu identique octet pour octet), une couche de vérification, un correctif de caroncule.
Tests : `tests/eye-pass36.test.ts` (8), `tests/hair-cel-band-fragments.test.ts` (2 + 1 `it.fails`). Artefacts : `artefacts/eyes-pass36/` (`rapport.json`, planches 01 à 04). Outils : `scripts/artefacts-eyes-pass36.ts`, `scripts/py/compose_pass36.py`, `scripts/lib/eye-relief-proof.ts`, `scripts/lib/hair-band-fragments.ts`.

## 1. EYE-04O — le « biais angulaire commun » (passe 35) : il suit la lumière
**Constat de départ** : les yeux du moteur sont plus riches en énergie de fibres à 60–105° qu'à 120–165° (9 / 12 contre 3 / 10 en références).
**Méthode** : même détecteur `fibre_sectors`, rendu du moteur sous quatre azimuts de lumière (élévation 55°), puis ablations (cils, regard, lueur d'iris, reflets, fibres). Statistique : moyenne géométrique du rapport (secteurs 60–105° / 120–165°) sur 12 yeux standards, IC 95 % par bootstrap.
| condition | rapport | IC 95 % | yeux > 1 |
|---|---|---|---|
| références (10) | 0,88 | 0,75 – 1,02 | 2 / 10 (3 / 10 avec le décompte de la passe 35) |
| moteur, lumière 330° (défaut) | 1,44 | 1,09 – 1,97 | 10 / 12 |
| moteur, 150° | 1,19 | 0,99 – 1,42 | 7 / 12 |
| moteur, 60° | 1,03 | 0,76 – 1,44 | 6 / 12 |
| moteur, 240° | 0,95 | 0,78 – 1,17 | 6 / 12 |
| moteur, 330°, SANS reflets | 1,21 | 0,88 – 1,73 | 7 / 12 |
(Planche 01 : profils par secteur ; 8 yeux : 1,51 / 0,98 / 1,32.)
**Ablations sans effet** : cils (1,43), regard centré (1,31), lueur d'iris `glow` (1,50 à 330°).
**Conclusions**
- ✅ Le biais **n'est pas une propriété des fibres** : il disparaît quand la lumière tourne (60°, 240°). Aucun paramètre ni correction du moteur.
- ✅ Les reflets en expliquent **une part** (1,44 → 1,21 sans eux, l'IC contient alors 1). Le reste (ombrage du matériau éclairé, ombre portée des paupières) n'est **pas décomposé**.
- 🟡 Le détecteur lit surtout autre chose que des fibres sur les yeux du moteur : avec `fibers: 0`, il mesure encore 76 % de l'énergie (66 % sans reflets). La normalisation par la luminance locale ne supprime pas le biais ; des variantes du masque (seuils de reflets, dilatation) donnent des résultats instables, donc **aucun seuil du détecteur n'est modifié**.
- Refactor sans effet : le masque reflets + pupille est extrait en `exclusion()` (partagé) ; les secteurs des 10 références sont identiques (test).

## 2. EYE-04N — ramifications des fibres
Feuille `iris.detail.branching {rate 0,5 ; reach 0,5 ; spreadDeg 12}` (opt-in) lue par `stromaFibers` : une fibre retenue peut porter une fille (fourche à la fraction `reach` de la mère, pointe ≤ 0,99 R, écart `spreadDeg`). Tirages dédiés (graines propres) : les fibres existantes ne bougent pas. Fonction pure `daughterSpan`, partagée avec la vérification.
**Mesure sur références** (`fibre_rings`, densité de fibres par degré à ρ 0,50 / 0,65 / 0,80 / 0,90 ; `growth` = densité(0,90) / densité(0,50) ; `references/eyes/measures-iris-fibres.json`) : 8 irises de rayon ≥ 60 px, médiane **0,98**, de 0,58 à 1,80 (max : 10a). Le détecteur est bruité (extrema locaux à ~2 fibres par secteur) : **aucune croissance de densité mesurable** ⇒ la ramification n'est adoptée dans **aucune recette**.
**Preuve du paramètre** (iris de contrôle, 5 graines, médiane) : `growth` 1,90 sans ramification, 2,39 à `rate` 0,5, 2,67 à `rate` 1 ; `rate` 0 identique octet pour octet.
🟡 Les irises « détail » du moteur ont déjà une croissance de 1,9 (deux familles de fibres, grosses près de la pupille, fines au bord), au-dessus du maximum mesuré : écart à traiter à part (§ 7).

## 3. EYE-04K — relief stromal
Feuille `iris.detail.relief {strength 0,5 ; width 0,7}` (opt-in) : chaque fibre porte un biseau (flanc côté lumière éclairci, flanc opposé assombri), d'amplitude `strength × |normale · lumière|`. La lumière est celle de la scène, dans le repère local (aucune direction propre) : si la lumière tourne, le biseau tourne.
**Preuve en pixels** (`scripts/lib/eye-relief-proof.ts` : texture fine de l'anneau d'iris sous 330° et 150°, corrélation de Pearson) : sans relief 0,98 ; `strength` 0,5 → 0,53 – 0,64 ; `strength` 1 → 0,00 – 0,13. `strength` 0 identique octet pour octet.
**Pas de mesure sur références** : le profil de luminance d'un relief éclairé se lit comme un gradient dont l'intégrale sur la fibre est nulle ; toute métrique par dérivée tangentielle s'annule, et la première harmonique de la luminance est confondue avec l'éclairage de tout le globe. Aucune métrique non ambiguë n'a été trouvée ⇒ valeurs **réglées à l'œil** (rendu à 1,0 jugé lourd : seuil de vérification 0,8). ⬜ À mesurer avec des références éclairées de direction connue.

## 4. Frange de la graine 7 : fragments clairs (défaut des cheveux, non corrigé)
**Cause localisée** : `src/render/face/hair-lock.ts:114`, rendu cel. Pour chaque grosse mèche, une bande de reflet (`celBands`, rempli `ra.highlight`, liseré `miter`, opacité 0,95) suit l'axe de la mèche, rognée par son contour. Quand l'axe boucle ou courbe fortement, la bande devient une série de petits polygones fermés (≈ 13 × 11 unités, 16 sommets) : les « fragments blancs désordonnés ».
**Fréquence** (détecteur `bandFragments`, fragments = < 6 % de la largeur de la tête et ≥ 10 sommets ; graines 1 à 20) : graines 1, 3, 6, 7, 14, 20 touchées (57 pour la graine 7 ; 32 à 79) ; 17 et 9 : 4 et 3 ; les autres 0. Pas propre aux cheveux bouclés (graines 1, 6 : straight).
**Ablations sans effet sur les fragments** : `thinning`, `tiers.underVisible`, `curl`, `texture`, `textureMix`, `density`, forme de la lisière, `highlight` (⚠ `highlight` = 0 laisse la taille du SVG et le nombre de fragments inchangés : à vérifier côté cheveux, possible paramètre orphelin).
**Livré** : détecteur (`scripts/lib/hair-band-fragments.ts`) + test `it.fails` sur la graine 7 : rouge le jour où la mèche est corrigée. ⬜ Correction et règle de vérification des cheveux : auteur de `hair-grammar` (aucune modification de `src/render/face/` ni `src/hair-grammar/`).

## 5. Défaut préexistant corrigé : caroncule hors de l'ouverture (galerie 4 n° 17)
`verifyEye(generateExtra4Eye(17))` échouait `caruncle-inside-opening` **sur la base** (non rejoué depuis la passe 34 : la galerie 4 dépasse 170 s). Canthus interne très aigu (arrondi 0,18) : le milieu des deux bords tombe à −120,31 alors que la pointe est à −120 (centre hors de la fente). `caruncleOf` (`src/geometry/eye/canthi-fold.ts`) ramène désormais le centre vers le centre de l'ouverture jusqu'à y entrer (≤ 60 pas de 1,5 %) ; inchangé quand il est déjà dedans.

## 6. Vérification ajoutée (`src/verify/eye-iris-fibres.ts`, branchée dans `verifyEye`)
| couche | règle | gravité |
|---|---|---|
| géométrie | `fibre-daughter-after-pupil` : toute fille naît après la pupille (combinaisons extrêmes des deux familles) | erreur |
| géométrie | `fibre-daughter-in-iris` : pointe ≤ 0,99 R | erreur |
| anatomie | `fibre-branching-growth` : 1 + `rate` ≤ 1,8 (`FIBRE_GROWTH_MAX` = max mesuré, verrouillé par test) | avertissement |
| style | `relief-strength-natural` : `strength` ≤ 0,8 (réglé à l'œil) | avertissement |
Audit des paramètres orphelins (`eye-param-audit.ts`) : contexte ajouté pour `branching` / `relief` ; **0 orphelin**.

## 7. Tests rejoués et dette
- **Yeux** : 86 fichiers (`eye-*`, galeries 1 à 4, `random-face`, `rotation-eyes`, `expressions`, `lash`, `liner`, `highlights`, tous ceux qui mentionnent caroncule / canthi / galeries) : **tous verts**, y compris `eye-gallery-ext4` après le § 5.
- **Hors yeux** : 138 fichiers non rejoués en passe 35 (décompte par motifs ; la passe 35 en comptait 141) : **136 verts, 2 en échec sur la base non modifiée** :
  - `body-12` : début d'élargissement du cou de dos, écart de 1,33 u entre les 13 archétypes (limite 1) ;
  - `body-13` : saut de col du cou « crayon » 0,063 (≥ 0,085 attendu) ; `baby` sur l'hôte 3 échoue `neck.geo.shoulder-no-pinch`.
  Piste non vérifiée : `body-12` date du 30 novembre ; les itérations 20 à 23 du corps (5–8 décembre : tête entière, nuque, clavicule) ont modifié le cou et les épaules depuis. ⬜ À confier à l'auteur du corps.

## 8. Reste à faire
Voir `EYES-REMAINING.md` § passe 36 : mesurer le relief sur références éclairées ; croissance de densité des irises « détail » (1,9 contre ≤ 1,8) ; décomposer le reste du biais de lumière ; durcir le détecteur de fibres (66 % d'énergie sans fibres) ; reflet cel des mèches et `highlight` (cheveux) ; `body-12` / `body-13` (corps).

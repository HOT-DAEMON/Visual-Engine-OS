# Famille « longs lisses à mèches fuselées » (`sleek`) — passe 30

Code : `src/hair-grammar/sleek/` (spec, outline, build, look, profile, verify, refs, sleek-data), `src/hair-grammar/strand/` (géométrie et matière d'**une mèche**, réutilisables par toute famille). Enregistrement : `ensureGenerated('sleek', graine)` → id `gen:sleek:<graine>`. Tests : `tests/hair-sleek.test.ts` (14). Ce qui manque : `HAIR-PASS30-REMAINING.md`, puis `HAIR-PASS32-REMAINING.md`. Lecture critique du protocole : `HAIR-PASS30-TODO-CRITIQUE.md`.

## 1. Pourquoi une nouvelle famille, et ce qu'elle change
Le constat de l'utilisateur : rendu « très mécanique », sans profondeur. Cause vérifiée sur les rendus des familles précédentes : une **mèche = une forme plate + une ou deux bandes**, mêmes pointes à intervalle régulier, reflet posé comme un trait. Les manques nommés (texture, luminosité, ombrage, matière par mèche, dégradés par mèche, espaces négatifs, effilage de **chaque** mèche, asymétries) sont traités ainsi :

| Manque | Réponse (fichier) | Statut |
|---|---|---|
| Effilage par mèche | `strand/geometry.ts` `makeLock` : tête (racine plus étroite) → corps → **queue de longueur ABSOLUE** → pointe franche (largeur 0) ; crochet de pointe optionnel | **observé** (6 mèches fines de la réf. 60 : pointe 1 px, largeur max 0,027-0,053 W à 0,14-0,29 W de la pointe) |
| Matière par mèche | `strand/material.ts` : dégradé racine → pointe (`drift`), ombre d'implantation, ombre de pointe, modelé cylindrique (côté éclairé 2 marches, liseré d'ombre), brins, reflet à bord en peigne, **ombre derrière le reflet** | reflet / ombre / peigne **observés** (réf. 60) ; ombre de racine / de pointe : −0,12 L **observé** sur 04 / 47 (passe 29) ; gains **étalonnés** (§4) |
| Dégradé de teinte par mèche | teinte venue de la palette hôte (`hairPalette`), `tint` ±8 gris propre à chaque mèche | **limite** : le reflet de 60 est désaturé sans changement de teinte (observé) ; pas de dégradé de teinte propre |
| Espaces négatifs | l'ouverture du visage n'est plus découpée par des fentes posées : son bord haut est l'**enveloppe basse des mèches de frange** (deux plans) ; les vides entre pointes sont ce que les mèches laissent | **déduit** (mécanisme) ; hauteur et écart **observés** |
| Mécanique des pointes | frange en **groupes** de 2-4 pointes (écart serré dans le groupe ×0,62-0,92, large entre groupes ×1,5-2,1, queue et chute communes au groupe) ; plan arrière plus large et plus haut | groupes **déduits** (60 : largeur des mèches fines 0,019-0,037 H < écart entre pointes 0,049 H ⇒ les pointes sont des sous-mèches de paquets plus larges) |
| Masses | calotte portée par des mèches de **couronne** qui partent de la raie et longent le dôme ; **rideaux** nés sous la calotte, seule la pointe est repoussée hors du visage ; raie | **déduit** |
| Asymétrie | `asym` ∈ ±[0,15 ; 1] : un côté plus large, plus long, avec plus de mèches | **observé** (60 : masse gauche 0,318 W, droite 0,079 W : écart 0,165 W) |
| Luminosité / reflets | un **anneau commun** (arc `ringT`) : chaque mèche de frange / couronne reçoit son reflet là où elle coupe l'arc ⇒ une bande continue sur la calotte, interrompue là où une mèche n'en a pas (`hlCover`) | position sur l'arc **déduite** ; position le long de la mèche (0,29-0,48) **observée** |

## 2. Données mesurées (référence 60 ; UNE seule image ⇒ toutes les plages sont provisoires)
Script : `scripts/hair-grammar/measure-strand-material.py` → `artefacts/hair-pass30/measure/ref60.json` → `gen-sleek-data.py` → `sleek/sleek-data.ts` (nombres jamais recopiés ; un test compare TS et JSON). Boîtes : vertical (595,270,633,416), horizontal (546,194,695,231), éventail (527,445,705,557) ; la tête W = 280 px.

| Grandeur | vertical | horizontal | éventail | plage famille (`widenBounds` sans biais, n = 2-3) |
|---|---|---|---|---|
| contraste reflet / corps (L) | 3,08 | 2,80 | 3,05 | 2,6-3,28 |
| position du reflet (fraction de la mèche) | 0,475 | 0,465 | 0,287 | 0,19-0,57 |
| largeur à mi-hauteur | 0,065 | 0,063 | — | 0,051-0,077 |
| creux derrière le reflet : distance / rapport / résorption | 0,137 / 0,651 / 0,266 | 0,106 / 0,645 / 0,289 | 0,15 / 0,674 / 0,325 | 0,084-0,172 / 0,615-0,704 / 0,236-0,355 |
| dents du peigne | 2 | 4 | — | 0-6 |
| teinte (reflet / corps / creux) | 350,6° / 350,3° / 342,4° ; saturation 0,43 / 0,95 / 0,99 | | | reflet désaturé, **pas de décalage de teinte** |

Tête : frange 0,907 W (≈ 0,63 H), 14 pointes (écart 0,071 W), 12 encoches, bord plat au centre (± 0,05 W), descend de 0,15-0,25 W au-delà de 0,36 W.

## 3. Géométrie : décisions et pourquoi
- **Repère de tête** (`toUV`, t = 0 sommet, 1 menton) : indépendant de la pose ; cadre de calotte (`rD`, `jawT`, `fringeT`) **emprunté** aux chignons / à la hime (même tête hôte), `domeTop` relevé de `lift` (déduit).
- **Ouverture** (`sleekOpening`) : flancs de `openingRing` + enveloppe basse des polygones de frange. Deux réparations de simplicité, trouvées par la vérification sur 200 graines : raccord du flanc (graine 37), puis retrait d'arêtes extrêmes si le fer à cheval se recoupe encore (graine 72, ~1 %).
- **Rideaux** : tracé itératif — la pointe est repoussée jusqu'à ce que le bord intérieur reste ≥ 0,8 de la demi-largeur du visage (au-dessus du menton) / hors du cou ; la racine reste attachée à la calotte (plus de « saucisse détachée »).
- Pièces peintes : une pièce dont le contour se recoupe est **écartée** (`acc` dans `material.ts`, ~1 sur 10⁵) plutôt que remplie de travers.

## 4. Matière : boucle fermée avec la palette de l'hôte
La palette `hairPalette` n'est pas linéaire en gris et dépend de la couleur. Mesuré sur `#2a1d18` : gris 50 → L 30, 98 → 49, 140 → 65, 200 → 86, 235 → 97 (affine : L ≈ 12 + 0,362 g, écart < 3 testé sur `#2a1d18` et `#0d0d12`). Le creux derrière le reflet (rapport **de luminance** 0,62-0,70) est donc appliqué en luminance puis reconverti (`tonal`, `PAL_FIT`). Le reflet atteint gris 235 → contraste ≈ 2,7 sur cheveux foncés (plage 2,6-3,28 : bas de plage). **Cheveux clairs / roux** : palette plus plate (rouge : 61 → 118 ; blond : 119 → 180) ⇒ contraste et creux atténués, la mesure de 60 (rouge, 3,08) n'y est pas atteignable — **limite connue**, voir PASS30-REMAINING.

## 5. Vérification (4 couches, `sleek/verify.ts`, sur la SORTIE du générateur)
- **Géométrie** : anneau et masses simples, pièces peintes simples et finies, largeurs ≥ 0. **Anatomie** : jonction visage / masse ; bord de frange ≤ 0,44 t au centre (sur les yeux au-delà) et ≤ 0,52 sur la tempe ; rideaux hors du visage ; aucune mèche > 0,2 H.
- **Style** : 4 tons décroissants, pas de gris > 235, couches band / lit / rim / hl / core présentes, reflets ≥ +20 gris au-dessus du corps.
- **Famille (espace des descripteurs)** : hauteur de frange, écart moyen entre pointes, longueur de queue de **chaque** mèche, rapport pointe / largeur max ≤ 15 %, matière (position, largeur, creux) dans les plages mesurées. Test « mord » : queue 0,6 H, reflet à 0,9, `rD` 0,9, reflet sombre, gris 250 → refusés.
- **Résultat** : 200 graines sans défaut (4 couches) ; `hair-sleek.test.ts` 14/14 ; rubans (géométrie / anatomie / style du moteur) 12 graines.
- **Rendu** (`scripts/hair-grammar/verify-render.ts sleek 1..40`, ajouté à `lib-render-verify.ts`) : 40/40 sur le visage 321, 8/8 sur le visage 777 — pas de trou, sommet couvert, rien sur le centre du visage, asymétrie ≤ 0,45, ≥ 13 niveaux de luminance. Blanc : max 2,43 % mesuré ; **vérifié sur l'image** : ce sont des pixels de bord anti-crénelés autour des pointes effilées (fond clair, 2 px d'un fond), pas des reflets ; seuil posé à 3 %.
- `SLEEK_LIMITS` (rubans) : **mesurées sur 60 graines du générateur** (volume 0,110-0,178 H, largeur 0,56-0,93 H…) — elles détectent un défaut grossier mais ne valident pas la fidélité (circulaire en partie : voir REMAINING).

## 6. Artefacts (`artefacts/hair-pass30/`)
`planche-12-graines.png`, `planche-4-visages.png`, `planche-couleurs.png`, `avant-apres.png`, `detail-frange.png` (pointes, reflet en peigne, ombre derrière le reflet, pointe sombre), `detail-calotte-reflet.png`, `detail-rideau-gauche.png`, `heads/` (PNG source), `measure/ref60.json`. Régénération : `artefacts-pass30.ts` puis `.py`.

## 7. Passe 31 : ombrage piloté par la géométrie (`strand/shade3d.ts`, `strand/cel.ts`)
- Le reflet n'est plus « posé » : calotte en ellipsoïde, éclairement Lambert (N·L) + reflet de fibre Kajiya-Kay (tangente 3D, puissance 14) ; lentille perpendiculaire à la mèche, dents du peigne ≥ `minTooth`, halo / cœur / filets ; tons postérisés (pas de 8) alignés d'une couche à l'autre.
- Plages de matière : `cyl 14-22`, `fibres 1-4`, `fibreContrast 8-14`, `diff 30-44`, `streaks 1-3`, `shadow 8-14` ; les nouveaux tirages sont sur un flux **séparé** (`seed × 6007 + 991`) : la géométrie des anciennes graines est inchangée (test : 14/14 ; empreinte des calottes, masses et tons figée dans `tests/hair-bob.test.ts`).
- Les pointes de couronne sont rentrées (0,8 au lieu de 0,9) pour supprimer les dents de scie des tempes : les **rubans** changent, pas les masses ni les tons. Rendu : 40/40 ; seule régression trouvée (graine 39, bande d'ombre hors contour) corrigée en supprimant la bande.
- Limite de la passe 31 (reflet = une lentille par mèche, chapelet au sommet) : **levée en passe 32** par la bande commune ; rejeu de l'ancien rendu avec `mat.legacyLens`. Cf. § 8.

## 8. Passe 32 : bande de reflet commune (`strand/band.ts`, `sleek/continuity.ts`)
- Le reflet de calotte et de rideau n'appartient plus à une mèche : deux courbes du repère de tête (bords haut et bas, peigne en fonction de `s`) sont **découpées par chaque mèche** ; les voisines partagent donc les mêmes bords. Enveloppe de groupe `groupEnvelope`, étirement plafonné (`MAX_SPAN`).
- Descripteur `hlContinuity` (alignement des morceaux) : médiane 0,317 en lentilles → 0,031 en bande (60 graines) ; borne `SLEEK_BOUNDS.hlAlign = 0,28` dans `verifySleek`.
- Détails, mesures et deux descripteurs écartés : `HAIR-PASS32-BAND.md`. Limites : `HAIR-PASS32-REMAINING.md`.

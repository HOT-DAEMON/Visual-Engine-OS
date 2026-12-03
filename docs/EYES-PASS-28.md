# Passe 28 — emerald, cornée, microrelief cutané, contrôles 01 / 02

Objectif : traiter la liste de `EYES-REMAINING.md` (emerald, cornée 03C / 03E / 03H, microrelief 07D, contrôles 01 / 02 sans feuille, règles de vérification dédiées). Principe : les références nourrissent les atomes existants, aucun moteur ajouté. Toute feuille nouvelle est **opt-in** : éteinte, le SVG est identique octet pour octet (prouvé par un test à chaque fois).
Artefacts : `artefacts/eyes-pass28/` (planches 01 à 04, `mesures.md`, `rapport.json`) ; script : `scripts/artefacts-eyes-pass28.ts`.

## 1. emerald (réf. 07)

Mesure (`references/eyes/07.jpg`, pixel par pixel) : **100 % des pixels sombres sont dans la moitié haute** (20 % de cette moitié, 0 % en bas), surtout à 0,7–0,9 R, plus un peu près de la pupille. C'est l'ombre de la paupière sur le dôme. Le moteur répartissait ses facettes noires au hasard (hachage uniforme) et à 0,6–0,7 d'opacité : elles ne passaient pas sous le seuil « sombre » (L < 50).

| | luminance | part sombre | saturation (pics) | écart radial |
|---|---|---|---|---|
| référence 07 | 128,8 | 0,101 | 0,738 | — |
| avant | 135,1 | 0,049 | 0,733 | 35,1 |
| après | 133,0 | **0,101** | 0,757 | **33,6** |

- `iris.detail.facets.shadeSide` (0 = passe 26 : octet pour octet) : à 1, les facettes sombres de `depth` forment un croissant opaque en haut, les facettes éclairées descendent en bas.
- `iris.detail.bubbles.cluster` (0 = passe 16) : 2 à 4 foyers, recouvrement toléré (le rejet passe de 5 % à −30 %), PRNG inchangé quand 0.
- Recette (`eye-iris-families-photo2.ts`) : `shadeSide` 0,7, `cluster` 0,7, `sizeSpread` 0,8, `rim` 0,55, 26 bulles, anneau externe `voids[1]` 0,35, `lift` 0,1.
- Contrainte découverte : `rim` 0,35 (parois plus discrètes) cassait `eye-iris-pass11` (« le contour est plus SOMBRE que le fond », écart de 2 pixels). Retenu : 0,55 (+24 px sombres).
- Preuves : `eye-pass14` (part sombre à ± 0,03, luminance à ± 10), `eye-iris-pass11/12/13/16`, `eye-iris-photo2`, `eye-pass26` verts ; `eye-pass28` : `shadeSide` monte le noir en haut sans le monter en bas, ≥ 85 % des pixels sombres en moitié haute, grappes plus serrées (distance au plus proche voisin).

## 2. Cornée et peau (EYE-03C / 03E / 03H / 07D)

| Feuille | Contrôle | Rendu | Preuve en pixels |
|---|---|---|---|
| `iris.detail.limbal.sharpness` (03C) | netteté / transition du limbe | l'iris reste clair jusqu'au liseré qui tombe au bord | profil radial plus abrupt (ρ = 0,82 → 0,985) ; sans effet à `strength` 0 |
| `microdetail.surface.gloss` (03E) | brillance | arc spéculaire du limbe côté lumière | les pixels changés sont dans l'iris |
| `microdetail.surface.wear` (03E) | état de surface | voile diffus + éclats déterministes ; éteint la brillance | centre de pupille plus clair (+6) |
| `microdetail.lidContact` (03H) | `depth`, `lower`, `softness` | ombre de la paupière haute (profondeur), de la basse (nouveau), flou | bande plus sombre ; rien hors ouverture |
| `microdetail.skinRelief` (07D) | `pores`, `lines`, `bump` | pores (creux + liseré opposé à la source), ridules parallèles aux paupières | 99 % des pixels changés hors de l'ouverture ; le liseré change de côté avec la source (image de différence) |

Géométrie partagée rendu / vérification : `geometry/eye/cornea-surface.ts` (arc, bandes de contact, courbe du liseré lacrymal), `skin-relief.ts`, `lid-surface.ts`. Chaque marque du microrelief est tirée par un PRNG dédié : en retirer une ne déplace pas les autres. Tous ces effets sont retirés sous le LOD `fine` (œil < 70 px).

## 3. Contrôles 01 / 02 créés

- **01B `lids.upper {bulge, visibility}`** : dôme éclairé (crête qui monte avec la lumière, ombre au bord libre et vers le pli) et ton de la peau de la paupière, sur la bande entre le bord libre et la hauteur du pli (`lids.crease.height`). Dessinée hors de l'ouverture, sous le pli et les cils. Preuve : profil vertical avec crête claire ET creux sombres ; tout hors ouverture ; la bande suit `crease.height`.
- **02C `canthi.inner.relief`** : liseré sombre à la base, ombre de modelé côté opposé à la source, reflet humide blanc côté source. Preuve : tout dans la caroncule ; sans caroncule, aucun effet.
- **02G `microdetail.tearFilm.ridge`** : liseré clair surélevé le long du tiers interne du bord inférieur, avec son ombre fine ; indépendant de `wetness`. Preuve : dans l'ouverture, tiers interne, côté bas.

## 4. Vérification G / A / S — `src/verify/eye-skin.ts`

22 contrôles, calculés avec les mêmes fonctions que le rendu sur le contour dessiné, branchés dans `verifyEye` :
- **geometry** : coordonnées finies ; microrelief et surface de paupière HORS ouverture ; ombre de contact sous la ligne médiane ; arc spéculaire au moins à moitié visible ; liseré lacrymal dans l'ouverture (≤ 20 % de la pointe rognée par le clip près du canthus).
- **anatomy** : pores à < 0,6 h au-dessus / 0,3 h sous le bord libre et entre les canthi ; ridules à ≤ 40° de la corde de la paupière ; arc du côté de la source ; cornée sèche sans reflet net ; surface de paupière sous l'arcade ; relief de caroncule seulement s'il y a une caroncule ; liseré dans le tiers interne.
- **style** : un paramètre invisible à cette taille est signalé orphelin (avertissement) ; voile ≤ 0,3 ; limbe net avec contraste.
Chaque règle a son test d'échec (`eye-pass28-verify.test.ts`, 10 tests) : un contour qui englobe tout, un œil mi-clos, un ppu trop petit, une caroncule absente.

## 5. Audit et tests

- `eye-pass20-audit` : 0 orphelin. L'audit avait d'abord signalé exactement les 8 feuilles nouvelles (parente `null`) ; elles sont déclarées dans un contexte d'allumage (`eye-param-audit.ts`).
- `eye-params-consumed` : 68/68 (balayages dans `eye-param-sweeps.ts`). Un balayage a échoué : `lids.upper.visibility` ne dépassait pas le seuil de 24 (écart cumulé RGB) à 7 % d'assombrissement ; le ton est désormais franc (30 % à 85 %).
- `eye-pass28` : 35 tests ; `eye-pass28-verify` : 10 tests.
- Régression : 124 fichiers sur 287 rejoués, 0 régression. `engine.test.ts` (`first-eye`) échoue sur la base non modifiée (vérifié sur une copie intacte).

## 6. Limites assumées

- Les valeurs de `skinRelief`, `surface`, `lidContact`, `lids.upper`, `relief`, `ridge` sont **réglées à l'œil** sur planche, non mesurées sur les références : aucune référence de `references/eyes` ne montre ces détails pixel par pixel.
- Sur tête entière (œil < 70 px) le microrelief, le contact et l'arc spéculaire sont retirés par le LOD ; seuls 01B, 02C et 02G s'y voient (planche 04).
- Fonds de test : les mesures « assombrir la peau » se font contre la couleur de la peau (un fond magenta, plus sombre que la peau, inverse le signe) ; un balayage de pixels exige 24 d'écart cumulé.
- emerald : luminance 133 pour 128,8, bulles encore plus nettes que la référence. ice (écart 69) non touché.

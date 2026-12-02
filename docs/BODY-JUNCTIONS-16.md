# Itération 16 — teinte visage / corps, haut plat du cou de profil, axe du cou sous la tête

Part de `BODY-JUNCTIONS-15-REMAINING.md`. Planches : `artefacts/body-16/` (README). Reste à faire : `BODY-JUNCTIONS-16-REMAINING.md`. Aucune des trois corrections n'est active par défaut dans `src` : chacune est une option, rendu par défaut inchangé (tests).

## 1. Ce qui était annoncé non traité, et ce qui est fait
| Point de l'itération 15 | État |
|---|---|
| Teinte du visage plus sombre que le corps (ΔE76 ≈ 10 hôte 11, ≈ 18 hôte 3) | corrigé (§2) |
| Haut plat du cou du corps qui dépasse derrière la mâchoire de profil | corrigé de deux façons indépendantes (§3, §4) |
| Décalage tête / corps de profil non mesuré | mesuré sur l'axe du cou (§4) ; corrigé en option ; alignement oreille / épaule non traité (REMAINING) |
| Seul `adultMale` sur deux hôtes | teinte : 13 archétypes + 6 hôtes ; haut du cou : `adultMale` hôtes 3 et 11 ; 6 archétypes vus de profil (planche `05`) |

## 2. Teinte : `skinAnchor` (`src/body/volume/skin-anchor.ts`)
- **Cause trouvée.** La tête 3D affiche `material.color` tel quel (médiane du visage = couleur de l'hôte : (168, 103, 88) hôte 3, (176, 159, 128) hôte 11). L'ombrage du corps part d'un albédo éclairci de 38 % vers la lumière de la palette (`shade-pixels.ts`) : une surface de face sort donc nettement plus claire que le visage.
- **Correction.** `frontalColor(M, alb)` évalue la formule de `paintInto` pour une surface de face (normale vers la caméra, sans ombre portée ni occlusion) ; `anchoredAlbedo` itère (6 fois, erreur < 1/255) vers l'albédo qui rend exactement `skin`. Le modèle de lumière (ombres, reflets, contour) est inchangé : seul le niveau moyen est recalé. Option `skinAnchor` de `PixelOpts` / `ShadeOpts`, défaut absent ≡ `false` (rendu identique, test), sans effet avec `lightModel: null`.
- **Mesure** (`src/verify/skin-tint.ts`, `scripts/body-16/tint-numbers.ts`, médianes de fenêtres fixes de face, ΔE76) :

| Hôte (`adultMale`) | avant | après |
|---|---|---|
| 3 | 20,72 | 0,39 |
| 11 | 12,33 | 0,38 |
| 5 | 21,28 | 0,41 |
| 7 | 3,97 | 0,36 |
| 20 | 13,48 | 0,76 |
| 31 | 10,67 | 0,37 |

  Les 13 archétypes sur l'hôte 11, après : 0,38 à 1,14 (`baby` et `toddler` 1,14, `child` 0,75, `adultFemale` et `elderMale` 0,52, les autres 0,38). Seuil `SKIN_TINT_DE_MAX = 3` : l'hôte 7, très clair, n'avait que 3,97 avant, la marge de ce seuil y est donc mince.
- **Visuel.** Planches `01` et `02` : la couture de teinte entre le menton et le cou a disparu, le corps garde son relief (les ombres restent celles du modèle). Planche `03` : couleurs mesurées.

## 3. Haut plat du cou : remontée selon l'angle (`neckRaiseFor`, `src/body/head-back.ts`)
- **Mesure** (`src/verify/neck-top.ts`) : on compare la composition et la tête seule de la même vue ; un pixel du corps dont le voisin du dessus est du fond est un pixel de bord exposé ; `maxRun` = plus longue suite horizontale (un bord plat en donne une longue, une pente de nuque une courte). Seuil `NECK_TOP_RUN_MAX = 8`. `exposed` est rapporté mais ne juge pas : les pentes saines en comptent 30 à 55.
- **Avant (`raise` 0,12).** Hôte 3 : 1 px de face, 20 (45°), 22 (90°), 11 (135°). Hôte 11 : 2, 27, 19, 26. Le défaut n’apparaît ni de face, ni (hôte 3) à 20° ni à 160°.
- **Règle.** `neckRaiseFor(yaw)` = 0,12 de face et de dos (coupe nucale de l'itération 11 inchangée), 0,20 de 45° à 135° (rampe lissée de 20° à 40° et de 150° à 165° d'écart à la face). Avec 0,20 seul : suite ≤ 4 px sur 8 cas (hôte 3 à 0°, 20°, 45°, 90°, 135°, 160° ; hôte 11 à 45° et 90°).
- Branchée dans `backFigure(…, 'auto')` ; aucun chemin de `src` ne compose tête et corps de profil.

## 4. Décalage tête / corps : `torso.neckLean` (`src/body/volume/neck.ts`)
- **Constat chiffré.** L'axe du haut du cou du corps est derrière le pivot de la tête 3D (z = 0, l'origine de la tête d'après `head-back.ts`) de 0,084 h (`baby`) à 0,145 h (`elderMale`) sur les 13 archétypes (hôtes 3 et 11), et le cou penche vers l'arrière en montant (haut − base = +0,03 à +0,14 h). C'est la cause du haut plat qui dépasse : le cou arrive trop en arrière sous le crâne. Planche `04`.
- **Option.** `torso.neckLean` (0–1, défaut 0 = inchangé) : l'axe du cou est déplacé de `−lean × z(haut)` au sommet, 0 à la base (raccord au tronc inchangé), lissé entre les deux. Les muscles du cou lisent `neck.point`, ils suivent. Avec `neckLean = 1` : écart au pivot < 0,005 h sur les 26 cas, pente de +0,03…+0,14 à −0,003…−0,06 h (le haut légèrement vers l'avant, jamais vers l'arrière).
- **Effet seul** (`raise` 0,12, `neckLean` 1) : suite ≤ 6 px aux vues 45°, 90°, 135° des hôtes 3 et 11, contre 11–27.
- **Configuration finale** (ancrage + `neckLean` 1 + remontée auto) : hôte 3 : 1 (0°), 2, 5, 1 px ; hôte 11 : 2, 3, 2 px (45°, 90°, 135°).

## 5. Couche de vérification (état)
| Cohérence | Ce qui est vérifié | Ce qui ne l'est pas |
|---|---|---|
| Géométrie | bord plat du haut du cou de profil (`neckTopExposure`) ; axe du cou sous le pivot de la tête (13 archétypes, test) | forme d'abat-jour (aucun critère, `widthGrowth` reste rejeté) ; continuité tête → cou → épaule |
| Anatomie | cou qui ne penche plus vers l'arrière en montant (test) | aucune référence mesurée : valeur de pente cible, alignement oreille / épaule, largeur du cou vs mâchoire |
| Style | ΔE76 visage / corps de face ≤ 3 (`skinTintMeasure`) | ombres et reflets du corps contre cel de la tête (la tête reste cel) |

## 6. Essais non retenus
Aucun code abandonné dans cette itération. Une seule alternative écartée avant de coder : décaler tout le corps par le pivot de la caméra (aligne le haut du cou mais éloigne la base, cou penché dans le mauvais sens).

## 7. Tests exécutés (tous verts)
`body-16` (10 : ancrage sur 5 teintes avec négatif, option absente ≡ `false`, `neckRaiseFor`, deux mesures sur rasters synthétiques, teinte réelle avec négatif, haut plat réel avec négatif, axe du cou 13 archétypes × 2 hôtes avec négatif, défaut inchangé, rendu de profil avec négatif) · `shader-exact`, `figure-layers`, `body-15`, `body-14`, `body-back`, `pipeline-relief`, `head3d-relief-light`, `body-11` (26), `body-back-relief-08` (21), `body-volumes`, `body-pixel`, `body-verify`, `body-contracts`, `body-geometry` (48 à eux cinq), `body-09` (48), `body-10` (33), `body-12` (17), `body-13` (4), `body-junction` (26). `tsc --noEmit` : les 6 erreurs d'avant (hors de ces fichiers), aucune nouvelle. Le reste de la suite n'a pas été exécuté.

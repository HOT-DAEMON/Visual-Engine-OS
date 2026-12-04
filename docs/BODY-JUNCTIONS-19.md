# BODY-JUNCTIONS-19 — acromion, cou, teinte de couture, orientation sur image, alignement tête / cou

Suite de `BODY-JUNCTIONS-18.md`. Chaque point : cause, mesure, fichiers, preuve visuelle, limite. Ce qui reste à faire : `BODY-JUNCTIONS-19-REMAINING.md`. Images : `artefacts/body-19/` (planches 01 à 05b), mesures brutes : `artefacts/body-19/mesures/`.
Tests : `tests/body-19.test.ts` (15). Les tests des itérations 16, 17, 18 (26) ont été relancés après les dernières modifications : 16 et 17 passent ; 18 a passé 10/10 au second passage, le premier passage avait échoué sur « 13 archétypes × 3 hôtes » (message non lu, délai de 30 s probable car le test dure 24 s, non vérifié).

## 1. Acromion gauche plus en arrière que le droit

- **Cause** : la torsion du contrapposto de `makeTrunk` (thorax tourné de `amount × twist × 9` degrés). Avec `contrapposto.amount = 0` ou `twist = 0`, l'écart gauche − droite vaut 0,0000 sur les 13 archétypes ; par défaut il est de −0,003 à −0,02 h (test). C'est une torsion de pose voulue, pas un défaut de construction.
- **Code** : `nearAcromionSide(yaw)` (`src/body/head-back.ts`) : `R` pour ]0°, 180°] (repère de `camera.ts` : à +90° on voit le côté droit), `L` sinon. `backFigure` mesure l'écart oreille – acromion sur l'épaule proche.
- **Limite** : aucune planche (c'est une mesure de géométrie, pas un rendu).

## 2. `neckForward` ne pouvait pas avancer la tête

- **Cause** : `neckForward` ∈ [0 ; 0,2] ne sait que reculer. **Ajout** : `torso.neckAdvance` ∈ [0 ; 0,3] ; l'avance nette est `neckForward − neckAdvance` (`build.ts`). Défaut inchangé (test : stations identiques à 0).
- `earShoulderShiftTo(acromionZ, porionU, h, cible)` : recul signé qui amène l'écart oreille – acromion à la cible (bornes −0,3 et 0,2). `backFigure` accepte `neckForward: { gapH }`.
- **Preuve** : planche 03 (`elderMale`, hôte 11, 90°) : cibles 0 / 0,114 / 0,25 h, reculs appliqués 0,193 / 0,079 / −0,057 h. La tête avance, le cou se penche sous elle, le menton dépasse.
- **Limite** : l'écart sur l'image n'est pas mesuré (il est atteint par construction) ; seule la distance menton – gorge l'est (§ 6).

## 3. Intérieur du tube du cou visible à 135° et de dos

- **Symptôme** : bande grise à violette de 25 px entre la tête et le cou (110, 72, 86 contre 161, 91, 74 pour la peau). Planche 01.
- **Cause** : le tube du cou est ouvert au sommet ; le mur arrière commence plus bas que le mur avant et la caméra voit l'intérieur du mur avant (normale vue de signe inversé, nz ≈ −0,96). Lu dans le G-buffer (`scripts/body-19/neck-column.ts`). Pente du premier anneau : |t.z| = 0,066 (3,8°, `adultMale`, hôte 11, `neckLean` 1) ; le mur arrière est 19 px d'hôte plus bas que le mur avant (hôte 3). **Ces deux chiffres ne sont pas réconciliés.** Une première version de ce texte donnait « 17 à 22° » : estimation fausse, corrigée par le test.
- **Essayé et abandonné** : échantillonnage plus dense du cou (13 points, 37 stations), aucun effet sur la colonne.
- **Retenu** : `torso.neckTopFlat` ∈ [0 ; 1] (défaut 0 = inchangé) ramène les anneaux du haut vers le repère horizontal, poids nul au-delà de 30 % de la longueur du cou. Essayé : plage de 30 % contre 50 % du cou ; pixels résiduels du critère d'alors (nz < 0) quasi identiques (41 contre 39, 31 contre 25), aucun gain notable, d'où 30 %.
- **Critère de géométrie** : `src/verify/neck-interior.ts`, pixels du cou à nz < −0,3 ; échec si une colonne en contient plus de 3 rangées.
- **Mesure** : sans `neckTopFlat`, 26 cas sur 26 en échec (33 à 48 rangées, hôte 11, 13 archétypes, 135° et 180°) ; avec, 52 cas sur 52 à zéro (hôtes 3 et 11). À 90° : zéro pixel avec et sans.
- **Attention** : le défaut reste 0. Les scripts des itérations 16 à 18 et `backFigure` montrent encore la bande à 135° et de dos tant que `neckTopFlat` n'est pas passé à 1.
- **Planche 01** : la couleur du corps diffère entre les colonnes sans / avec. Hypothèse non vérifiée : avec `neckTopFlat = 0`, le gain de couture (§ 4) est calculé sur une fenêtre qui contient l'intérieur sombre.

## 4. Teinte de la couture tête / corps

- **Cause de l'échec à 45° de l'itération 18** : la fenêtre fixe du corps ne voit pas la même chose selon le lacet (hôte 3, G-buffer : 92 % de cou de face, 64 % de cou et 36 % de sterno-cléido-mastoïdien à 45°, 82 % de tronc et 18 % de cou à 90°). Sur la peau seule l'hôte 3 restait à ΔE 4,16 (configuration sans `neckLean`). Couper occlusion ou ombre portée ne change pas la couleur (162,93,78 → 163,94,78) : la cause est la normale de la peau sous le menton, inclinée de 0,2 à 0,35 vers le bas, alors que l'ancrage de l'itération 16 est calibré sur une normale de face.
- **Essayés et abandonnés** : ancrage à la normale moyenne de la couture (45° bon, 90° dégradé à 2,7 et 3,5) ; ancrage sur la part diffuse seule (90° trop clair, ΔE 5,2). Le code de ces deux pistes a été retiré.
- **Retenu** : gain d'albédo en boucle fermée. `seam.ts` (`seamWindow`, `seamGain`, diagnostic `seamNormal`), option `skinAlbedoGain` de `renderVolumesPixel`, `skinAnchor: 'seam'` dans `scripts/lib/figure-back.ts` : un premier rendu ancré de face, mesure de la médiane de la peau de la couture, gain par canal, second rendu. De dos (cos < 0, |sin| < 0.5) la cible est la nuque rendue de la tête (la tête 3D rend sa nuque plus sombre que la base : hôte 11, 160,129,102 contre 176,159,128). Fenêtre de réglage ±0,06 h (±0,2 h avec découpage actif).
- **Mesure** : `skinTintMeasureMasked` (`skin-tint.ts`), médiane sur les seuls pixels de peau (`scripts/lib/skin-pick.ts`). La fenêtre de mesure est incluse dans la fenêtre de réglage : **seule la fenêtre de contrôle (plus bas, plus large, hors réglage) est indépendante.**

| Lacet | Hôte | Archétypes | Mesure (ΔE76, max) | Contrôle (max) |
|---|---|---|---|---|
| 45° | 3 | 13 | 0,91 | 3,48 (`adultMale` 2,94, `muscular` 3,14, `veryMuscular` 3,48) |
| 45° | 11 | 13 | 0,80 | 1,99 |
| 90° | 3 | 13 | 1,68 | 4,35 (les 13 au-dessus de 3 ; cause supposée : dégradé d'ombrage du tronc, non vérifiée) |
| 90° | 11 | 13 | 0,96 | 2,92 |
| 180° | 3 et 11 | 6 (`baby`, `child`, `teenFemale`, `adultMale`, `obese`, `elderMale`) | 0,91 | 1,93 |
| 135° | 3 et 11 | 6 | 0,99 (9 cas concluants sur 12) | 1,59 |

- **Planche 02** (`adultMale`, hôte 3) : à 45°, ancrage de face 2,07 / contrôle 4,69 ; couture 0,68 / 2,94. À 90° : face 0,90 / 4,77 ; couture 1,14 / 3,65 (la mesure est un peu moins bonne avec le gain, le contrôle meilleur). **Avec la configuration complète (`neckLean`, recul auto) l'ancrage de face est déjà sous le seuil à 45° : le gain améliore, il ne corrige pas un échec dans cette configuration.**
- **Limites** : 135°, hôte 3, `baby`, `child`, `teenFemale` : la nuque est cachée par les cheveux (0 à 68 px), mesure non concluante (`null`, test). Hôte 42 non mesuré en teinte. Ni hôtes féminins ni âgés (§ REMAINING).

## 5. Contrôle d'orientation sur l'image

- `src/verify/facing-image.ts` : décalage horizontal de la sclérotique (priorité) ou de la peau du visage par rapport au centre de la silhouette de la tête, signé par le sens de l'avant du corps. Statuts `ok`, `fail`, `inconclusive`.
- **Mesure** (hôte 3, `adultMale`, peau) : corrigée +0,066 / +0,185 / +0,239 h à 45° / 90° / 135° ; ancienne −0,113 / −0,212 / −0,138. Sclérotique : +0,064 (45°, marge de 0,014 sur le seuil 0,05) et +0,325 (90°). Planche 04.
- **Hôte 11** : à 45° la peau ne donne que +0,046 h, la sclérotique +0,092 ; c'est pourquoi la sclérotique est la mesure principale.
- **Hôte 42** (peau claire) : la peau ne discrimine pas (−0,003 / +0,003). Concluant par la sclérotique à 45° et 90° ; **non concluant à 135°**.
- Hôtes 3, 11, 42 seulement, `adultMale` seulement.

## 6. Alignement tête / cou de profil

- `src/verify/head-neck-alignment.ts` : distance menton – gorge (bord avant du corps à 0,06 – 0,12 h sous le menton). Plage retenue [0,03 ; 0,30] h, empirique. Profil seulement (|sin| ≥ 0,85).
- **Plage naturelle** (recul `auto`) : 0,075 à 0,147 h sur les 13 archétypes de l'hôte 3 ; 0,081 à 0,147 h sur `adultMale` et `child` des hôtes 11 et 42.
- **Contrôles** (`adultMale`, hôte 3) : à l'aplomb 0,003 (échec) ; avance marquée 0,219 (ok) ; tête reculée de 0,25 h −0,167 (échec) ; avancée de 0,25 h 0,374 (échec).
- **Limite** : une tête avancée de 0,1 h sans le cou (≈ +0,2) passe, elle ne se distingue pas d'une avance de tête voulue.

## 7. Couches de vérification

- **Géométrie** : `neck-interior`, `facing-image`, `head-neck-alignment` (nouveaux) ; `facing` (matrices), `neck-top` (bord plat) existants.
- **Anatomie** : bande écart oreille – acromion (`ear-shoulder.ts`, existante) ; pas de nouveau critère.
- **Style** : seulement la teinte de couture. Aucun critère de style de trait, de proportion ou de rendu.

## 8. Fichiers

Modifiés : `src/body/head-back.ts`, `src/body/volume/{neck,params,build,pixel,shade-pixels}.ts`, `src/verify/skin-tint.ts`, `scripts/lib/figure-back.ts`. Nouveaux : `src/body/volume/seam.ts`, `src/verify/{neck-interior,facing-image,head-neck-alignment}.ts`, `scripts/lib/{skin-pick,tint-back}.ts`, `scripts/body-19/*`, `tests/body-19.test.ts`, `artefacts/body-19/*`.
Sondes d'investigation conservées dans `scripts/body-19/` : `acromion-cause`, `tint-yaw-sweep`, `window-gbuffer`, `shading-ablation`, `strip-ablation`, `seam-normals`, `layers-probe`, `neck-column`, `back-step-probe`. Générateurs de planches : `artefacts-shots.ts`, `assemble-sheets.py`.

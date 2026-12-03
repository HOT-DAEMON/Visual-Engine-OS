# Itération 18 — orientation tête / corps, écart oreille – épaule au bon signe, teinte de profil

Part de `BODY-JUNCTIONS-17-REMAINING.md`. Planches et données : `artefacts/body-18/` (README). Reste à faire : `BODY-JUNCTIONS-18-REMAINING.md`. Reproduction : `scripts/artefacts-body-18.sh`.
Changement de défaut (scripts seulement, pas `src` de rendu) : `backFigure` oriente la tête avec `headYawFor(yaw)`. Le rendu de face (0°) et de dos (180°) est inchangé (test d'égalité de l'image). `headYaw: yaw` redonne l'ancien rendu.

## 1. Ce qui était annoncé non traité, et ce qui est fait
| Point de l'itération 17 | État |
|---|---|
| Incohérence de signe (`vec3.ts` z vers l'avant, image composée l'avant à gauche) | **cause trouvée et corrigée** (§2) |
| Écart oreille – épaule | **la formule de 17 avait le mauvais signe** : refaite, 13 × 3 hôtes, deux épaules (§3) |
| Épaule gauche, lacets intermédiaires | épaule gauche mesurée (§3) ; effet à 45° calculé (§3) ; rendu de la tête entière à 45°, 90°, 135° (planche `02`) |
| Teinte hors face (profil, trois quarts) | mesurée à 90° et 45° (§5) ; **45° échoue sur 2 hôtes sur 3** |
| Limite de `neck-top` | non levée (REMAINING) ; les 78 cas de bord plat sont refaits avec la bonne orientation (§4) |
| Hôtes féminins/âgés, marge de l'hôte 7, marche de `baby`/`child` | NON traité (REMAINING), sauf archétypes `Female`/`elder` pour la teinte (§5) |

## 2. Cause de l'incohérence de signe
- Repère du corps (`build.ts`) : creux sternal z = +81,6, C7 z = −0,5, sacrum z = −154,4 ; l'avant est z > 0. `toView` : x image = z·sin(lacet), donc l'avant du corps est à **droite** à +90°. Vérifié sur l'image : repères projetés par `toView`, cercle rouge (creux sternal) à droite, cyan (sacrum) à gauche, côté du ventre (planche `01`).
- Tête 3D (`head-turntable/math.ts`, `toCam`) : l'avant (0,0,1) va à x = −sin(lacet), donc à **gauche** à +90°. Les deux moteurs tournent en sens opposés à lacet égal.
- `backFigure` passait le même lacet aux deux : à 45°, 90° et 135° la tête regardait vers le DOS du corps. Les itérations 16 et 17 ont mesuré des bords plats et un alignement sur cette figure-là. L'« incohérence » de 17 était l'image montrant la tête à gauche et le corps à droite, lue comme « le corps est à gauche ».
- Correction : `headYawFor(yaw)` = −lacet ramené dans ]−180, 180] (`src/body/head-back.ts`). Planches `01` (repères, hôtes 11 et 3), `02` (45°, 90°, 135° ancien / corrigé), `06` (tête et buste, ancien 90° et corrigé 45°, 90°, 135°).
- Vérification de géométrie : `verifyFacing` (`src/verify/facing.ts`), directions calculées par les deux moteurs, échoue à lacet égal pour 30°, 45°, 90°, 135°, −45°, −90° et passe avec `headYawFor`. **Limite** : elle contrôle la rotation, pas le nez rendu ; la preuve sur image est la planche `01`.

## 3. Écart oreille – acromion, au bon signe
- L'itération 17 plaçait le porion à −0,0335 U ; il est à +0,0335 U (côté visage, donc z > 0 du corps) : erreur de 0,067 h. `earShoulderForward` et `earShoulderOffset` sont conservées, `@deprecated`, car `tests/body-17.test.ts` les teste. Nouveaux : `earAcromionGapH`, `earShoulderShift` (`head-back.ts`), `verifyEarShoulderBand` (`verify/ear-shoulder.ts`). Écart > 0 = oreille devant l'acromion.
- Vérifié sur l'image : le porion mesuré sur les repères tracés donne 0,153 h pour `adultMale`, égal au calcul (planche `01`, `03`).
- Écart épaule droite (h), identique à moins de 0,002 sur les hôtes 3, 11, 42 : `baby` 0,074 · `toddler` 0,085 · `child` 0,114 · `teenFemale` 0,140 · `teenMale` 0,143 · `adultFemale` 0,149 · `adultMale` 0,153 · `thin` 0,151 · `obese` 0,153 · `muscular` 0,154 · `veryMuscular` 0,155 · `elderFemale` 0,190 · `elderMale` 0,193. Il croît avec l'âge (test d'ordre). Épaule gauche : 0,005 à 0,014 h de plus (`veryMuscular` 0,169, `elderMale` 0,204), donc l'épaule gauche est plus en arrière.
- Référence : Korean Society of Physical Medicine (mesure photographique, plan sagittal) ne parle d'avance de tête qu'au-delà de 2,5 cm entre les verticales de l'acromion et du conduit auditif (légère 2,5–5 cm, modérée à sévère > 5 cm). **Hypothèse non sourcée** : hauteur de tête 22 cm (`ASSUMED_HEAD_HEIGHT_CM`) ; bande = 0,114 h. Avec elle les adultes sont à ≈ 3,3 cm, les âgés à ≈ 4,2 cm. Borne basse −0,02 h : un choix, aucune référence lue.
- Effet de la cible « à l'aplomb » de 17 : retirée comme défaut. `neckForward 'auto'` ramène maintenant l'écart au bord de la bande : 0 (`baby`, `toddler`, `child`, déjà dans la bande à 0,0004 h près) · `teenFemale` 0,027 · `adultMale` 0,039 · `elderMale` 0,079 h. `'plumb'` (écart 0) reste disponible. Effet visible mais modeste (planche `03`, ligne de plomb jaune) ; à 45° l'écart visible vaut 0,707 × l'écart de profil.
- 13 archétypes × 3 hôtes : 33 sur 39 hors bande sans recul, 39 sur 39 dedans avec `auto`. Bord plat avec `auto` à 90° : 26 cas sur 26 sous le seuil (max 6 px).

## 4. Bord plat du haut du cou, refait avec la bonne orientation
13 archétypes × hôtes 3 et 11 × 45°, 90°, 135° (78 cas, `raise` auto, `neckLean` 1, sans recul) : 0 échec, max 2 px à 45°, 6 px à 90° (`teenMale` hôte 11, `obese` hôte 3), 2 px à 135°. Seuil 8 px.

## 5. Teinte visage / corps hors face
- De face, la fenêtre du corps (0,29 à 0,44 h sous le menton) mesure la couture. De profil elle mesure un dégradé d'ombrage : ΔE76 hôte 11 de 0,89 (0,02–0,12 h) à 4,72 (0,29–0,44 h) ; hôte 3 de 1,21 à 6,48 ; décalage latéral de 0,05 h vers l'avant du corps 5,84, vers l'arrière 1,88. `profileWindows` (`verify/skin-tint.ts`) prend donc le corps juste sous le menton (0,02–0,12 h, ±0,04 h) et une fenêtre de joue du côté du visage.
- 90°, `adultMale`, `skinAnchor` : hôtes 3 / 11 / 42 : 1,21 · 0,89 · 0,58 (sans ancrage 20,89 · 11,94 · 6,07). 14 cas archétypes `teenFemale`, `adultFemale`, `elderFemale`, `elderMale`, `child`, `thin`, `obese` × hôtes 3 et 11 : ΔE 0,38 à 1,26, tous sous le seuil de 3 (planche `05`). Ces archétypes sont des **corps** ; les hôtes (visages) 3, 11, 42 ne sont pas choisis par genre ou âge.
- 45° avec `skinAnchor` : hôte 3 **4,52**, hôte 11 **3,65** (échec, seuil 3), hôte 42 2,24. Sans ancrage 18,02 · 9,85 · 5,22. Le corps y est plus sombre que le visage (ex. hôte 3 : visage [168,103,88], corps [161,92,77]). Cause non trouvée ; les fenêtres n'ont pas été retouchées pour passer.
- `skinAnchor` reste une option (non activée par défaut).

## 6. Les cas témoins de l'itération 16 changent
Avec la tête bien orientée, `adultMale` hôte 3 à `raise` 0,12 sans `neckLean` ne mesure plus que 2 px : le crâne couvre le haut du cou. Le défaut existe toujours : sur `raise` 0,12 sans `neckLean`, hôte 11, 90°, **10 archétypes sur 13 dépassent 8 px** (`toddler` 23, `teenFemale` 16, `teenMale` 16, `baby` 15, `child` 14, cinq autres 9) ; hôte 3 aucun. `neckLean` garde donc sa preuve. Les deux tests négatifs de `tests/body-16.test.ts` utilisent `toddler` hôte 11.

## 7. Tests
`tests/body-18.test.ts` (10 tests) : `headYawFor`, directions des deux moteurs (positifs et négatifs), image corrigée miroir de l'ancienne (corps seul identique, 180° inchangé), signe et formules, 39 cas de bande, bord plat à 90° sans recul et avec `auto`, teinte ancrée / non ancrée. `body-11` à `body-18`, `body-volumes`, `body-verify`, `body-back` passent. Les autres tests `body-*` (09 à 10, `body-back-relief-08`, `body-contracts`, `body-geometry`, `body-junction*`, `body-pixel`, `body-profile`, `body-render`, etc.) n'ont pas été relancés : aucun n'importe un module modifié (recherche par import), mais je ne les ai pas exécutés. `tsc` : les 7 erreurs préexistantes, aucune dans les fichiers de l'itération.

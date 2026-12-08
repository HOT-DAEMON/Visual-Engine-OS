# Yeux — passe 34 : canthi de prism-star, lime-cyan, fire-halo ; silhouettes à angle fixé ; épicanthus

Base : `3022688` (passe 33). Principe tenu : **aucun nouveau moteur, aucune recette par référence** ; une mesure recale une constante ou une famille existante, ou elle est consignée et NON adoptée.
Tests : `tests/eye-pass34.test.ts` (6), `tests/eye-pass32.test.ts` (assertion « non mesuré » mise à jour). Artefacts : `artefacts/eyes-pass34/`.

## 1. Mesure (outil existant étendu : `scripts/eye-refs/measure_canthi.py`, JSON `references/eyes/measures-canthi.json`)
- Un canthus se lit comme le moteur le lit (`canthusAngleDeg`) : angle au coin entre deux bords, à 0,1 w du coin. Chaque bord est une **polyligne annotée** (≥ 4 points) sur recadrage quadrillé ; coordonnées dans le script.
- Deux lectures quand le bord est ambigu (**A** bord extérieur du trait de paupière, **B** bord côté sclère / caroncule). Incertitude = max(demi-largeur à 90 % d'un bootstrap : σ = 3 px sur chaque point, w ± 5 %, graine fixe ; demi-écart A/B).
- **Règle d'adoption : incertitude ≤ 12°.** Sinon l'angle est consigné dans le JSON, rien n'est envoyé au moteur.

| canthus | angle | incertitude | statut |
|---|---|---|---|
| 04 prism-star, **externe** | 132,4° | ± 10,9° | **adopté** → `PHOTO2_IRIS_MEASURES['prism-star'].canthus.outerAngleDeg` |
| 04, interne | 106,9° | ± 20,1° | non adopté (A ≈ 87°, B ≈ 127° : le coin est arrondi, la caroncule le remplit) |
| 08a lime-cyan, interne / externe | 161,7° / 158,7° | ± 27,9° / ± 29,6° | non adoptés : l'œil est rond, les canthi sont des **arcs**, pas des coins (une corde de 13 px y est dominée par l'annotation) |
| 10a fire-halo, interne | 83,4° | ± 15,7° | non adopté (lectures A 82° et B ≈ 55° : diagonale sous les cils) |
| 10a, externe | — | — | **non mesuré** : entièrement sous des mèches de cheveux |
| 10a, **caroncule** | `#8c2227`, largeur 0,287 R | 235 pixels rouges / 412 | **adoptée** (même méthode que 10b) → `canthus.caruncle` |
| 08b | — | — | exclu : œil en perspective, l'angle de face n'y est pas défini |

## 2. Moteur
- `geometry/eye/canthus-angle.ts` : `roundnessForCanthusAngle(shape, canthi, side, deg)` (inversion de la géométrie réelle, **côté externe ajouté**) et `canthusAngleRange` ; `roundnessForInnerAngle` devient un alias (pas de doublon).
- `generation/eye-canthus-fit.ts` : un seul `pose()` pour les deux côtés ; seulement si `roundness` agit (plage ≥ 2°). Hors plage : angle atteignable le plus proche. Sans mesure : même objet.
- `CanthusMeasure.outerAngleDeg` ajouté ; recettes `prism-star` et `fire-halo` renseignées.

## 3. Ce que montre le rendu (`rapport.json`, planches 02 et 03)
| famille / silhouette | externe avant → après (mesure 132,4°) | interne |
|---|---|---|
| prism-star / almond | 125,2° → **132,4°** | 118,2° → 117,7° |
| prism-star / sharp | 141,2° → 136,4° (plancher atteignable, 4° d'écart) | inchangé (+0,4°) |
| prism-star / drooping | 132,6° → 132,4° | inchangé |
| fire-halo / almond | inchangé | caroncule recolorée et redimensionnée |
Le changement est **modeste** (≤ 7°) : visible sur la loupe du coin externe, pas sur tête entière (`04-tetes-entieres.png`).
Sur `sharp`, l'angle recalé de `roundness` bouge l'interne de 0,7° (recalage des apex, `enforceApexHeights`) : couplage réel, borné dans le test à 1,5°.

## 4. Silhouettes `round`, `chibi`, `angular` : état mesuré
Angles que le moteur produit (aucun paramètre ne les déplace sauf `roundness` sur `round`) :
`round` interne 134–151° / externe 152–161° · `chibi` 148° / 131° · `angular` 106° / 74° · `circle` 169° / 169°.
Références : seule 08a (Anya, `chibi` par la description du schéma) est lisible, et ses canthi sont des arcs (≈ 160°, ± 28°). **Aucune valeur n'est donc posée** : la mesure ne départage pas `chibi` (148°) de `round` ou `circle`. Les 32 silhouettes des planches 13/15/17 ont des angles de 17° à 176° (`measures-silhouettes.json`) mais ne sont pas rattachées à une silhouette du moteur : les rattacher serait une décision, pas une mesure.

## 5. Épicanthus
Examinées : 04, 05, 06, 07, 09, 11 (coin interne visible). **Aucun pli épicanthique n'est lisible** sur ces références (le coin interne reste ouvert, la caroncule est visible). Il n'y a donc aucune valeur de `epicanthicFold.amount` / `curvature` à recaler : le défaut 0 est cohérent avec elles. Non mesuré ≠ nul : l'absence est constatée à l'œil, sans mesure de pli.

## 6. Non traité (volontairement, avec la raison)
- Canthus externe de 07 et 10b : toujours non mesurables ; 10a externe : sous les cheveux. Rien n'est inventé.
- Amplitude de l'éclat sur peau foncée : **aucune référence à peau foncée** parmi les 46 → calibration impossible par mesure ; non touchée (la teinte est conservée, passe 33).
- Caroncule triangulaire de 10b : seules taille et teinte sont posées ; la forme triangulaire n'existe pas dans le moteur.
- Pas de nouvelle règle de vérification : les poses sont vérifiées par `eye-pass34.test.ts` (angle rendu ± 3° quand atteignable) ; une règle `verifyEye` dédiée n'a pas de seuil qui distingue l'ancien du nouveau (≤ 7°).
- ~230 fichiers de tests hors yeux **non rejoués** (1 CPU) ; `npm run regress` rejoué : voir § 7.

## 7. Contrôles exécutés
- `tsc` : 7 erreurs avant et après (préexistantes : `artefacts-figure-perf.ts`, `bob.ts`, etc.), aucune dans les fichiers touchés.
- `eye-pass32` (14), `eye-pass33` (14), `eye-gallery-ext3`, `eye-pass34` (6) verts. Résultat de `regress` et des fichiers galerie / visage : ci-dessous.

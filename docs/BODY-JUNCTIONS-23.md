# BODY-JUNCTIONS-23 — bouts de clavicule de dos des adultes

Suite de `BODY-JUNCTIONS-22.md`. Restes : `BODY-JUNCTIONS-23-REMAINING.md`. Preuves : `artefacts/body-23/`.

## Défaut
De dos, `thin`, `obese`, `elderMale` et `elderFemale` laissaient dépasser un morceau d'os à bord net au contour de l'épaule (planche 02). Mesure `clavicleExposure` (G-buffer 1400 px de haut, seuil 50 px, `src/verify/body-22.ts`), **sans correction** :

| Archétype | hôte 7 | hôte 3 | hôte 11 |
|---|---|---|---|
| thin | 74 | 77 | 75 |
| obese | 181 | 189 | 190 |
| elderMale | 63 | 67 | 67 |
| elderFemale | 62 | 64 | 64 |

L'hôte 1 n'a été mesuré qu'avec la correction (0 px), pas sans.

L'itération 22 n'avait mesuré que l'hôte 7 : le défaut n'est pas propre à l'hôte. Il est **bien plus grand aux trois quarts arrière** (hôte 7, `thin`/`obese` : 321 et 397 px à 135°, 560 et 517 px à 225°). Fichiers : `mesures/fit0-h3-h11-adultes.jsonl`, `mesures/auto-h7-135-225.jsonl`.

## Causes (mesurées au G-buffer, `scripts/body-23/`)
1. **Bout externe** : la clavicule va 14 à 22 unités plus loin que la dernière section du trapèze supérieur (`back.ts`, fin à `épaule.x − 0,015 H`). Dans l'encoche entre trapèze et enveloppe du bras, rien ne le recouvre de dos (voisins mesurés : fond et `trapezius.upper`).
2. **Partie médiale à 225°** (résidu après la borne : 63 à 85 px) : la clavicule est posée sur la coque du tronc (centre à un rayon au-dessus de la surface) et dépasse le contour du tronc du côté éloigné.

## Correction
- `clavicleTipFit` (0 à 1, défaut 0) : borne le bout externe au centre de la dernière section du trapèze supérieur + `clavicleTipMargin` × H (défaut 0). Sans effet avant 14 ans.
- `clavicleSink` (0 à 1, défaut 0) : réduit de 60 % (à 1) le décalage de surface des deux premières stations de la clavicule. Sans effet avant 14 ans.
- `backFigure` (`scripts/lib/figure-back.ts`) active les deux à 1 quand cos(lacet) < −0,2, sauf si l'appelant fixe lui-même l'un des deux. Option négative `clavicleFit: false` : ancien rendu.
- Fichiers modifiés : `src/body/volume/params.ts`, `src/body/volume/front.ts`, `scripts/lib/figure-back.ts`.

**Pourquoi pas dans le corps par défaut.** Essayé : `clavicleTipFit` = 1 dans le corps raccourcit la clavicule de face, qui s'arrête avant l'acromion (recadrage de face de `thin`, hôte 7). Rendu pire, donc abandonné pour la face ; la borne reste propre à la vue de dos.

## Résultats (hôte 7, défaut de `backFigure`, `mesures/defaut-fit-sink-h7-135-180-225.jsonl`)
| Archétype | 135° | 180° | 225° |
|---|---|---|---|
| thin | 0 | 0 | 0 |
| obese | 0 | 0 | 0 |
| elderMale | 0 | 0 | 16 (gauche) |
| elderFemale | 0 | 0 | 3 (gauche) |

À 180°, borne seule (`clavicleTipFit` = 1), les 13 archétypes sur l'hôte 7 : 0 px sauf `toddler` 15 et `child` 13 (enfants, non modifiés, sous le seuil). Adultes à 0 px sur les hôtes 1, 3, 11 avec `clavicleTipFit` = 1 (`mesures/fit1-*.jsonl`).

## Preuves visuelles (`artefacts/body-23/`)
- `planche-01-figure-entiere-{thin,obese,elderMale}.png` : figure de dos avec la tête entière, avant (haut) et après (bas), 135°, 180°, 225°.
- `planche-02-zooms-claviculaires.png` : zooms des zones modifiées, avant / après.
- `brut/` : images sources ; `mesures/` : une ligne JSON par cas.
- Régénération : `tsx scripts/body-23/board-shots.ts <archétype> 7`, puis `python3 scripts/body-23/planches.py`.
- Le rendu de face par défaut est identique octet pour octet à celui de HEAD (`thin`, hôte 7).

## Tests (`tests/body-23.test.ts`, 6 tests)
- thin, obese, elderMale à 180° : défaut ≤ 50 px ; négatif réel `clavicleFit: false` > 50 px.
- thin à 135° et 225° : idem (négatif 321 et 560 px).
- Géométrique : paramètres à 0 = ancien bout ; fit = 1 ramène le bout à la fin du trapèze ; l'ancien bout dépassait de plus de 10 unités.
- Enfants (`child`) : volumes de clavicule identiques avec ou sans les deux paramètres.
- `tests/body-22.test.ts` : le test « limite documentée » (`obese` > 50 px par défaut) est devenu un négatif réel avec `clavicleFit: false`.

## État de la suite
Passent : `body-23`, `body-22`, `body-21` à `body-14`, `body-11`, `body-10`, `body-09`, `body-back`, `body-back-relief-08`, `body-junction`, `body-junction-08`, `body-shoulder`, `body-pixel`, `body-profile`, `body-render`, `body-verify`, `body-volumes`, `body-geometry`, `body-contracts`, `body-legs-ref02`, `figure-*` (empreintes `figure-layers` inchangées, aucune régénération).
Échecs **hérités, vérifiés sur HEAD sans mes changements** : `body-13` (2 : cou-crayon, `baby` hôte 3) et `body-12` (1 : début d'élargissement du cou de dos pour 13 archétypes).

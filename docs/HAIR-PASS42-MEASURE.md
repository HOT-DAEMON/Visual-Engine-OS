# Passe 42 — mesures (scripts/hair-grammar/measure-pass42.ts)

12 graines × 3 familles (longs lisses, carré, ondulé), 1 pièce de mèche sur 9 pour l'écart de tracé. `lissé` = sortie de la passe 41, `coins vifs` = passe 42.

| famille | écart de tracé p50 (H) | p99 | max | marche de ton médiane (max graines) | p90 (max) |
|---|---|---|---|---|---|
| longs, lissé | 0,0030 | 0,0088 | 0,0134 | 5 | 11 |
| longs, coins vifs | 0,00007 | 0,00064 | 0,0051 | 2 | 7 |
| carré, lissé | 0,0032 | 0,0094 | 0,0129 | 5 | 9 |
| carré, coins vifs | 0,00007 | 0,00068 | 0,0045 | 2 | 7 |
| ondulé, lissé | 0,0033 | 0,0106 | 0,0119 | 5 | 11 |
| ondulé, coins vifs | 0,00009 | 0,0028 | 0,0080 | 2 | 7 |

## Lecture
- L'écart de tracé est la distance maximale entre le Bézier aplati de la tranche et son polygone (unités de cellule, 1 H = 1000, car `smoothPath` arrondit à 0,01 : une première mesure en hauteurs de tête était faussée par cet arrondi, écartée).
- Bornes du vérificateur : voir « Recalibrage » ci-dessous (la première, posée sur 12 graines, était trop serrée).
- Le max reste à 0,005-0,008 H sur quelques pointes très fines (virage < 50° mais courbure forte) : traité par le p99, pas par le max.
- Les ondulés n'avaient pas de `glide` : médiane 5 → 2 grâce à `WAVY_GLIDE` (valeur DÉDUITE, non mesurée).
- Aucune de ces valeurs n'est une mesure de la réf. 06 : ce sont des mesures du MOTEUR contre ses propres défauts. Ce qu'une référence confirmerait (dégradé continu) est lu à l'œil sur 06.

## Recalibrage sur 240 têtes (60 graines × 4 familles, `scripts/hair-grammar/calibrate-pass42.ts`)
Première borne (p99 ≤ 0,004 H, posée sur 12 graines) ÉCARTÉE : la tête « long ondulé » graine 26 donnait 0,0041 et faisait échouer `tests/hair-wavy.test.ts` et `tests/hair-pass35.test.ts`. p99 d'écart PAR TÊTE :

| famille | coins vifs (min / médiane / max) | lissé (min / médiane / max) | marche médiane max (vifs / lissé) | p90 max (vifs / lissé) |
|---|---|---|---|---|
| longs | 0,0007 / 0,0016 / 0,0027 | 0,0073 / 0,0082 / 0,0101 | 2 / 5 | 8 / 11 |
| carré | 0,0007 / 0,0014 / 0,0030 | 0,0077 / 0,0085 / 0,0107 | 2 / 5 | 8 / 10 |
| carré ondulé | 0,0010 / 0,0021 / 0,0035 | 0,0087 / 0,0101 / 0,0113 | 2 / 5 | 8 / 11 |
| long ondulé | 0,0011 / 0,0023 / 0,0041 | 0,0083 / 0,0100 / 0,0111 | 2 / 5 | 8 / 11 |

Bornes retenues : écart p99 ≤ 0,0055 H (max vifs 0,0041 < borne < min lissé 0,0073) ; marche médiane ≤ 2,6 (vifs ≤ 2, lissé min 3, marge faible) ; p90 ≤ 9,5 = plafond de sanité seulement (lissé min 4 : ne discrimine pas).

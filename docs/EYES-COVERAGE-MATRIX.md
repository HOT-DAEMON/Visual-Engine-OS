# Matrice de visibilité des yeux (§ 7 et § 8.1 de la spec universelle)

Générée par `tsx scripts/eye-universal-matrix.ts doc` ; graines 3, 8, 21. Mesure par ablation : le composant est retiré et les pixels changés sont comptés (seuil 4).
Tous les composants sont ALLUMÉS avant la mesure (un iris sans motifs reçoit `koi-flame`) : la case dit s’il PEUT se voir, pas s’il est tiré. `**0**` = invisible dans ce contexte.

## Contextes

| Composant | paire | visage | personnage | tete-lacet-0 | tete-lacet-35 | tete-lacet-90 |
|---|---|---|---|---|---|---|
| motifs-iris | 3/3 · 25078 | 3/3 · 1765 | 3/3 · 488 | 3/3 · 1978 | 3/3 · 1652 | 3/3 · 517 |
| pupille | 3/3 · 4324 | 3/3 · 333 | 3/3 · 107 | 3/3 · 476 | 3/3 · 396 | 3/3 · 119 |
| reflets | 3/3 · 2532 | 3/3 · 218 | 3/3 · 67 | 3/3 · 368 | 3/3 · 314 | 3/3 · 105 |
| cils-hauts | 3/3 · 5564 | 3/3 · 624 | 3/3 · 207 | 2/3 · 121 | 2/3 · 116 | 2/3 · 25 |
| cils-bas | 2/3 · 326 | 2/3 · 44 | 2/3 · 11 | 2/3 · 9 | 2/3 · 9 | 1/3 · 3 |
| sourcil | 3/3 · 17693 | 3/3 · 1536 | 3/3 · 467 | 3/3 · 1212 | 3/3 · 996 | 3/3 · 211 |
| caroncule | 3/3 · 943 | 3/3 · 74 | 3/3 · 23 | 3/3 · 35 | 3/3 · 21 | **0** |
| pli | 3/3 · 36966 | 3/3 · 3175 | 3/3 · 936 | 3/3 · 2404 | 3/3 · 1969 | 3/3 · 429 |
| liner | 2/3 · 7271 | 2/3 · 890 | 2/3 · 294 | 2/3 · 345 | 2/3 · 268 | 2/3 · 152 |
| ligne-humide | 3/3 · 1492 | 3/3 · 156 | 3/3 · 41 | **0** | **0** | **0** |
| microdetail | 3/3 · 24221 | 3/3 · 1693 | 3/3 · 621 | **0** | **0** | **0** |
| perioculaire | 3/3 · 76169 | 3/3 · 6980 | 3/3 · 1829 | **0** | **0** | **0** |
| cornee | 3/3 · 20118 | 3/3 · 1480 | 3/3 · 407 | 3/3 · 163 | 3/3 · 139 | 3/3 · 44 |

## Résolutions (largeur de l’ouverture en pixels, œil isolé)

| Composant | 16 | 24 | 32 | 48 | 64 | 96 | 128 | 256 |
|---|---|---|---|---|---|---|---|---|
| motifs-iris | 3/3 · 42 | 3/3 · 87 | 3/3 · 150 | 3/3 · 325 | 3/3 · 557 | 3/3 · 1234 | 3/3 · 2155 | 3/3 · 8480 |
| pupille | 3/3 · 10 | 3/3 · 22 | 3/3 · 35 | 3/3 · 69 | 3/3 · 110 | 3/3 · 229 | 3/3 · 384 | 3/3 · 1497 |
| reflets | 3/3 · 6 | 3/3 · 12 | 3/3 · 20 | 3/3 · 39 | 3/3 · 65 | 3/3 · 131 | 3/3 · 228 | 3/3 · 875 |
| cils-hauts | 3/3 · 32 | 3/3 · 58 | 3/3 · 86 | 3/3 · 147 | 3/3 · 213 | 3/3 · 403 | 3/3 · 611 | 3/3 · 1926 |
| cils-bas | 2/3 · 3 | 2/3 · 6 | 2/3 · 8 | 2/3 · 12 | 2/3 · 18 | 2/3 · 31 | 2/3 · 45 | 2/3 · 122 |
| sourcil | 3/3 · 55 | 3/3 · 96 | 3/3 · 156 | 3/3 · 315 | 3/3 · 519 | 3/3 · 1054 | 3/3 · 1750 | 3/3 · 6133 |
| caroncule | **0** | 2/3 · 5 | 3/3 · 10 | 3/3 · 16 | 3/3 · 25 | 3/3 · 52 | 3/3 · 87 | 3/3 · 326 |
| pli | 3/3 · 102 | 3/3 · 188 | 3/3 · 316 | 3/3 · 636 | 3/3 · 1051 | 3/3 · 2160 | 3/3 · 3616 | 3/3 · 12916 |
| liner | 2/3 · 32 | 2/3 · 60 | 2/3 · 96 | 2/3 · 178 | 2/3 · 274 | 2/3 · 518 | 2/3 · 813 | 2/3 · 2589 |
| ligne-humide | **0** | 1/3 · 3 | 3/3 · 9 | 3/3 · 19 | 3/3 · 40 | 3/3 · 91 | 3/3 · 152 | 3/3 · 519 |
| microdetail | 3/3 · 40 | 3/3 · 88 | 3/3 · 147 | 3/3 · 332 | 3/3 · 577 | 3/3 · 1270 | 3/3 · 2222 | 3/3 · 8759 |
| perioculaire | 3/3 · 112 | 3/3 · 239 | 3/3 · 428 | 3/3 · 953 | 3/3 · 1685 | 3/3 · 3789 | 3/3 · 6704 | 3/3 · 26613 |
| cornee | 3/3 · 31 | 3/3 · 69 | 3/3 · 120 | 3/3 · 271 | 3/3 · 476 | 3/3 · 1021 | 3/3 · 1781 | 3/3 · 6813 |

## Composants créés par défaut (contexte visage, avant allumage)

motifs-iris 0/3, pupille 3/3, reflets 3/3, cils-hauts 3/3, cils-bas 3/3, sourcil 3/3, caroncule 2/3, pli 3/3, liner 0/3, ligne-humide 3/3, microdetail 0/3, perioculaire 0/3, cornee 0/3.

# artefacts/body-20 — preuves visuelles de l'itération 20

Planches (rendus : `scripts/body-20/shot.ts` et `layers-dump.ts` ; assemblage : `scripts/body-20/assemble-sheets.py <RAW> artefacts/body-20`) :

| Planche | Contenu |
|---|---|
| `01.png` | Tête entière à 45°, 90°, 135° : coupe plate (ancien) contre découpe automatique (nouveau), `adultMale`, hôte 3 |
| `02.png` | Nuque de dos à 150°, 165°, 180° : ancien (triangles de mâchoire, collier, queue tranchée, bande grise) contre masque de nuque |
| `03.png` | Nuque à 180° sur cinq hôtes (cheveux sombres, blonds, châtains, crâne nu foncé, crâne nu clair). **Montre un défaut non corrigé : bloc de peau sous les cheveux de l'hôte 1** |
| `04.png` | Pointe parasite du contour sous la mâchoire à 90°, avant / après le filtre (×7) |
| `05.png` | Contour du corps, sans / avec, à 90° et 180° (écart de style 0,78–0,94 contre 0,04–0,22) |
| `06.png` | Intérieur du cou, corps seul, `neckTopFlat` = 0 contre automatique, 110° et 135° |
| `07.png` | Trois archétypes (`child`, `adultFemale`, `elderMale`) à 90°, 135°, 180° |
| `08.png` | De face, 0° et 20° : la coupe plate tranchait la tête sous le nez |

`mesures/` : sorties brutes (une ligne JSON par cas). `head-cut-auto.jsonl` (nouvelle découpe, 11 hôtes × 90°, 150°, 180°), `head-cut-flat.jsonl` (ancienne coupe, 14 cas), `style.jsonl` (écart de style, avec et sans contour de corps).
Les rendus ancien / nouveau de ces planches ne diffèrent que par `headCut`, `bodyOutline` et `neckTopFlat` : ancien = `headCut: 'flat', bodyOutline: 0, neckTopFlat: 0`.

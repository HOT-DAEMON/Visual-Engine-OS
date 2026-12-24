# Modèle anatomique (bouche volumétrique)

Retour : [MOUTH3D.md](MOUTH3D.md)

## Repère et unités

Millimètres ; x vers la droite de l'image, y vers le bas, z vers l'avant ; origine au stomion au repos. Sur une tête hôte, l'échelle suit la largeur de bouche de cette tête.

## Lèvres (`anatomy/lip-rig.ts`, `lips.ts`)

Invariants :
1. les deux lèvres convergent en pointe à la commissure (épaisseur et fente nulles) ;
2. l'étirement amincit, la moue épaissit et projette (loi d'épaisseur en fonction de la largeur) ;
3. la lèvre inférieure suit la mandibule, les commissures n'en suivent que 40 % ;
4. l'orbiculaire (`seal`, `press`) peut garder les lèvres closes mâchoire ouverte.

Chaque coupe sagittale va du liseré au sommet bombé, au bord de contact, puis à la muqueuse et au fond de vestibule. La ligne de fermeture est en « M » (tubercule), l'arc de Cupidon vient de l'épaisseur.

## Denture (`arch.ts`, `teeth.ts`)

- 14 dents par arcade (sans troisièmes molaires), sur une parabole parcourue en longueur d'arc.
- Dimensions adultes moyennes (`tooth-table.ts`), accordées aux rapports de Bolton.
- Recouvrement 2,6 mm, surplomb 2,4 mm.
- Les neuf familles viennent de `face/mouth/ext/dentition-families.ts` (réutilisées) ; chaque dent se surcharge ensuite.
- Couronne : sections en carré arrondi, amincissement vers le bord ; mamelons, pointe canine, cuspides, usure, fracture.

## Gencives (`gums.ts`)

Feston continu : collet de chaque dent + recouvrement + papille. Bord marginal roulé, gencive attachée piquetée, fond de vestibule. Une dent absente laisse une crête plate.

## Mandibule (`pose/mandible.ts`)

Condyles à ±52 mm, 32 mm au-dessus et 92 mm en arrière du stomion. Ouverture : rotation (jusqu'à 27°) puis translation en bas et en avant. Propulsion : translation des deux condyles. Latéralité : pivot autour du condyle travaillant. Dents et gencive inférieures, plancher, langue et menton suivent le même déplacement.

## Peau et muscles (`skin.ts`)

Anneaux tendus du liseré jusqu'à la surface de la face : philtrum, sillons nasogéniens, sillon mentolabial, menton, pommettes, joues gonflées ou creusées, fossettes, plis d'amertume, rayons de l'orbiculaire, grain du mentonnier.

## Salive (`saliva.ts`)

- Filament : section en 1/√longueur, plus fin au milieu, flèche selon la gravité ; au-delà de `breakLength`, deux larmes pendantes.
- Gouttes étirées par la gravité, nappe horizontale au plancher, filet qui descend sur la peau.
- La gravité est recalculée dans le repère de la tête à chaque pose.

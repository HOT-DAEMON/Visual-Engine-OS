# Couronne bouclée : réalisme et jonction (passe 24)

`puff/puff.ts` + `puff/kit.ts`. Les contrôles : `HAIR-FAMILY-VALIDATION.md` §5.

## Générateur piloté par les descripteurs
Les **commandes** sont `above` (volume au-dessus du crâne), `jawT` (descente), `lean`, `skew` ; `ry` et `cy` sont **déduits** (`ry = (jawT + above)/(1 + sin)`). Une graine = un point dans l'espace des descripteurs, pas un tirage de rayons.

## Ce qui rend la masse crédible (vu sur rendus, pas supposé)
- **Fer à cheval festonné** : ellipse extérieure à festons + ouverture intérieure qui épouse le visage (la couronne n'est pas un disque derrière la tête).
- **Dissymétrie réelle** : `lean` et `skew` de **même signe** (opposés, ils s'annulaient : symétrie 0,95).
- **Boucles** : spirales d'Archimède posées par rejet de collision (`kit.spiral`), nuance = lumière du haut + bord ; **boucles pendantes** (`ringlet`, hélice amortie) à la lisière basse ; **boucles échappées** sur les flancs seulement (au sommet elles créaient un pic de plus : graine 138, 4 pics).
- **Bandes de ton** par réduction/décalage de l'anneau (4 niveaux).

## Origine de la cale de la graine 7 (cause racine)
`jawBacking` = fond sombre derrière le visage, ×1,18 avec bas plat à `jawT + 0,02` : une bande plate sous la joue. Les autres défauts vus au rendu : « bavoir » (dalle entre lobes), coupe basse plate, pointes sombres.
Corrections : ouverture suivant l'**enveloppe basse** de la demi-largeur des visages hôtes (`FACE_LOW`, minimum mesuré sur 12 visages aléatoires via `halfWidthAt`) ; bas de lobe en demi-ellipse ; fond serré (+0,015 H, plafonné par l'extérieur −0,03) ; `jawT` ≤ 0,9 ; `NECK_HALF` = 0,06.
`FACE_LOW` couvre aussi le **dôme** du crâne (t < 0,38 : 0,12 H à t = 0,02 … 0,34 à t = 0,3), nécessaire aux familles dont le bas de masse est au-dessus de la tempe (touffes jumelles) ; `openingRing` accepte alors `jawT < TEMPLE_T`.

## Preuves
`artefacts/hair-pass24/` : `crown-sheet.png` (8 graines, 8 visages), `faces-x-seed-crown7.png` (graine 7 sur 8 visages : plus de cale ni de tête chauve), `ref-vs-gen.png`.

## Reste à faire
Reflets et teinte racine → pointe (luminance seule) ; pas de mèches indépendantes à la lisière ; profil 3/4 ; coupes longues (03, 37) et « puff haut » (h08 de face) ; fond sous le visage encore aplat sombre ; pas de hash visuel de non-régression.

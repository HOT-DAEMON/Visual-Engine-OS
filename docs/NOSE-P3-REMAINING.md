# Nez — Priorité 3 : ce qui reste

## Défauts visibles
- `busqué` : ressaut en haut du dos de profil, plus net en greffe (dos busqué, pointe charnue, base fine), où l'ombre ondule de face.
- `retroussé` : petite queue au sommet de l'ombre.
- Contre-plongée : aiguille au-dessus de la pointe moyenne ; grande pointe au contour ouvert en haut.
- Deux dômes : de trois quarts, les reflets se réduisent à un point.
- Attache pincée et dômes hauts : discrets, surtout en 2D.

## Différenciation de face insuffisante
`droit` / `ensellure`, `droit` / `bifide`, `ensellure` / `bifide` restent proches. À l'échelle de la tête entière,
les écarts de face restent discrets.

## Réglages partiels
- `wall` ne marque rien sur le côté éclairé (convention du dessin).
- Le moteur 3D par régions (sans `volume`) suit évasement, hauteur et narines, pas `lift`, `wall`, `groove` ni `pinch`
  (déduit du code, non contrôlé en image).
- Combinaisons rares : aucune politique de tirage qui les favorise.

## Tests
Échecs constatés à l'identique sur la version d'origine : `nose-grammar` (4, dont la diversité : 10ᵉ centile 0,0756
contre 0,0896 exigé ; origine 0,0707), `nose-volume-cel` (1), `nose-volume` `fin/31` (`vol.nose.tip-ala`).
Relancés : `face-nose`, `nose-grammar`, `nose-volume-cel`, dessin, morphologie, crâne, et le groupe « règles de géométrie »
de `nose-volume`. Les autres fichiers et le reste de `nose-volume` n'ont pas été menés à terme (limite de temps).

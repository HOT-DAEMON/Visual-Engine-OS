# Nez volumétrique : ombre dessinée

Retour d'origine : les ombres sous le nez étaient fragmentées et donnaient une impression de surface sale, au lieu d'une ombre posée par un animateur.

## Cause

Sous le nez s'empilaient ombre propre, ombre portée, cœur d'ombre, rebond de la lèvre, assombrissement des plis et dégradé des narines.

## Principe (`nose-volume/cel.ts`)

| Zone | Dessin |
|---|---|
| Dessous du nez | une forme, bornée par une courbe continue sous la pointe et les ailes, inclinée selon la lumière |
| Aile opposée à la lumière | dans l'ombre sous son pli, bordée par l'arrondi de la pointe |
| Lèvre | un croissant effilé, décalé à l'opposé de la lumière, profondeur `volume.shadow` |
| Narines | une forme pleine à bord net |
| Flanc du dos | inchangé (calculé) |

Un seul ton, bord anticrénelé, courbes en 3D (elles suivent les rotations). Cotes : choix de style, non mesurés.

## Réglage `volume.material.shading`

- `drawn` (défaut, styles à aplats) : ce qui précède. `bounce`, `core` et `crease` n'agissent pas sur le nez.
- `computed` : ancien calcul par pixel, où ces trois leviers agissent. Le style `soft` est toujours calculé.

## Vérification

- `vol.nose.cel-edges` (`verify-cel.ts`) : longueur des bords de ton rapportée à la surface, moyenne de trois vues, maximum 7.
- En mode dessiné, `creases-in-shadow`, `shadow-tones`, `creases-lit`, `creases-any-light` et `light-moves` sont rapportées sans bloquer.
- Test : `tests/nose-volume-cel.test.ts`.

## Preuves

`artefacts/nez-ombre-dessinee/` : tête entière et gros plans ; dans chaque paire, `computed` au-dessus, `drawn` au-dessous.

## Limites et reste à faire

- Bords droits visibles par endroits sur le côté à l'ombre (limite entre forme dessinée et flanc calculé).
- Le flanc du dos n'est pas dessiné : anguleux sur `aquilin`.
- L'ombre dessinée réagit moins à la lumière que l'ombre calculée (`light-moves`).
- Jonctions autour des narines encore irrégulières : c'est la géométrie, non retouchée par ce lot.
- En `computed`, `creases-in-shadow` échoue sur `droit` (0,40 pour 0,60) depuis le commit du sillon alaire.

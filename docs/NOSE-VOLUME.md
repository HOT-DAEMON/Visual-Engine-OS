# Nez volumétrique (tête 3D)

Suite de `NOSE-3D-REGIONS.md`. Vérification : `NOSE-VOLUME-VERIFY.md`. Lumière et matière : `NOSE-VOLUME-LIGHT.md` (vérification : `NOSE-VOLUME-LIGHT-VERIFY.md`). Cœur d'ombre : `NOSE-VOLUME-SHADOW.md` (vérification des vues : `NOSE-VOLUME-VIEWS.md`). Restes : `NOSE-VOLUME-REMAINING.md`.

## Activation

`anatomy.nose = { finish: 'sculpted', volume: {} }`

Opt-in : sans `volume`, le nez par régions (`sculpted`) et le nez `veil` ne passent pas par ce code.
Avec `finish: 'veil'`, `volume` est **ignoré sans message**.

| Champ | Défaut | Rôle |
|---|---|---|
| `skin` | 0,5 | Épaisseur de peau : fine = cartilages lisibles ; épaisse = pointe charnue et fondue |
| `depth` | 0,55 | Profondeur des cavités narinaires (et noirceur du fond) |
| `septum` | 0 (−1…1) | Déviation de la cloison : columelle décalée, narines inégales |
| `gloss` | 0,5 | Reflet de la pointe et de l'arête |
| `shadow` | 0,35 | Longueur de l'ombre portée sur la joue (choix de style) |
| `depthSkew` | 0 (−1…1) | Approfondit une narine (−1 la gauche, +1 la droite, jusqu'à ×1,6) ; l'autre garde sa profondeur |
| `material.core` | 0,6 | Cœur d'ombre : ton plus profond au contact de l'ombre portée et dans les plis (0 = ombre d'un ton) |
| `columella.thickness` | 0,5 | Épaisseur de profil de la colonne (0,5 = section ronde) |

`alae.thickness` et `alae.attachment` (paramètres du nez, pas du volume) sont lus par le volume : voir `NOSE-VOLUME-ANATOMY.md`.

## Principe

Une **seule surface** : un champ de distance signée (`sdf.ts`), polygonisé par tétraèdres marchants au pas de 0,0019 U (`mesher.ts`).
Les dimensions viennent de la même géométrie 2D que la vue de face (`data.ts`) : il n'y a pas de morphologie parallèle.

Couches, de l'intérieur vers la peau :

1. Pyramide ostéo-cartilagineuse : section à flancs inclinés, profil du crâne conservé, léger ressaut à la jonction os-cartilage sous peau fine.
2. Lobule et dômes (cartilages alaires), avec une supra-pointe inclinée qui se fond dans l'arête.
3. Ailes, rebord narinaire en arc, massif de la base.
4. Plan de base incliné : plus les narines sont visibles, plus il remonte vers la pointe.
5. Columelle en trois points avec ses deux pieds.
6. Cavités creusées (`cavity.ts`) : ouverture dans le plan de base, grand axe convergent vers la pointe.
7. Congé vers la joue.

Une cavité ne perce jamais la paroi : l'ouverture est d'abord reculée, puis moins profonde, puis rétrécie (jamais sous 60 %).
L'asymétrie règle largeur, hauteur, projection des ailes, taille et angle des narines. La petite narine garde au moins 78 % de la grande.

## Rendu (`paint.ts`)

| Technique | But |
|---|---|
| Ombre propre marchée dans le champ | Remplace l'ombre en espace écran, qui découpait la base en éclats |
| Occlusion de contact lue sur le champ | Sillons et jonctions, sans l'anneau sombre autour du nez |
| Transfert de normales : plan de base, sphère à la pointe, visage au profil strict | Frontières d'ombre nettes au style cel |
| Une seule décision lumière/ombre pour la base | Elle basculait pixel par pixel autour du seuil |
| Sillon alaire 3D (`groove.depth`, `groove.length`) | Le trait qui fait lire l'aile |
| Trait sous la pointe (V, U ou plat selon `tip.point`), sillon médian (`tip.cleft`) | Loi des petites pointes |
| Accent sur la lèvre de la narine | Lecture de face |

La géométrie ne change jamais avec la caméra. Seul l'**éclairage** dépend de la vue (profil strict, vue de dessous).

## Causes de fond trouvées

| Symptôme | Cause | Correction |
|---|---|---|
| Pointe invisible sur les petits nez | La profondeur du lobule suivait le profil jusqu'à son bord bas : il était enterré près du visage | Le front du lobule est la pointe du profil |
| Base creuse, narines dans le vide | Aucune surface sous le nez | Massif de la base |
| Trou rouge sur l'aile | La cavité traversait la paroi | Ajustement garanti et règle `nostril-wall` |
| Points d'encre près de l'œil | Jour d'un pixel entre nez et tête | La couture plonge sous la peau |

La première correction concerne le nez volumétrique seul : le nez par régions garde son ancien calcul de profondeur.

## Coût

Environ 2 à 3 s de construction et 140 000 à 180 000 triangles par nez, mis en cache par tête.

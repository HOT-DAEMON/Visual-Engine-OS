# Nez volumétrique : état de `TODO-NOSE-RENFORCEMENT-2.md`, point par point

« Fait » = présent et vérifié sur le nez volumétrique (opt-in). L'ancien nez par défaut n'a pas changé.

## §2.1 Cavités : fait
Profondeur, paroi interne, ouverture géométrique, transition de lèvre, séparation, cloison, relation à la columelle.
Reste : pas de profondeur réglable séparément par narine ; la cloison est la matière entre les cavités, sans relief propre.

## §2.2 Columelle : partiel
Fait : largeur (géométrie 2D), projection (`columella.drop`, `hang`), courbe, pieds, raccord aux ailes, déviation, vues de dessous et de profil.
Reste : épaisseur et courbure **réglables**, asymétrie propre hors `septum`.

## §2.3 Cartilages et tissus : partiel
Fait : lobule et dômes, ailes, pyramide, jonction os-cartilage (ressaut), peau comme épaisseur.
Reste : os, cartilages latéraux supérieurs et septum dorsal sont **un seul volume** ; cartilages accessoires absents ;
pas de champs de tissus séparés (anatomie → os → cartilage → tissu → peau) ; pas d'épaisseur de peau par région.

## §2.4 Asymétrie : partiel
Fait : hauteur, projection, largeur des ailes ; taille et angle de chaque narine.
Reste : profondeur et forme du contour alaire par côté ; preuve sur **plusieurs familles** (faite sur « droit » seulement).

## §2.5 Petites morphologies : partiel
Fait : loi d'adaptation (contour renforcé et trait sur les petites pointes, relief et dômes sur les grandes).
Reste : `tip.point` et `tip.cleft` restent discrets (0,6 à 0,7 %), invisibles à la taille d'une tête entière.

## §2.6 et Lot 5 Rotation : partiel
Fait : lacet × tangage × roulis sur 14 familles.
Reste : autres graines, balayage fin, mesure de l'asymétrie en rotation, occultation mesurée, plusieurs morphologies de crâne.

## §3 et Lot 1 Défauts connus : partiel
| Défaut | État |
|---|---|
| 9 cas extrêmes hors règles 3D | **fermés** sur les deux nez `sculpted` (`NOSE-AILES.md`) |
| 7 % de cas extrêmes rejetés par `verifyFace` | non traité |
| Projection qui dépasse le canon du crâne | à arbitrer par toi |
| `dorsum.deviation` et `nostrils.visibility` non tirés par la grammaire | non traité (le volume déduit la visibilité de `tip.rotation`) |
| Familles proches de face (droit, grec, aquilin, busqué, tombant) | non traité, non mesuré |
| Croisements de la silhouette `veil` | à arbitrer : toute correction change les anciens rendus |
| `dorsum.curvature` n'agit que sur le profil ; plancher de longueur 0,17 | non traité |
| `nostrils.opening` discret | creusé dans le volume (1,1 %) ; inchangé ailleurs |

## §4 et Lot 4 Matières
| Point demandé | État |
|---|---|
| Rugosité par région, textures différentes, microreliefs | non fait |
| Brillance, reflets suivant la courbure | partiel : un reflet à la pointe, un sur l'arête |
| Transitions peau-cartilage | partiel (congés liés à `skin`) |
| Translucidité | non fait |
| Ombres de contact et de cavité | fait |
| Matières selon le style graphique | non fait (style cel seulement) |

## Lot 3 Richesse : partiel
Reste : courbures dorsales plus riches, combinaisons complexes, configuration indépendante plus poussée de la pointe, des ailes et de la base.
`alae.thickness`, `alae.flare`, `alae.attachment` ne sont pas lus directement par le volume et leur effet n'y est **pas prouvé**.

## §7 et Lot 6 Validation : en grande partie à faire
| Campagne demandée | Réalisé |
|---|---|
| 14 familles | 14 |
| 1 000 graines par amplitude, 3 amplitudes | 4 graines, amplitude par défaut |
| 300 combinaisons asymétriques | non fait |
| 48 identités de tête | non fait |
| 7 vues et angles intermédiaires | faits au pas de 15° |
| Régression de tous les nez existants | tests existants du nez seulement |
| Comparaison aux planches de référence | non fait |
| Jugement esthétique | **le tien** |

## Limites visuelles connues
- De face et éclairé, l'ombre des grosses pointes reste irrégulière.
- Vu de dessous sur la tête entière, le nez forme une tache sombre assez lourde.
- L'ombre portée sur la joue vient de l'espace écran : approximative sous fort tangage.
- Le volume n'est pas le rendu par défaut, et il est ignoré avec `finish: 'veil'`.

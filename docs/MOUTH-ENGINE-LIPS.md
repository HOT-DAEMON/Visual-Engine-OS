# Lèvres, fente labiale, commissures, visibilité

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Code : `src/face/mouth/ext/{lips,aperture,visibility}.ts`, rendu `src/render/face/structure/mouth-ext/lips.ts`.

## `mouth.lips` (mode `legacy` | `detailed`)

| Paramètre | Sens | Neutre |
|---|---|---|
| `regions.center`, `lateralLeft`, `lateralRight` | plénitude de la lèvre supérieure : centre (entre les pics de l'arc) et latérales gauche/droite de l'image, **indépendantes** | 0,5 |
| `regions.tubercleVolume` | volume du tubercule médian | 0,5 |
| `vermilion.height` / `border` / `wet` | hauteur visible du vermillon ; netteté du bord (trait + liseré clair) ; humidité de la muqueuse | 0,5 / 0,5 / 0,3 |
| `projection` | −1 rentrée … +1 projetée (modelé, ombres de contact ; le profil relève de T6) | 0 |
| `sag` | affaissement inférieur, plus fort vers les commissures **relativement à l'épaisseur** | 0 |
| `roll` | **signé** : −1 retroussées (vermillon + muqueuse) … +1 roulées (vermillon avalé) | 0 |
| `cleft` | `amount` (hauteur de la fente), `offset` (−1 gauche … +1 droite, 0 médiane), `scar` | 0 |
| `sublabial` | `sulcus`, `center`, `bumpLeft`, `bumpRight` indépendantes, `roundness` | 0,4 / 0,3 / 0 / 0 / 0,5 |
| `furrows` | `density`, `depth`, `length`, `irregularity`, `seed` (déterministe) | |

Choix : le roulement est **un seul paramètre signé** (roulée et retroussée sont antagonistes ; deux paramètres permettraient un état contradictoire).

## Modèle géométrique

Chaque écart du bord **externe** (roulement, hauteur du vermillon, plénitude des régions, affaissement) est un décalage relatif `r ∈ [−0,85 ; +0,7]` de l'**épaisseur locale** de la lèvre. Le bord final = bord historique décalé de `r × épaisseur` ; les lèvres sont **redessinées** avec ce contour (`LipAnatomy.shape`). La borne `−0,85` garantit qu'une épaisseur ne devient jamais négative (testé, contrôle `upper-border-above-lip-bottom`).

*Piste abandonnée pendant le développement :* repeindre de la « peau » par-dessus pour simuler le roulement. La couleur locale de la peau n'est pas connue du moteur (ombrage), d'où un halo olive visible. Redessiner le contour est exact et indépendant de la peau.

Sous-structures calculées : régions (`regions.upper.{left,center,right}`, `lower.*`), tubercule, lignes de vermillon, muqueuse, raccord philtrum → pics (`philtral.linkLeft/Right`, partant des colonnes **de `nose.regions.philtrum`**), fente (fissure de la peau + échancrure de la lèvre + cicatrice), reliefs sous-labiaux, sillons.

**Sillon mentolabial effectif** (`sulcusEff`) : `max(sulcusY du menton, bord bas de la lèvre + 4 u)`. Une lèvre très épaisse sur bouche très ouverte dépasse le sillon du menton ; sans cette règle les reliefs se retrouvaient sous le sillon (défaut trouvé par la vérification).

Les reliefs sous-labiaux sont un **volume géométrique** (ellipses) PUIS un traitement lumineux (ombre du côté opposé à la lumière + reflet côté lumière), pas une ombre peinte.

## `mouth.aperture` — fente indépendante de la largeur

`span` (part de la largeur occupée par l'ouverture), `shape` (−1 triangulaire … 0 elliptique … +1 rectangulaire), `centerBias`, `edge`, `irregularity` + `seed`. Le profil `apertureProfile(u)` multiplie l'ouverture verticale de `lowerTop` dans `mouthGeometry`. Il est **gardé par `apertureNeutral`** : le profil neutre n'est pas 1 partout (il tombe près des coins), donc en neutre on ne passe pas par lui et la géométrie reste bit-identique.

`shape` est exprimé par rapport au déclin historique du poids mandibulaire (`lipWeight(u)/lipWeight(0)`) : « rectangulaire » aplatit réellement la fente, « triangulaire » la concentre au centre. Effet notable : `span ≈ 0,8–0,9` supprime les **coins de cavité carrés** de l'historique (voir planche 03).

## `mouth.commissure`

`depth` (ombre de fermeture), `pinch` (−1 pincées … +1 étirées), `dimple`, `crease`. Actif indépendamment de `lips.mode`. La courbure positive/négative/horizontale et l'asymétrie gauche/droite existent déjà (`curve`, `cornerAsym`).

## Visibilité ≠ intensité (`MouthVis`)

Chaque composant a `{ geo, ink, light, intensity }` :

- `geo` : le relief est-il construit ? `ink` : trait / séparation dessinée. `light` : modelé (ombres, reflets).
- `intensity` : amplitude **quand l'élément est présent** (0,5 = neutre ; 0 → ×0,35 ; 1 → ×1,9).
- Un canal < 5 % est **absent** ; si `geo` < 5 % la géométrie n'est pas construite (testé pour les sillons).
- Intensité sans effet sur la géométrie, effet sur le rendu (testé) ; `ink` et `light` indépendants (testé).

Échelle verbale du document (0 % invisible … 90–100 % très marqué) : `visWord()`, utilisée pour les légendes.

Critique du document : une échelle par paliers de 10 % est un **outil de documentation**, pas un contrat ; les canaux sont continus.

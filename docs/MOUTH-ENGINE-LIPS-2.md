# Moteur de bouche : lèvres, 2e passe

Code : `src/face/mouth/ext/lips-plus.ts` (géométrie pure), `aperture.ts`, rendu dans `src/render/face/structure/mouth-ext/lips.ts`. Preuves : planches 15 et 16.

## Tension : `lips.tension` ∈ [−1, 1]

0 = neutre. Un seul paramètre pilote cinq effets musculaires (`tensionEffects(t)`, facteurs neutres en 0) :

| Effet | Contracté (+1) | Relâché (−1) |
|---|---|---|
| hauteur du vermillon | −0,22 (aminci) | +0,16 (plein) |
| netteté du bord | ×1,5 | ×0,55 |
| profondeur des sillons | ×1,9 | ×0,4 |
| longueur des sillons | ×0,65 | ×1,25 |
| pincement des commissures | +0,5 | −0,25 |
| reliefs sous-labiaux (mentonnier) | ×1,7 | ×0,6 |

Les effets passent par les paramètres existants (bornés par `clamp`) : la tension ne crée aucune géométrie hors limites.

## Lèvre inférieure par régions : `lips.lower`

`center`, `lateralLeft`, `lateralRight` ∈ [0, 1] (0,5 = neutre) et `asym` ∈ [−1, 1]. Le décalage relatif du bord externe est `lowerRegionOffset(u)` : gaussienne large au centre (σ 0,42) + cloche latérale, amplitude 0,44. **Premier essai rejeté** : σ 0,24 et amplitude 0,8 produisaient une pointe en « goutte » au centre (visible sur la première planche) ; une lèvre est un volume lisse.

## Transition vers les commissures : `lips.transition` ∈ [0, 1]

0 = absente (aucun balisage). Sinon, deux polygones (gauche, droite) entre le bord de la lèvre supérieure et celui de l'inférieure, sur la part externe de la bouche (|u| ≥ 1 − w, avec w = 0,1 + 0,28·transition). Le rendu les peint d'un voile couleur peau (mélange 70 %), flou, pour fondre le vermillon. Visibilité propre : `lips.vis.transition`. Vérifié : la région reste à plus de 50 % de la demi-largeur.

## Sillons : `furrows.width`, `furrows.orientation`

Largeur : facteur 0,6 + `width` sur le trait (0,4 = historique), plancher 0,26 u (illisible en dessous). Orientation : −1 convergent vers le centre, 0 vertical, +1 divergent en éventail (`furrowSlant`, proportionnel à la position et à la longueur du sillon).

## Fente : `aperture.local`, `lineWeight`, `vis`

- `local {at, amount, width}` : bosse gaussienne sur le profil de la fente, centrée en `at` ∈ [−1, 1] ; `amount` +1 bombe (+90 %), −1 pince (−50 %) ; nulle aux commissures (jamais d'ouverture au-delà). **Premier essai rejeté** : un pincement à −90 % faisait un « V » aigu et croisait les arcades ; plancher relevé à 0,3 et largeur minimale 0,14.
- `lineWeight` : épaisseur apparente de la ligne de fermeture (0,5 = historique 1,4 u).
- `vis` : visibilité propre de la fente (`ink` = 0 supprime la ligne).

## Visibilités propres des contours : `finish.vis.upperContour/lowerContour`

S'appliquent au bord du vermillon ET à son liseré clair de chaque lèvre séparément (planche 20).

## Non fait

Projection du menton et ombre de contact liée à sa position ; asymétrie locale de la lèvre **supérieure** par région fine (les régions G/D existantes restent).

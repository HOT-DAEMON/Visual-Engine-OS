# Moteur de bouche : langue, 2e passe

Code : `src/face/mouth/ext/oral-plus.ts` (géométrie), `oral.ts`, rendu `mouth-ext/tongue-out.ts`. Preuves : planche 19.

## Positions de repos CALCULÉES : `oral.tongue.position`

`floor` (défaut, inchangé), `teeth`, `palate`. La hauteur de la langue n'est pas réglée à la main : `tongueReach` la **recalcule** pour que la pointe atteigne réellement le bord de l'arcade supérieure (`teeth`, à 12 % de la fente) ou la voûte (`palate`, à `top + (0,18 + 0,35·profondeur)·fente + 4 %`), bornée à 95 % de la fente : la langue ne perce jamais le palais. Le palais ajoute une arche (16 %). Le contact (`TongueContact {kind, c}`) est exposé à la géométrie ; le rendu y pose une ombre portée de l'arcade et un point d'humidité. Les incisives sont peintes devant la langue : la pointe disparaît derrière elles, comme dans une bouche réelle.

## Langue sortie : `oral.tongue.out` ∈ [0, 1]

`tongueOutGeometry` construit un corps profilé (largeur max ≈ 0,86·W, pointe arrondie avec légère échancrure, sillon médian) dont :

- la **racine** remonte derrière les incisives supérieures (20 % de la fente sous le bord) avec un dôme caché par les dents : la langue sort ENTRE les arcades. **Premier essai rejeté** : une racine posée sur le plancher donnait un haut coupé à l'horizontale, comme un rectangle collé ;
- la **pointe** descend de la racine vers le sillon mentolabial et ne dépasse jamais le menton (`mouth-plus-tongue-out-tip-above-chin`) ;
- la **largeur** est bornée à 82 % de la largeur de la cavité à la racine (et à 62 % de la bouche, contrôle anatomique) ;
- bouche presque fermée (fente < 3 % de la hauteur du visage) : `null`, rien n'est dessiné, et la vérification émet un avertissement.

Rendu : peinte après la lèvre inférieure (elle la recouvre, avec ses reflets) ; ombre sur la lèvre et sur le menton à l'opposé de la lumière ; dégradé racine → pointe ; modelé latéral (bords plus sombres) ; bords éclairés côté lumière ; sillon ; papilles (déterministes) ; reflet d'humidité. Le masquage des incisives utilise un `clipPath` pair-impair (rectangle moins silhouettes des dents) : la liste blanche SVG du dépôt exclut `mask`, et il vaut mieux respecter cette règle que l'élargir.

## Limites

- Une seule pointe de contact (pas de second contact du dos).
- Pas de langue sortie vue de dessus ou de profil (T6).
- Paramètres de la 1re passe lus par la langue sortie : `bodyWidth`, `twist`, `curl`, `groove`, `borders`, `papillae`, `wet`, `color`. Non lus : `tip` (la pointe a un profil fixe), `thickness` et `lift` (sans objet pour la longueur).

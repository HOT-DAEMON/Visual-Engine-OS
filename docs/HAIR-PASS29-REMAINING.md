# Ce qui n'est pas fait — passe 29 (par composant)

Fait : `HAIR-HIME-FAMILY.md`. Suite de `HAIR-PASS28-REMAINING.md`.

| Composant | État réel | Reste |
|---|---|---|
| **Rendu : lecture d'ensemble** | structure juste (paquets pointus, fentes, rideaux effilés, reflets en arc), mais **encore une coiffure de poupée** : le rebord horizontal de la jupe de calotte est visible aux tempes, les rideaux ressemblent à des saucisses détachées (rien ne les rattache au crâne), la calotte est basse et régulière, les mèches folles du haut rappellent encore des antennes | fondre le rebord dans le rideau (jupe qui épouse la naissance du rideau), rideau qui naît DERRIÈRE la calotte, volume au-dessus du crâne, supprimer ou refondre les mèches folles |
| **Hauteur de frange** | références 0,84-0,93 W ; générateur 0,56-0,69 W : `domeTop` / `fringeT` sont empruntés aux chignons. Bornes `bangH_W` posées sur le domaine actuel, **pas** sur les références | décider si le crâne du moteur est plus bas que celui des références (volume au-dessus du crâne) ; mesurer en repère de tête |
| **Rideaux** | **déduits** : largeur, longueur, dérive jamais mesurées ; aucune référence ne montre l'arrière | références avec mèches latérales nettes (28, 50, 61 non extraites) |
| **Références** | seulement **04 et 47** → plages provisoires, pas de leave-one-out possible (n = 2) | extraire 28, 50, 61, 33, 55, 12, 08, 03, 14 ; refaire les plages |
| **Statistiques de mèches** | largeur tête-corps-queue **déduite** ; nombre par groupe = 2-3 (déduit) | mesurer l'espacement des lignes d'encre par rangée sur 04 / 47 |
| **Contour bas de la frange** | **extraction automatique échouée** (touche sourcils / cils) ; fentes lues à la main | segmentation par chrominance de la peau sur plus de références |
| **Couleur** | matière en gris palette (cel-shading), teinte racine → pointe venue de la palette hôte ; la teinte des reflets n'est pas mesurée | `dHue` des reflets, dégradé de teinte par mèche |
| **Trois-quarts, rognées, sans visage** | non supporté (hôte : face à lacet < 1°) | modèle de pose |
| **Limites de rubans** | `HIME_LIMITS` posées **après mesure** sur 40 graines : détectent un défaut grossier, pas la fidélité | à resserrer avec plus de références |
| **Vérification de rendu** | seuils `hime` fixés après mesure : trous ≤ 0,4 % (blancs d'œil proches du fond, 17-97 px, aucune brèche dans la coiffure vérifiée sur l'image), blanc ≤ 0,6 % (pixels de bord anti-crénelés), accessoires ≤ 0,7 | séparer la détection de trou : exclure la zone des yeux |
| **Chignons** | n'utilisent pas encore les statistiques de frange (`fringeStrands`) : non modifié pour ne pas changer les octets des graines existantes | décider d'un portage |
| **Documentation** | `TODO-HAIR-REFERENCE-EXTRACTION.md` : verdict dans `HAIR-HIME-FAMILY.md` ; pas de réécriture de l'index | index des docs |

## Hygiène
- **Jeton GitHub collé en clair (de nouveau) : à révoquer / régénérer.** Non stocké, non écrit dans un fichier.
- `tsc --noEmit` : erreurs préexistantes sans rapport (scripts artefacts, tests eye-pass38…) ; aucune dans `hime/`, `lib-render-verify`, `verify-render`.

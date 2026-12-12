# Ce qui n'est pas fait — passe 30 (par composant)

Fait : `HAIR-SLEEK-FAMILY.md` (famille `sleek`, couche `strand/`, vérification 4 couches, boucle fermée de matière). Critique du protocole : `HAIR-PASS30-TODO-CRITIQUE.md`. Suite de `HAIR-PASS29-REMAINING.md`.

| Composant | État réel | Reste |
|---|---|---|
| **Références mesurées** | **une seule** (60) : toutes les plages `sleek` sont **provisoires**, pas de leave-one-out possible. La 60 est un tutoriel de reflets sur cheveux roux : excellente pour la matière, faible pour la coiffure (une mèche large et 6 fines mesurées) | extraire 50, 28, 04, 47, 33, 55 (mèches longues lisses, pointes) ; refaire `SAMPLES` / `SLEEK_MEASURED` ; ajouter un test leave-one-out |
| **Hauteur de frange** | `bangH` 0,56-0,70 H mesuré (60) ; le générateur la tire de `fringeT` (emprunté aux chignons) et du `lift` du dôme (déduit, 0,115-0,17) : bornes de famille **élargies à [0,508 ; 0,816]** pour tenir | décider d'un cadre de calotte propre à la famille ; resserrer sur ≥ 3 références |
| **Groupes de pointes** | 2-4 pointes par groupe, écart ×0,62-0,92 / ×1,5-2,1 : **déduit** de « largeur de mèche < écart entre pointes » | mesurer la distribution d'écarts sur ≥ 3 franges réelles |
| **Rideaux / longueur** | longueur, dérive, largeur **déduites** ; aucune référence ne montre l'arrière | références de côté ; **nuque / arrière : inconnu** |
| **Matière — cheveux clairs et roux** | la palette de l'hôte est plus plate (rouge : L 61 → 118 ; blond : 119 → 180) : creux et contraste atténués ; l'étalonnage `PAL_FIT` n'est vrai que sur foncé (écart < 3 testé sur 2 couleurs) | un étalonnage par couleur, ou une palette de reflet propre à la famille (changement hôte : non fait) |
| **Matière — teinte** | reflet désaturé sans décalage de teinte (observé) mais la teinte vient de la palette hôte ; pas de dégradé de teinte propre à chaque mèche | `dHue` racine → pointe, saturation du reflet |
| **Matière — séparer éclairage et matière** | impossible avec une image ; `LIGHT` = haut-gauche fixe | références de la même coiffure sous deux éclairages |
| **Torsion, épaisseur, Z** | non implémentés (**inconnus**) | à ne faire qu'avec références multi-vues |
| **Rotation / trois-quarts** | une référence de face n'est restituée par l'hôte qu'à lacet < 1° (sinon repli procédural : coiffure absente) : **limite hôte**, vérifiée par un rendu à ±22° | modèle de pose de mèche ancré au crâne (pont `LockSpec` ↔ famille 2D) |
| **Rendu : lecture d'ensemble** | mieux : pointes en groupes, bande de reflet continue, plans de frange, asymétrie. **Reste visible** : bord de calotte en dents de scie aux tempes, reflets en blocs à bords crénelés (peigne) sur les rideaux, pas d'ombre portée de la frange sur le front, sourcils gris (hôte) | adoucir le crénelage des rideaux ; ombre portée de frange (nécessite l'accès au calque peau) ; volume des mèches de contour |
| **Limites de rubans `SLEEK_LIMITS`** | mesurées sur 60 graines du **générateur** (crown 0,08-0,22, width 0,5-1,1…) : détectent une casse, ne valident pas la fidélité | resserrer avec des références |
| **Vérification de rendu** | seuils `sleek` posés après mesure sur 40 graines (blanc ≤ 3 %, pixels de bord anti-crénelés vérifiés sur l'image) ; 40/40 et 8/8 | tester d'autres visages / couleurs que 321 et 777 ; mesure de la fidélité par rapport à la référence (non fait : pas de coiffure de référence appariée) |
| **Anciennes familles** | **non touchées** (octets des graines inchangés). Les tests de puff / hime / buns / braid n'ont **pas** été relancés en entier (≈ 10 min) : seul `puff/generated.ts` est modifié (ajout d'une branche `sleek`) | lancer toute la suite hair avant fusion |
| **Réutilisation de `strand/`** | `makeLock` / matière ne sont utilisés que par `sleek` | porter à la hime / aux chignons **sans changer leurs octets** (graines figées) : décision à prendre |
| **Documentation** | index des docs non réécrit | index |

## Hygiène
- **Jeton GitHub collé en clair : à révoquer / régénérer.** Non stocké, non écrit dans un fichier, non utilisé (accès de session).
- `tsc --noEmit` : erreurs préexistantes sans rapport avec les cheveux ; aucune dans `src/hair-grammar/sleek|strand`.

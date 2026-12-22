# Reste à faire après la 4e passe : dissection phrase par phrase

Suite de [REMAINING-3](MOUTH-ENGINE-REMAINING-3.md). Conception : [LIPS-3](MOUTH-ENGINE-LIPS-3.md). Protocole et chiffres des références : [`protocoles.md`](../references/levres/protocoles.md). Preuves visuelles : [`artefacts/mouth-engine-4/`](../artefacts/mouth-engine-4/README.md).
Légende : **Fait** · **Partiel** · **Non fait** · **Écarté** (jugé non pertinent, avec la raison).

## A. Ce que REMAINING-3 listait et qui est traité
| Phrase / chantier | Jugement critique | État | Où |
|---|---|---|---|
| « Références `levres/` : aucune mesure extraite » + protocole vide | Juste. 8 instances mesurées (fond uni), 10 images écartées (segmentation non fiable). 15 = 16 (doublon). | **Partiel** | `protocoles.md`, `measure-levres.py` |
| « Confronter `lipsPlus` et `finish` à ces mesures » | `finish` confronté (reflets) ; `lipsPlus` confronté sur `upperShare`/aspect : écart assumé (§C). | **Partiel** | `confront-levres.py` |
| Humidité / brillance **localisées** par région | `sculpt.zones` (haut, bas, centre, bords) + `rim` + `core`. | **Fait** | `finish.sculpt` |
| Reflet rouge de la langue ; lumière traversant l'émail | `cavityLight.bounce` / `.enamel`. Discret à l'échelle de la tête, net en gros plan (planche 44). | **Fait** | `teeth-light.ts` |
| Dents : forme et taille **par dent** | 9 surcharges par dent. **Manque** : épaisseur de couronne, enfoncement, rotation 3D, déformations (T6). | **Partiel** | `dentition.teeth[]` |
| `random-face` plante sur `anguished` | Clé manquante dans `mouthFor`, repli sûr ajouté. `mouthFor` lui-même n'est **pas** migré (déplacerait les graines). | **Fait** (plantage) / **Non fait** (migration) | `random-face-helpers.ts` |
| `speech.FV` : lèvre ne rentre pas sous les dents | Dents repeintes sur la lèvre (`tuck`) : approximation 2D lisible, pas une vraie lèvre rentrée. | **Partiel** | `renderTuck` |
| `speech.TH` : langue non placée entre les dents | Position `teeth` (était `floor`). | **Fait** | `visemes.ts` |
| Variété : intégrer la 4e passe | 4e flux de tirage (graine dédiée), 3 niveaux. « 1 000 graines fixes » et `fit/gums/tongue` : non repris. | **Partiel** | `variety-sculpt.ts` |
| T7 : interpolation de deux patchs | **Écarté tel quel** : on interpole les **couches** (la composition est non linéaire). Continuité testée (30 images, valide au schéma). | **Fait** (interpolation) | `timeline.ts` |
| T7 : coarticulation, condyle, lip-sync | Anticipation `lead` seulement. Pas de temps réel, pas de condyle, pas de lip-sync. | **Partiel** | `timeline.ts` |
| « Couche de vérification géométrie / anatomie / style » pour les nouveaux composants | 3 couches + confrontation chiffrée. | **Fait** | `verify/mouth-sculpt.ts` |

## B. Non fait, et pourquoi
| Chantier | Raison | Étape suggérée |
|---|---|---|
| **T6 : rotation −90°…+90°** | Exige des lèvres avec épaisseur, une cavité creusée, dents et langue volumétriques : maillage 3D, pas un calque 2D. Le bricoler donnerait un faux. | Maillage de lèvres extrudé (supérieure/inférieure), cavité en volume, puis rendu par projection. |
| Joues, plis nasogéniens | Aucun composant « joue » dans le schéma. | Sous-objet `cheek` piloté par `smile`/`laugh`. |
| Matrice croisée : rotation, ¾, profil, 2+ couches | Dépend de T6 ; coût combinatoire. | Étendre `mouth-matrix.ts`. |
| Migration de `mouthFor` (opt-in `unifiedMouth`) | Déplace les graines historiques. | Option opt-in. |
| 7 silhouettes de lèvres nommées (réf. 04) | Non exploitées : demandent une paramétrisation de forme (rondeur, creux, rapport haut/bas) absente. | Presets de `lips` mesurés sur la réf. 04. |
| `defiance.pursed` ne fronce pas ; 23 paires de variantes proches ; avertissement `canine-not-shorter-than-lateral` | Hérités, non traités. | Voir VERIFY-3. |

## C. Défauts et limites constatés (à ne pas masquer)
- **Silhouette de la lèvre inférieure en « V »** (géométrie historique) : les références ont une lèvre inférieure ronde et pleine. Visible sur toutes les planches ; **non corrigé** (toucher la silhouette change le rendu neutre).
- **Visème OO : colonne sous la lèvre inférieure** : défaut **préexistant** (reproduit avec mes modifications écartées via `git stash`). Cause non investiguée. À corriger dans la géométrie.
- **Visème AH : mâchoire à angles vifs** (déjà noté : lèvre inférieure très allongée pour `open` élevé).
- **Rapport de luminance inférieure/supérieure** : moteur 1,1 – 1,2, références peintes 1,34 – 1,75. `planes` va dans le bon sens mais ne l'atteint pas.
- **Partie haute de la bouche** : 0,26 par défaut (références 0,44 – 0,60, réel ≈ 0,35 – 0,45). Atteint 0,44 avec `upperLip` 0,9 / `lowerLip` 0,25. **Aspect** 2,3 contre 1,1 – 1,4 : le moteur est le plus réaliste ; la correction n'est pas souhaitable.
- **Confrontation** : 12 cas ; les 2 rendus brillants d'AVANT échouent (attendu, contrôle négatif) ; `new-gloss-red` (traînée seule) a **2 reflets au lieu de 3** attendus : seul échec résiduel de l'APRÈS.
- **Statistiques fragiles** : une seule instance par classe brillante ; tolérance relative, pas un écart-type.
- **Fini sombre (berry, plum)** : la lèvre inférieure paraît grisâtre-lilas ; vient du dégradé historique, non modifié.
- **Têtes entières** : la bouche reste petite et le crâne est chauve (hors périmètre) : l'effet du modelé se lit surtout en gros plan.
- **Tests** : 152 tests de bouche (dont 22 nouveaux) + 107 tests d'autres modules passent. La suite complète (371 fichiers) **n'a pas été exécutée en entier** (durée).

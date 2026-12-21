# Reste à faire après la 3e passe — dissection phrase par phrase

Suite de [MOUTH-ENGINE-REMAINING.md](MOUTH-ENGINE-REMAINING.md) (statut par composant). Ici : chaque phrase restante du document de travail est **jugée** (pertinence), puis **traitée ou documentée**. Légende : **Fait** · **Partiel** · **Non fait** · **Écarté** (jugé non pertinent, avec la raison).

## Ce que la 3e passe a traité

| Phrase / exigence du document | Jugement critique | État | Où |
|---|---|---|---|
| « Il ne dispose pas encore d'une grammaire complète de la bouche » | Juste : 8 axes existent, aucune famille, aucune variante. | **Fait** | [GRAMMAR](MOUTH-ENGINE-GRAMMAR.md) |
| Sourire : léger, large, asymétrique, forcé, retenu | Les 5 sont distinguables (planche 24). | **Fait** | `smile.*` |
| Rire : ouverture, tension, remontée des joues, exposition dentaire | Les joues suivent l'axe `smile` (pas de composant propre). | **Fait** (joues : Partiel) | `laugh.*` |
| Tristesse : commissures descendantes, lèvre inférieure tendue | + tremblement et pleurs. | **Fait** | `sadness.*` |
| Colère : compression, tension, dents serrées | 4 variantes dont grondement et cri. | **Fait** | `anger.*` |
| Mépris : commissure unilatérale, asymétrie | `side` ±1 vérifié du bon côté. | **Fait** | `contempt.*` |
| Surprise : ouverture verticale, lèvres étirées | **Critiquée** : une bouche surprise est étroite et haute, pas étirée ; la fente est rétrécie. | **Fait** (version corrigée) | `surprise.*` |
| Peur : étirement horizontal et vertical | `stretched` et `scream`. | **Fait** | `fear.*` |
| Dégoût : lèvre supérieure relevée, asymétrie | + langue sortie. | **Fait** | `disgust.*` |
| Défiance : compression, tension localisée | `lopsided` localise la tension d'un côté. | **Fait** | `defiance.*` |
| Parole : formes articulatoires distinctes | 11 visèmes **statiques** ; `FV` sans lèvre rentrée. | **Fait** (statique) | `speech.*` |
| Douleur : contraction, étirement, tremblement | Le tremblement est une ondulation de la fente, pas un mouvement. | **Fait** | `pain.*` |
| Caricature : exagération contrôlée de toutes ces structures | Deux mécanismes : `exaggeration` sur toute couche, et 4 variantes extrêmes. | **Fait** | `caricature.*` |
| « Expressions combinables » | Combinaison par OU bruité / somme (pas de moyenne). | **Fait** | `combine` |
| « Intensité et exagération contrôlées » | Intensité linéaire et monotone (testée) ; gain d'exagération séparé. | **Fait** | `ExpressionLayer` |
| « Déformations locales et asymétriques » | `side`, `asymmetry`, `aperture.local`, régions G/D. | **Fait** | `compose.ts` |
| Dette `mouthFor` ↔ déformations structurées | Résorbée **côté API** ; `random-face` non migré (graines) et plante sur `anguished`. | **Partiel** | `eye-link.ts` |
| « Formes phonétiques et préparation au lip-sync » | Poses seulement ; aucune coarticulation. | **Partiel** | `speech.*` |
| « Matrice qui croise les systèmes » + identifiants reproductibles | 3 072 cas, 0 problème ; défaut `grin` trouvé et corrigé. | **Partiel** | [MATRIX](MOUTH-ENGINE-MATRIX.md) |
| « Détecter dents qui disparaissent, cavités qui se déforment mal, expressions illisibles » | Les trois sont des tests du balayage. | **Fait** | `mouth-matrix.ts` |
| « Les tests ne prouvent pas que la bouche ressemble à une bouche » | **Vrai** et toujours vrai : ✓ = cohérent, pas beau. La preuve reste visuelle. | **Partiel** (limite assumée) | [VERIFY-3](MOUTH-ENGINE-VERIFY-3.md) |
| Couche de vérification géométrie / anatomie / style | Descripteur géométrique, promesses par variante, contrôle négatif. | **Fait** | `verify/mouth-expression.ts` |
| Critère d'acceptation : « têtes entières, morphologies et expressions différentes » | 12 têtes avec l'émotion unifiée (planche 25) + 8 morphologies dans la matrice. La bouche est **petite** à l'échelle de la tête : l'expression se lit surtout aux yeux. | **Partiel** | planches 25, 29 |

## Ce qui n'a PAS été fait (et pourquoi)

| Chantier | Raison de l'omission | Prochaine étape suggérée |
|---|---|---|
| **T6 — rotation X/Y/Z, −90°…+90° par 10°, composées** | Les extensions ne sont pas branchées au moteur `head-turntable` (textures peintes). Le document lui-même l'exige **au niveau du moteur de bouche** : lèvres avec épaisseur, cavité creusée, dents/langue volumétriques. C'est un chantier de plusieurs passes, pas un ajout ; le bricoler dans le turntable serait exactement ce que le document interdit. | Définir un maillage de lèvres (anneau extrudé) + cavité creusée partagés par la vue de face et le turntable, puis la matrice 3 axes. |
| **T7 — condyle, interpolation temporelle, visèmes animés, lip-sync** | Dépend d'une notion de temps que le moteur n'a pas. | Interpoler deux patchs de la grammaire (déjà relatifs et continus) ; coarticulation. |
| Joues, plis nasogéniens, silhouette du bas du visage propres | Pas de composant « joue » dans le schéma ; ne suivent que `smile` et `foldDeepen`. | Sous-objet `cheek` piloté par la grammaire. |
| Dents : forme et taille **par dent individuelle**, déformations (au-delà de l'éclat), épaisseur de couronne, enfoncement, rotation 3D | Le tirage par dent demande un nouveau contrat (`ToothSpec`) et touche la dentition de la 1re passe. | Surcharges `teeth[slot]` dans `dentition`. |
| Humidité / brillance **localisées** par région | Le rendu des lèvres de la 2e passe applique la sécheresse globalement. | Carte d'humidité par région (supérieure, inférieure, centre, bords). |
| Lumière traversant l'émail (contre-jour), reflet rouge de la langue sur les dents | Demande un second passage de lumière dans la cavité ; hors du budget de cette passe. | Couche `cavityLight` : émail translucide + réflexion colorée. |
| Variété : 1 000 graines fixes, `mouth.fit/gums/tongue` tirés par la variété de base | Non repris ; la variété de la **grammaire** est mesurée par la matrice et les collisions. | Intégrer la grammaire au générateur de variété (3 niveaux). |
| Matrice : rotation, ¾, profil ; combinaisons de 2+ couches dans le balayage | Dépend de T6 (rotation) ; coût (combinaisons). | Étendre `mouth-matrix.ts`. |
| `random-face` : `mouthFor` | Le remplacer déplace les graines historiques. | Option `unifiedMouth` opt-in ; corriger le plantage sur `anguished` (clé manquante). |

## Défauts connus ajoutés par cette passe

- `defiance.pursed` rétrécit mais ne fronce pas ; `speech.FV` : la lèvre ne rentre pas sous les dents ; `speech.TH` expose la langue sans la placer entre les dents.
- `surprise.oh`, `speech.AH` : la lèvre inférieure s'allonge fortement (géométrie historique pour `open` élevé).
- 23 paires de variantes proches ([VERIFY-3](MOUTH-ENGINE-VERIFY-3.md)) dont `anger.clenched ~ pain.wince ~ pain.grit`.
- `caricature.grin` exige `open ≥ 0,65` et la famille `triangular` : en dessous, des dents sortent de la cavité.
- Avertissement permanent `canine-not-shorter-than-lateral` sur `anger.snarl` et `disgust.sneer` (canines raccourcies par l'ouverture partielle).
- À l'échelle de la tête, une bouche expressive reste discrète : gain possible par `exaggeration`.

## Références `references/levres/` (18 images, ajoutées en amont pendant cette passe)

**Non exploitées par la 3e passe** — il faut le dire clairement : aucune mesure n'en a été extraite. Constat visuel seulement (contact sheet examinée) :

- Ce sont des **études de peinture de lèvres** (volume en plans, brillance, teintes), pas des expressions : elles concernent les passes lèvres/finition, pas la grammaire.
- Elles montrent : brillance spéculaire marquée sur la lèvre inférieure ; teintes **hors palette naturelle** (violet sombre, rouge saturé) ; lèvres closes avec ligne de fermeture douce ; bouches entrouvertes à intérieur humide, langue et **dents espacées** (diastème) sur peaux foncées ; palettes de peau en nuanciers.
- `references/levres/protocoles.md` est **vide** (1 octet) : aucun protocole de mesure n'a été fourni.

À faire : un protocole de mesure comme celui des yeux (`references/eyes/measures-iris-photo3.json`) — ratio vermillon sup./inf., largeur/hauteur, position du point de brillance, courbure du bord de fermeture, saturation, écart des incisives — puis confronter `lipsPlus` et `finish` à ces mesures. Les familles `spaced` (diastème) et les palettes `LIP_PALETTES` sont les premiers candidats à comparer.

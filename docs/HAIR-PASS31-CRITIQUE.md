# Passe 31 — lecture critique de la demande (phrase par phrase)

Chaque consigne est jugée **avant** d'être exécutée : retenue, retenue avec réserve, ou écartée, avec la raison. Les résultats : `docs/HAIR-BOB-FAMILY.md`. Le reste à faire : `docs/HAIR-PASS31-REMAINING.md`.

## A. La demande
| Consigne | Jugement | Suite donnée |
|---|---|---|
| « Expert artistique et anatomie, critique, juger la pertinence de chaque tâche » | Retenue : c'est la méthode. | Le libellé « carré » (5 réfs) est **trop large** : 06 ondulé à raie de côté, 56 droit à frange sur les yeux, 25 épais en trois-quarts, 51 déchiqueté, 02 mal éclairé. Une seule famille « carré » aurait menti ; le sous-type **carré à frange** est construit, le reste est consigné non couvert. |
| « Moteur générique, cheveux variés et riches, chaque détail orchestré » | Retenue comme **cap**, pas comme état : une famille de plus, pas un moteur fini. | Familles : puff, twin, braid, buns, hime, sleek + **bob**. Non couvertes : ébouriffé, long ondulé, pixie. |
| « Extraire tout des références, pixel par pixel » | Retenue **avec réserve** : seule la 06 (fond blanc uni, de face) se segmente proprement. | 06 mesurée ; 02 / 25 / 56 **lues à l'œil** (étiquetées ainsi, ±0,06 Fh) ; 51 non utilisée. Pas de mesure inventée sur fond complexe. |
| « Pousser sur la même branche `feat/hair-grammar` » | Retenue. | Voir « Dépôt » ci-dessous. |
| « Vérifier le contenu des fichiers modifiés et comparer avant de pousser » | Retenue : ça évite d'écraser le travail d'autrui. | Comparaison avec l'état distant **avant** le push (voir « Dépôt »). |
| « Ne pousser que les fichiers modifiés » | Retenue. | Ajout fichier par fichier ; aucun `git add -A`. |
| Jeton GitHub écrit dans le message | **Risque** : visible dans la conversation. | Jamais répété ni écrit en clair ; accès par le rattachement du dépôt de la session. **À révoquer** par l'utilisateur. |
| « Rendu trop mécanique, manque de profondeur » | Retenue ; la cause est **mesurable** : reflets posés (non dérivés de la géométrie), aplats d'ombre uniformes. | Ombrage piloté par la géométrie (§ B). Résultat **partiel** : voir limites des planches. |
| « Un seul visage mesuré → plages provisoires » | Retenue. | `widenBounds` + plancher déclaré ; chaque plage dit son échantillon. |
| « Ajouter une couche de vérification géométrique, anatomique, stylistique » | Retenue, mais elle **existait déjà** pour 6 familles. | Vérifier avant de coder : `verifySleek` (3 couches + famille) et `lib-render-verify.ts` (pixel) réutilisés ; `verifyBob` n'ajoute que le propre au carré. |
| « Dossier d'artefacts avec preuves visuelles (têtes entières) » | Retenue. | `artefacts/hair-pass31/` : 6 planches (têtes complètes) + données de mesure. |
| « Documents ≤ 200 lignes » | Retenue. | 3 documents ; tous < 100 lignes. |
| « Documenter tout ce qui n'est pas fait » | Retenue. | `HAIR-PASS31-REMAINING.md`. |
| « Rotation de tête » | Réserve connue : la restitution fidèle n'est correcte qu'à yaw ≈ 0°. | **Non traitée** ; la tentative n'est pas montrée (falsifiée). Cf. REMAINING. |

## B. Méthode `docs/TODO-HAIR-REFERENCE-EXTRACTION.md`
| Principe | Jugement | Suite donnée |
|---|---|---|
| « Descripteurs au lieu de calques » | **Retenu : c'est le principe central.** | `BobSpec` : 13 descripteurs ; aucune pièce de la 06 n'est recopiée. |
| Étiquettes observé / déduit / inconnu | Retenu. | Tableau § 2 de la fiche famille ; le JSON porte `tag`, un test vérifie que les inconnus y sont consignés. |
| (1) Générateur paramétrique par famille | Retenu. | Plages issues de la mesure puis élargies. |
| (2) Toutes les images utilisables, 3/4, rognées, parties « inconnu » | Retenu **en principe** ; **peu fait** : une image mesurée, trois lues. | Ancrage dans le repère de tête (`toUV`) : oui. Parties cachées marquées « inconnu » (nuque, arrière) : oui. Utilisation réelle de tout le lot : **non**. |
| (3) Vérifier dans l'espace des descripteurs | Retenu. | `bobDescriptors` mesure la **sortie** (ourlet, largeur, pointes), pas la spécification. Il a trouvé un vrai défaut (ourlet hors plage de 0,06 H). |
| Ancienne couche gardée pour la relecture fidèle | Retenu. | `ref-h06` et le profil « blade » du bob ne sont pas touchés. |
| « Extraire texture, brillance, matière par mèche, dégradés par mèche » | **Pas fait** : exige une segmentation par fibre. | Mesuré par **bandes** racine / milieu / pointe (L* en centiles), pas par mèche. Consigné. |

## C. Décisions techniques jugées
- **Ombrage Lambert + Kajiya-Kay** plutôt que des reflets « posés » : retenu parce qu'un reflet doit dépendre de la tangente de la fibre ; il suit la courbure de l'arc. Vérifié sur les planches : plus de tons, mais le reflet reste une **lentille par mèche** (chapelet de pastilles). Tentative de continuité : sans effet visible, **retirée**.
- **Segmentation par couleur** de la 06 : essayée, **rejetée** (peau et cheveux de mêmes teintes). Mesures de silhouette seulement.
- **Seuils de rendu** : copier ceux de `sleek` aurait passé 40/40 mais laissé disparaître un côté entier ; seuils resserrés sur la mesure.
- **Raccourcis refusés** : élargir un seuil pour faire passer un défaut ; corriger le test plutôt que le générateur (l'arc de nuque a été corrigé dans le générateur).
- **Reproductibilité** : nouveaux tirages sur un flux séparé ; empreinte des 30 premières graines de `sleek` figée dans un test.
- Un effet **non voulu** assumé : les rubans de `sleek` (pas les masses ni les tons) ont changé, car les pointes des mèches de couronne ont été rentrées de 0,8 au lieu de 0,9 (anti-dents de scie aux tempes). Les tests et le rendu (40/40) passent.

## D. Dépôt
Avant le push : `git fetch origin feat/hair-grammar` → la branche distante est restée à `96d274a` (passe 30), **0 commit d'écart** dans les deux sens ; aucun fichier modifié ici n'a donc été touché ailleurs. Seuls les fichiers listés par `git status` (modifiés ou créés pendant la passe) sont ajoutés, un par un.

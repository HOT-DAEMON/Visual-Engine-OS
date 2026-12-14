# Passe 32 — lecture critique de la demande, phrase par phrase

Méthode de travail : `TODO-HAIR-REFERENCE-EXTRACTION.md` (inchangé). Verdicts : **pertinent** / **à nuancer** / **non faisable tel quel** ; puis ce qui a été fait. Mise en œuvre : `HAIR-PASS32-BAND.md`. Restes : `HAIR-PASS32-REMAINING.md`.

## A. Les limites citées
| Phrase | Verdict | Traitement |
|---|---|---|
| « Une seule référence mesurée au pixel (06) ; 02, 25, 56 à l'œil ; 51 non utilisée » | **pertinent** | **Non traité.** Cette passe a relu 06, 56 et 60 à l'œil pour juger le reflet ; aucune nouvelle mesure pixel. Une segmentation fond / cheveux robuste reste le prérequis (cheveux châtains et peau ont les mêmes teintes). |
| « Le carré regroupait cinq styles très différents » | **pertinent** | Déjà acté en passe 31 (une sous-famille couverte). Rien ajouté : aucune sous-famille nouvelle ici. |
| « Seul le carré à frange est couvert ; l'ondulé à raie de côté (06) ne l'est pas » | **pertinent** | **Non traité.** Ni `sleek` ni `bob` n'ont de frange en balayage ni de raie décalée : l'ajouter sur ces bases donnerait une famille bancale. Plan chiffré dans `REMAINING` § 2. |
| « Le reflet reste une lentille par mèche → chapelet de pastilles » | **pertinent, mal diagnostiqué en 31** | **Corrigé.** La cause n'était pas la forme de la lentille mais son appartenance à une mèche (`BAND` § 1). |
| « La nuque est un aplat plus clair que les côtés » | **pertinent, cause trouvée** | **Corrigé** : gris 122 contre 48-53 (`BAND` § 4). La passe 31 « assombrissait » sans effet : elle changeait un décalage de ton alors que le fond ignorait les tons. |
| « Le blond est plus plat que le noir » | **pertinent** | **Non corrigé.** La palette hôte (`hairPalette`) sert aussi à la restitution fidèle de références (bit-exact) et `PAL_FIT` est calibré sur des teintes sombres ; la modifier risque de casser ce rejeu. Constaté : la bande et la nuque se lisent bien en blond et en roux (`artefacts/hair-pass32/images/04`). |
| « Essais écartés : fusionner reflets, assombrir la nuque, sans effet » | **à nuancer** | Les deux essais visaient le mauvais niveau (forme de la lentille ; ton d'un décalage). Retirés en 31, refaits ici au bon niveau. |
| « Je n'ai pas traité la rotation de tête » | **pertinent** | **Non traité.** La bande est dans le repère de la tête (`s`, `t`) : elle est prête pour une rotation, **non vérifiée à yaw ≠ 0**. |

## B. Ce qui manque « pour chaque mèche de la référence »
| Phrase | Verdict | Traitement |
|---|---|---|
| texture, luminosité, ombrage, matériau **par mèche** de la référence | **à nuancer** | Dans une illustration, les mèches se recouvrent : la frontière de chaque fibre n'est pas identifiable. Cible réaliste : **par groupe et par bande de ton**, pas par fibre. Ce qui est fait : la bande de reflet est un objet de groupe, dérivé de la géométrie. |
| orientation, couleurs, dégradés par mèche | **à nuancer** | Orientation : portée par la géométrie des mèches générées. Dégradé racine → pointe : mesuré sur 06 (×1,7 vers la pointe), **toujours non appliqué**. |
| masses, espaces négatifs, effilements de la queue de chaque mèche, asymétries | **pertinent** | Un effilement paramétrable existe déjà (`taperExp`, `uTaper` dans `hime/clump.ts`) ; **aucune nouvelle extraction** pour `sleek`/`bob` ; l'asymétrie d'ourlet `hemAsym` existe dans `bob/` (mesurée sur 06 seule, plancher seul). Rien de neuf ici. Espaces négatifs : non traités. |
| « Rendu très mécanique, pas artistique, sans profondeur » | **pertinent** | **Amélioré, pas résolu.** Gain net sur le reflet et la nuque ; l'ensemble reste une illustration à plats, la bande reste régulière (« ruban ») et son peigne discret. |

## C. Le travail demandé
| Phrase | Verdict | Traitement |
|---|---|---|
| « Descripteurs au lieu de calques ; observé / déduit / inconnu » | **pertinent** | Appliqué à la bande (tableau de statuts, `BAND` § 2) et à la nuque. |
| « Générateur paramétrique par famille ; plages élargies par chaque référence » | **pertinent** | Aucune plage nouvelle : `hlCover` (existant) pilote la couverture ; la mesure de 60 reste l'unique source. |
| « Toutes les images utilisables, 3/4, coupées, sans visage, ancrées dans le repère de tête » | **pertinent** | **Non traité** (aucune extraction cette passe). |
| « Vérification dans l'espace des descripteurs » | **pertinent** | Ajout : `hlContinuity` (alignement), bornes mesurées sur 60 graines. Deux versions du descripteur **écartées après mesure** (`BAND` § 3). |
| « Vérifier que chaque fonctionnalité n'est pas déjà codée » | **pertinent** | Vérifié : `strand/` avait la lentille et `highlightOf` (réutilisé), pas de bande ; `jawBacking` plat existait, pas de marches. |
| « Extraire pixel par pixel » | **non satisfait** | Voir A, ligne 1. Dit franchement : cette passe corrige le **rendu** ; elle n'ajoute pas d'extraction. |
| « Couche de vérification : géométrie, anatomie, style » | **pertinent** | Deux règles de style (reflets alignés ; nuque pas plus claire), une de géométrie (anneaux de nuque simples). Anatomie : rien de nouveau. |
| « Artefacts, docs ≤ 200 lignes, restes documentés » | **pertinent** | `artefacts/hair-pass32/` (6 planches + données) ; 3 docs ≤ 80 lignes. |
| « Compare avec le distant, ne pousse que les fichiers modifiés » | **pertinent** | Fait au moment du push. |

## D. Une remarque sur le jeton
Le jeton GitHub collé dans la demande est visible dans l'historique de la conversation : **à révoquer**. Il n'a pas été utilisé ; le dépôt est attaché à la session par sa connexion GitHub.

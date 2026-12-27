# Version 3 : couche de vérification

Retour : [MOUTH3D-V3.md](MOUTH3D-V3.md) · base : [MOUTH3D-VERIFY.md](MOUTH3D-VERIFY.md)

## Contrôles ajoutés

| Volet | Contrôle | Règle |
|---|---|---|
| Géométrie | `volume-levres-conserve` | pose / repos de la même anatomie : 0,5 à 1,25 |
| Anatomie | `contact-incisives-centrales-mm` | écart 11–21 au tiers incisif ≤ 0,45 mm (denture régulière, sans diastème ni anomalie) |
| Anatomie, tête | `tete-sous-menton-suit-le-menton` | déplacement du sous-menton / du menton ≥ 0,8 |
| Art | `isthme-lisible-part-de-la-bouche` | de face, ouverture ≥ 0,7 : au moins 12 % de la fenêtre montre le gosier |
| Style | `trait-valeur-sur-voisinage` | modes au trait : trait / pixels qui le bordent ≤ 0,75 |
| Style, tête | `tete-levres-visibles-px` | lèvres présentes de face comme de profil |

## Chaque nouveau contrôle rejette l'ancien défaut

| Contrôle | Ancien moteur ou ancien réglage | Version 3 |
|---|---|---|
| Sous-menton (6 têtes, profil) | 0,54 à 0,76 | 0,86 à 0,93 |
| Trait sur peau foncée (3 cas) | 0,96 à 1,41 | 0,20 à 0,62 |
| Volume des lèvres, moue | 1,76 | 1,00 |

## Contrôles existants modifiés (à relire)

- `percees-de-fond-dans-la-bouche` ne compte plus que les vides **coupés de l'extérieur**. De 3/4 et de profil, une bouche ouverte laisse voir le fond entre les lèvres : c'est juste. Un test retire la poche et vérifie que la fuite est détectée.
- `contraste-levre-peau` ne s'applique plus aux modes au trait (lèvres volontairement non colorées), remplacé par le contrôle du trait ; plafond 270 pour les aplats et les fards choisis.
- `tests/mouth3d.test.ts` : le fond de bouche vu de face inclut désormais l'oropharynx (matière `palate`), plus seulement la poche.

## Matrice croisée (`verify/crossed.ts`)

Onze facteurs : morphologie, expression, lacet, tangage, dentition, lumière, finition, représentation, salive, style. Plan couvrant **les 2 617 paires** de valeurs en 223 cas.

Première campagne : **66 cas en échec**. L'ancien moteur échouait déjà sur 73 des 74 contrôles en cause. Résultat final : **223 cas, 4 663 contrôles, 0 échec** (`artefacts/mouth3d-v3/matrice-lot*.txt`).

## Autres résultats

| Campagne | Résultat |
|---|---|
| Tests bouche (`npx vitest run tests/mouth`) | 212 / 212 |
| Tests visage-bouche et tête rotative | 130 / 130 |
| `verify-mouth3d.ts` (40 graines) | 945 contrôles, 0 échec |
| `sweep-mouth3d.ts` | 399 poses, 0 échec ; voisin le plus proche : 0,150 min, 0,310 médiane |
| `tsc --noEmit` | 21 erreurs antérieures, aucune ajoutée |

Non rejoués : la suite complète du dépôt (391 fichiers), les 1 000 graines et la matrice 19³.

## Limites

- La matrice couvre les paires, pas les triplets, en basse définition.
- La mesure du sous-menton porte sur la tête hôte actuelle ; elle ne juge pas la beauté du profil.
- Les contrôles mesurent valeurs et géométrie ; ils ne remplacent pas l'œil.

# Confrontation de `EYES-UNIVERSAL-COVERAGE-SPEC.md` à l'existant (passe 54)

Statuts de la spec : **Prouvé** (rejoué dans cette passe), **Partiel**, **Non traité** (ni implémenté ni vérifié ici ; ce n'est pas un constat d'absence).

## 1. Section par section
| Section | Statut | Preuve | Ce qui manque |
|---|---|---|---|
| § 2 sources | Partiel | références `references/eyes`, mesures JSON | classement des sources externes |
| § 3 catalogue par famille | Non traité | — | familles morphologiques décrites une à une |
| § 4 composants | Partiel | matrice : 13 composants | cornée / sclère / tempe / glabelle séparément |
| § 5 registre des paramètres | Partiel | `coverage.json` : 419 feuilles, 415 visibles, 3 exemptées, 1 conditionnelle | courbes de réponse à plusieurs valeurs, plages utiles |
| § 6 topologie, occlusion | Partiel | `verifyEye`, œil fermé sans fuite | audit courbe par courbe |
| § 7 visibilité | Partiel | `EYES-COVERAGE-MATRIX.md` : 16 à 256 px | regard, expressions, lumière, profil de l'autre côté |
| § 8 pipeline et matrice | Partiel | 7 contextes jusqu'au personnage entier | cartographie du pipeline ; « compilé / SVG / transformé » non séparés |
| § 9 relations | Non traité | — | graphe des relations et arbitrages |
| § 10 expressions, animation | Partiel | 4 balayages sans saut | clignement continu (`lids.closed` est un état), expressions sur formes extrêmes |
| § 11 invariants, cas adverses | Partiel | `tests/eye-universal.test.ts` (11 cas) | occlusion par cheveux, lunettes, accessoires |

## 2. Le paramètre « sans effet »
`shape.ink.crease` est **conditionnel**, pas orphelin : 28 combinaisons de formes tracées sur 56 changent l'image ; le pli étranger est écarté quand la paupière porte déjà un pli soudé (`hasWeldedFold`, `dropDoubledFold`).

## 3. Défauts vérifiés et corrigés
1. Tête en rotation, œil ouvert : cils, liner et caroncule à 0 pixel → peints avec `eyeLashSet`, `linerGeometry`, `caruncleOf`.
2. `opening-area` et `iris-meets-opening` en erreur sur un œil plissé (`openness` 0,05 à 0,08, autorisé par le schéma) → planchers suivant l'ouverture sous 0,3.
3. (Avant l'audit) mode `rich` : une famille nommée ou `eyeIris: null` pouvait être remplacée.

## 4. Défauts vérifiés restants
- Rotation : ligne humide, microdétail, périoculaire à 0 pixel ; caroncule à 0 à 90°.
- Formes tracées : cils bas et liner sans effet (ils font partie du dessin) ; cils hauts non portés en rotation.
- Petites tailles : caroncule et ligne humide à 0 à 16 px (aucune règle de niveau de détail écrite pour le dire voulu).
- `lashes-in-zone` signale, à raison, des cils poussés à 0,6 × 40.

## 5. Limites de la mesure
Trois graines (3, 8, 21) ; composants allumés avant mesure ; l'ablation de « motifs-iris » retire motifs et fond peint, pas l'iris de base.

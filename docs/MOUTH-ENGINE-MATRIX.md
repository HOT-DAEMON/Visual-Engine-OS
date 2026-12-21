# Matrice de validation croisée (frontale)

Suite de [MOUTH-ENGINE-GRAMMAR.md](MOUTH-ENGINE-GRAMMAR.md). Le document de travail exige « une campagne qui croise les systèmes plutôt que de les tester séparément », avec identifiants reproductibles. Code : `scripts/lib/mouth-matrix.ts`. Commande : `npx tsx scripts/artefacts-mouth-ext-4.ts matrix`. Preuves : `artefacts/mouth-engine-3/29-matrice-croisee-echantillon.png`, `29-matrice-legende.json`, `matrix-report.json`.

## Dimensions (tables fixes, aucun hasard)

| Dimension | Valeurs | n |
|---|---|---|
| Morphologie | défaut · menton court + mâchoire étroite · menton long · mâchoire et menton larges · mâchoire étroite + menton fin · menton projeté · menton reculé · visage rond | 8 |
| Articulation (`mouth.open` de base) | fermée 0 · entrouverte 0,15 · moyenne 0,4 · maximale 0,9 | 4 |
| Expression (intensité 0,9) | 16 variantes : sourire large/retenu, rire, pleurs, grondement, dents serrées, sourire en coin, surprise, cri de peur, tremblement, haut-le-cœur, ricanement, défiance, douleur, « AH », rictus | 16 |
| Dentition | natural · square · shark · continuous · spaced · irregular | 6 |
| **Total géométrique** | | **3 072** |

Identifiant : `X-m<morpho>-o<articulation>-e<expression>-d<dentition>`. La **lumière** (5 : frontale, latérale, haut, bas, dramatique) et le **cadrage** n'ont aucun effet sur la géométrie : ils sont croisés dans la planche **rendue** (24 cas tirés avec une graine fixe, légende dans le JSON).

## Ce que le balayage détecte (par cas)

| Défaut | Test |
|---|---|
| Géométrie ou anatomie invalide | contrôles `error` de la bouche étendue (dents dans la cavité, arcades non croisées…) |
| **Dents qui disparaissent** | variante annonçant des dents (`EXPECT.teeth`) mais aire de dents < 0,05 |
| **Cavité mal déformée** | cavité > 3 demi-largeur² ou ouverture plus haute que 0,75 × la largeur |
| **Expression illisible** | distance au descripteur neutre de MÊME morphologie, articulation et dentition < 0,25 |
| Patch invalide | exception de `FaceParams.parse` |

## Résultat

**3 072 cas, 0 problème.** Le balayage a trouvé un **vrai défaut** avant correction : `caricature.grin` à ouverture 0,5 faisait sortir une dent de la cavité dans 42 cas (toutes les morphologies, bouche de base fermée). Corrigé en imposant `open ≥ 0,65` et la famille `triangular` (dents `shark` et `exaggerated` sortaient aussi) ; rebalayage propre.

## Ce qui n'est PAS croisé

- **Rotation X/Y/Z, ¾, profil** : T6, non fait. La dimension « rendu » de la matrice se limite à la vue de face.
- Expressions **combinées** (2+ couches) : testées en vérification (`tests/mouth-grammar.test.ts`) mais pas dans le balayage.
- Rendu pixel des 3 072 cas : seul l'échantillon de 24 est rastérisé (coût).
- Morphologies de tête **générées** (graines aléatoires) : les 8 morphologies sont des surcharges fixes de `chin` / `jaw` / `jawWidth`, pas 48 têtes.

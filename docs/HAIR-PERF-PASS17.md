# Moteur capillaire — vitesse des tests hair, passe 17

Objectif : sous-ensemble de tests hair (73 fichiers) plus rapide, sans retirer aucune fonctionnalité ni micro-composant. Mesure : un `vitest run` PAR fichier, séquentiel, sur 2 cœurs (`artefacts/hair-pass17/04-temps-tests-hair-avant-apres.png`).

| | Avant | Après |
|---|---|---|
| Somme des 73 fichiers | 18,6 min | 12,6 min (−33 %) |
| Échecs | 2 (délai 30 s dans `hair-engine-art`, couche rendu h09) | 0 |
| `hair-grammar-cuts-pass12` | 84 s | 20 s |
| `hair-engine-art` | 71 s | 30 s |
| `hair-engine-part` | 49 s | 20 s |
| `hair-v2` (plus lent restant) | 85 s | 69 s |

Les temps sont bruités (2 cœurs, autres processus) ; les ordres de grandeur sont fiables, pas la seconde. Le chiffre « > 10 min » du rapport précédent n'est donc PAS ramené sous 10 min : 12,6 min cumulées en séquentiel.

## Méthode
Profil CPU (`node --cpu-prof --import tsx`) de charges reproduisant les tests, puis une seule correction à la fois. Chaque optimisation est EXACTE : même arithmétique, mêmes décisions. Preuves :
- `generateIntended` + `paintHair` (4 vues, SVG compris) : empreinte SHA-256 identique à HEAD (sorties de 770-850 Ko chacune).
- `repairCycle`, `analyzeComposition`, `verifyAttach` (4 coupes × 2 vues) : 8 empreintes identiques à HEAD.
- `spineCrossings` : 4000 cas aléatoires sur grille grossière (colinéarités), 0 différence avec `segHit`.
- Palette : voir `HAIR-PASS17-REMAINING.md`.

## Ce qui a été fait (par gain)
1. `paintLock` mémoïsé par identité (mèche, tête, vue, style) + cache des intervalles de recouvrement par couple de lames (`occlusion.ts`). Le cycle de réparation re-vérifiait toute la composition à chaque tour : `repairCycle` 11,2 s → 2,8 s.
2. `spineCrossings` : rejet par boîtes englobantes, produits vectoriels en ligne, zéro allocation (`lock-check.ts`). −25 % sur `generateIntended`.
3. `shellNormal` / `shellTangents` : 3 sections au lieu de 6 (`shell.ts`).
4. `paintLock` : `svg` paresseux (getter énumérable mémoïsé). Les ~6000 candidates de `closeFlanks` ne construisent plus de SVG.
5. `distanceOutsideSkull` : contour échantillonné calculé une fois par surface (`thickness.ts`) ; `checkHairShape` : filtre par boîtes avant `inPoly` (`hair-shape.ts`). Contrôle de forme 2,4 s → 0,7 s sur 24 visages.
6. Test de point et recherche du plus proche voisin sur `Float64Array` (`occlusion.ts`).

## Risques connus
- Le mémo de `paintLock` suppose `LockSpec`, `HeadSpec`, `View` en lecture seule et lames jamais modifiées en place : recherche faite dans le code (aucune mutation trouvée), mais rien ne l'impose par le typage. Une mutation future donnerait un résultat PÉRIMÉ sans erreur.
- `Relation.intervals` est maintenant partagé entre appels : ne pas le muter.

## Reste (profil actuel, plat : aucune fonction > 6 %)
- Calcul à froid de `hairGeometry` ≈ 150 ms par visage : `fillShell` (≈ 40 %), `lockFrom` (≈ 35 %). Pistes : tables précalculées de `sectionAt` / `halfWidthAt`, réécriture de `fillShell` en tableaux typés. NON FAIT.
- GC ≈ 6 % (allocations de petits vecteurs `v3`). NON FAIT.
- Cache disque entre exécutions : impossible tel quel (`hairGeometry` contient des fermetures non sérialisables). NON FAIT.
- `--no-isolate` (partage des caches entre fichiers) : mesuré 87 s → 81 s sur 3 fichiers à graines communes, bruité ; NON adopté.
- Échec préexistant sur HEAD, hors périmètre : `tests/engine.test.ts` « empreinte de référence de first-eye ».

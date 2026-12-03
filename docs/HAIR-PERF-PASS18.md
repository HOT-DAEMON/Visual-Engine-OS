# Vitesse — passe 18 (suite de `HAIR-PERF-PASS17.md`)

Consigne : sous-ensemble de tests hair < 10 min, caches agressifs et optimisation extrême, AUCUNE fonctionnalité retirée, rendu le plus rapide possible.

## Mesures (2 cœurs, 73–74 fichiers hair, `vitest run --reporter=json`, temps mur)
| Run | Fichiers | Tests | Échecs | Temps mur |
|---|---|---|---|---|
| Base (HEAD + mes réfs de face, avant optimisation) | 73 | 1508 | 11 (réfs 08/14 hors plage de rubans, test générique) | 564 s |
| Après optimisations 1 (edgeDistance, distanceOutsideSkull, sqrt) | 73 | 1500 | 0 | 554 s |
| Après toutes les optimisations | 74 | 1514 | 0 | 471 s (−16 %) |
Mesures sur une machine partagée : variation de quelques % d'un run à l'autre ; le gain réel du sous-ensemble est de l'ordre de 15 %, PAS un facteur 2 : l'objectif « bien sous 10 min » est atteint (≈ 7 min 50) mais la suite reste longue.

## Optimisations (toutes à résultat identique ou à l'ulp)
| Fonction | Avant → après | Technique |
|---|---|---|
| `edgeDistance` (`head-turntable/hair-region.ts`) | ≈ 1 226 → 233 ms par profil de 12 visages | segments pré-calculés (WeakMap par région), élagage par boîte englobante, `hypot` seulement sur l'arête gagnante |
| `distanceOutsideSkull` (`face/hair/thickness.ts`) | ≈ 705 ms → hors du profil | contour pré-calculé (vecteurs, L²), dichotomie sur y + balayage bidirectionnel borné par l'écart en y (borne exacte) ; égalité vérifiée à la machine contre le parcours exhaustif (38 000 points, écart max 0) |
| `base-mass.ts` (`sdEllipse`, `sdSlit`) | `Math.hypot` → `Math.sqrt(u²+v²)` | `hypot` ≈ 8× plus lent ; écart ≤ 1 ulp |
| `paint.ts` | fermetures et tableaux par pixel hissés | `lightOf` en fonction de module, `NB4`, champ de lisière (`regionField`) résolu une fois, `lumA` hissé |
| `sections.ts` `sectionAt` | fermeture `h` → poids de Hermite calculés une fois pour 9 colonnes | mêmes opérations dans le même ordre |
| `parts.ts` `buildParts` | maillages reconstruits à chaque rendu | mémo par objet `spec` + signature JSON (une spec modifiée en place invalide l'entrée) ; gain mesuré faible (≈ 3 %) mais sans risque |
`verifyFace` : ≈ 0,7 s → ≈ 0,45 s par visage (profil CPU, 12 visages).

## Essai abandonné
Mémo de `sectionAt` par hauteur y : inutile (chaque pixel a un y distinct) et plus lent ; revert.

## Ce qui reste (non fait, par ordre de gain attendu)
1. `renderHead` (≈ 15 rendus supersamplés par vérification de tête : `headGeometry` d'un chignon ≈ 25 s) : chaque rendu coûte ≈ 1,7 s, réparti à plat entre `paint`, `rasterize`, `sectionAt`. Pistes : boucle de pixels sans allocation (vecteurs en lignes de `Float32Array`), tuiles par fil de travail, rendu d'une vue réutilisé entre contrôles.
2. Cache DISQUE adressé par contenu (hash de la spec + du code) des rendus de tête : rendrait les 2ᵉ exécutions quasi instantanées ; non fait (invalidation par le code à garantir).
3. `checkNoseLit` / `underviewRelief` : mémo par contenu du nez + vue (peu de répétitions intra-processus mesurées).
4. Le profil de la suite entière n'a été fait que sur `verifyFace` et `headGeometry` (profil des workers vitest non capturé).

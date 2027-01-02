# Nez P3 — silhouette du dos busqué et sommet de l'ombre

## Défauts constatés
- **Marche du busqué** : de profil, le dos montait presque à angle droit, puis tombait à la verticale sous la bosse.
  Cause : convexité générale et bosse empilées, cloche symétrique dont la descente annulait la pente de la corde.
- **Queue d'ombre du retroussé** : de face, le sommet du coin d'ombre faisait un crochet en S.
  Cause : pointe posée au ras de l'arête alors que le bord interne partait vers l'extérieur, sur un coin très court.

## Corrections
- `skull/face-profile.ts`, `face/nose/morph.ts` : nez **volumétrique seul** (`nose.volume`). Ouverture longue du relief,
  versant bas étalé, convexité générale partagée avec la bosse, pente bornée à la montée et à la descente.
- `head-turntable/nose-volume/cel.ts` : la pointe prolonge le bord interne ; un coin court a un bord droit.

## Vérification (`nose-volume/verify-silhouette.ts`)
| Règle | Couche | Borne | Avant | Après |
|---|---|---|---|---|
| `vol.nose.dorsum-shelf` | anatomie | ≥ 0,25 | busqué 0,18 / −0,08, greffe −0,02 | 0,42 / 0,35, greffe 0,41 |
| `vol.nose.cel-tip-hook` | style | ≤ 0,0003 U | retroussé 0,0038 à 0,0054 | 0 |

La cohérence géométrique reste couverte par les règles `vol.nose.profile` et `vol.nose.tip`.

## Preuves
`artefacts/nez-p3-silhouette/` (`scripts/nose-volume/artefacts-p3-silhouette.ts`).

`tetes-apres.png` : têtes entières ; `nez-avant.png` et `nez-apres.png` : gros plans. Lignes : busqué 102, busqué 31,
greffe busquée, retroussé ; colonnes : face, trois quarts, profil.

## Effet de bord constaté
De face, l'ombre du dos s'arrête plus bas sur le busqué (graine 31) et la greffe : la bosse réduite s'y lit **moins**.
À reprendre avec la différenciation de face.

## Non-régression
Les 34 cas de `references/visual/` produisent le même SVG avant et après.

## Reste à faire
- Différenciation de face des familles proches à l'échelle de la tête.
- Narines indépendantes de face ; tirage des combinaisons rares.
- Dômes et attaches : reflets du bifide de trois quarts, attache pincée.
- Contre-plongée et arcs détachés de l'épaté.
- Moteur 3D par régions (`lift`, `wall`, `groove`, `pinch`).
- Longue bande sombre près de la racine du retroussé de trois quarts (présente aussi en ombre calculée).
- De face, la bosse du busqué 31 et de la greffe se lit moins qu'avant (ombre du dos plus courte).
- Vitesse de rendu : non optimisée (construction du nez d'environ 8 s sur un cœur).

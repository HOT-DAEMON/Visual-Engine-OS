# Nez — Priorité 3 : vérification (`nose-volume/verify-morph.ts`)

| Règle | Couche | Exigence |
|---|---|---|
| `vol.nose.coin-simple` | géométrie | le contour d'ombre ne se croise pas |
| `vol.nose.dorsum-drawn` | style | l'ombre naît au-dessus d'une bosse, sous un creux (poids ≥ 0,6) |
| `vol.nose.glint-one` | style | un seul reflet de crête sur bosse ou arête grecque, aucun sur arête droite |
| `vol.nose.sides-alae` | anatomie | aile la plus étroite ≥ 0,7 × la plus large |
| `vol.nose.sides-nostrils` | anatomie | narine la plus courte ≥ 0,45 × la plus longue |

Branchées dans `noseVolumeGeometry`, `noseVolumeAnatomy` et la liste de style de `verify.ts`.
Essai sur 42 nez (14 familles × graines 102, 31, 7) : aucune règle en échec.
Tests : `tests/nose-volume-morph.test.ts` (défauts injectés, indépendance des côtés et des greffes).

## Test existant modifié
`tests/nose-volume-draw.test.ts` : le témoin « arc flottant » porte sur `busqué` au lieu d'`aquilin`, qui ne présente
plus le défaut depuis l'adoucissement de sa bosse.

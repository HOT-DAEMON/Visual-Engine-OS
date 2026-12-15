# Les ailes sont la partie la plus large du nez (lot 1)

Ferme les « 9 cas extrêmes » de `NOSE-3D-REGIONS.md` § 7. Code : `src/face/nose/within-alae.ts`, fini `sculpted` seulement.

## Causes

| Règle en échec (sur 1 000 têtes) | Cause |
|---|---|
| `tip-inside-alae` (5) | pointe déviée et fendue plus large que l'aile la plus étroite |
| `front-width-2d` (2) | contour d'aile dont la jonction haute dépassait sa propre crête (jusqu'à 20 %), arête déviée hors des ailes |
| `nostril-side` (2) | **défaut de mesure**, pas de rendu : narine reconnue à sa couleur exacte, côtés coupés à la pointe déviée |

## Corrections

- Arête, pointe et contour d'aile ramenés entre les crêtes, **seulement au-delà de 3 %** (tolérance des règles).
  Sans ce seuil, 233 têtes sur 700 changeaient pour un débord médian de 0,3 %. Avec lui : **36 sur 700** (3 `natural`, 7 `wide`, 26 `extreme`).
- `nostril-side` compte les pixels **visibles** de chaque narine (`nose-nostril-visible.ts`), avec la même fonction d'appartenance que la peinture.
  Un test cache volontairement la grande narine et vérifie que la règle échoue.
- `eng.nose.front-width` retirée pour `sculpted` : elle lit 14 nœuds qui ratent la crête (faux positif), et `front-width-2d` la remplace avec les mêmes bornes.

## Résultat

Campagne géométrie et anatomie (`artefacts/nez-3d/campagne/apres-ailes-*.json`) et règles de style sur 1 000 têtes : les trois échecs sont à **0**.
Reste un seul échec dur du nez : `eng.nose.proj`, **590 / 1 000**, inchangé (canon à arbitrer).

## Preuve visuelle

`artefacts/nez-3d/ailes/avant-apres.png` (graines extreme 207, 197, 100 ; wide 147 ; natural 249). L'effet est **discret** : un débord d'arête ou de flanc raboté.
C'est une correction de cohérence 2D / 3D, pas un gain artistique.

Constat sur la même planche, non traité : sans lumière, le nez par régions des têtes extrêmes se lit comme des taches éparses.

## Portée

Le fini `veil` n'est pas concerné (la condition l'exclut ; ses octets n'ont pas été comparés avant et après).

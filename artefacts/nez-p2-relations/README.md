# Nez volumétrique — preuves du lot 1 de la priorité 2

Voir `docs/NOSE-P2-RELATIONS.md`. « Avant » = commit `9e2544be`.

| Planche | Contenu |
|---|---|
| `01` | droit, aquilin : ombre en courbes, pli de l'aile, arc flottant d'aquilin |
| `02` | charnu, épaté : mêmes points |
| `03` | charnu, 35° : `alae.thickness` 0 · 0,5 · 1 |
| `04`, `05` | tête entière (après) : face, 30°, 60°, 90°, −30°, contre-plongée |

Colonnes de `01` et `02` : face, 35°, −35°, 65°, contre-plongée.

Défauts visibles sur ces planches : miette d'encre près d'une aile (épaté de face), petite aiguille d'ombre
(épaté en contre-plongée), décroché d'ombre près de l'aile (charnu à −35°).
À l'échelle de la tête entière, le pli est à peine perceptible.

Régénérer : `npx tsx scripts/nose-volume/artefacts-p2.ts <planche>`.

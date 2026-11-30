# Planches de l'itération 13

Voir `docs/BODY-JUNCTIONS-13.md` (fait) et `docs/BODY-JUNCTIONS-13-REMAINING.md` (reste). Reproduction : `scripts/artefacts-body-13.sh [deltoide|sweep|col|compose|all]` (≈ 10 min sur 1 cœur).

| Planche | Contenu |
|---|---|
| `01-deltoide-fentes-diagnostic` | `veryMuscular` de profil : état actuel, sans masse du deltoïde, sans long triceps (la fente côté dos disparaît), sans long biceps (la fente côté face disparaît), sans ombre portée (plus aucune fente). Les pixels d'ombre du titre sont mesurés sur l'image. |
| `02a-deltoide-depart-chefs-longs-profil` | Départ des chefs longs décalé de 0 / 0,1 / 0,2 / 0,3 de l'humérus : les fentes reculent puis disparaissent. **Essai, non commité dans le moteur** (`scripts/body-13/limb-t0-experiment.patch`). |
| `02b-deltoide-depart-chefs-longs-face` | Même essai de face : à +0,2 le biceps devient un ovoïde détaché. C'est pourquoi l'essai n'est pas gardé. |
| `03-col-hotes-et-cou-crayon` | Col de dos : hôte 11, hôte 7 (cou fin), cou-crayon × 0,6 sur l'hôte 11. Les marches mesurées (5,0 / 13,1 / 10,2 %) sont peu visibles à l'œil : limite de preuve du critère. |

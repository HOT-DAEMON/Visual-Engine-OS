# Planches de l'itération 12

Voir `docs/BODY-JUNCTIONS-12.md` (fait) et `docs/BODY-JUNCTIONS-12-REMAINING.md` (reste).
Reproduction : `scripts/artefacts-body-12.sh` (rendus avant/après, planches, mesures).

| Planche | Contenu |
|---|---|
| `01-col-cou-epaules-{baby,toddler,child,adultMale}` | Raccord cou → épaules de dos, même cadrage, AVANT à gauche (cornes et marche chez `baby`/`toddler`/`child`), APRÈS à droite (épaule qui part du cou en continu). `adultMale` : aucun changement visible, c'est voulu. |
| `02-tete-de-dos-7-archetypes-apres` | Tête 3D de dos entière et haut du corps, 7 archétypes, code courant. Le raccord nuque cel / cou ombré reste visible (voir REMAINING). |
| `03-tete-complete-avant-apres-{baby,adultMale}` | Tête entière + haut du corps, avant/après. |
| `04-cou-de-l-hote-baby` | Cou de l'HÔTE raccourci de 0, 30, 60 % : le cou visible suit (0,47 → 0,41 → 0,36 tête). Preuve que la longueur du cou vient de l'hôte, pas du corps. |
| `05-faux-trous-mains-teenMale` | Les « trous » de l'ancien critère `legs3d.sty.no-translucent-hole` (cercles rouges) sont les doigts, pas les jambes. |

Les « avant » sont rendus depuis le dernier commit de l'itération 11 (`git worktree`), les « après » depuis le code courant.

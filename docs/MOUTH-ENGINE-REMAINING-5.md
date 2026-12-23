# Moteur de bouche : reste à faire après la 5e passe

Suite de [REMAINING-4](MOUTH-ENGINE-REMAINING-4.md). Voir [MOUTH-ENGINE-FORM.md](MOUTH-ENGINE-FORM.md). Ce fichier ne reprend que les points touchés ou constatés ; les autres lignes non faites des fichiers précédents restent ouvertes.

## Traité

| Point | Statut |
|---|---|
| Silhouettes de la réf. 04, lèvre inférieure en « V » | Fait **pour les silhouettes** |
| Colonne du visème OO, moue `pursed` | Fait |
| Croisement d'arcades `irregular` | Fait |
| Joues, menton | Partiel : peinture 2D, fronce manuelle |
| Plis nasogéniens | Existaient déjà |
| T6 rotation | Partiel : lèvres seules, hors de la tête |
| Variété 1 000 graines | Fait pour les silhouettes (flux séparé) |

## Non fait

- T6 : dents, langue, cavité creusée, raccord à la peau, intégration au head-turntable.
- T7 : condyle et synchronisation labiale.
- Angles de mâchoire en AH ; rapport de brillance inférieure/supérieure ; migration vers `mouthFor` ; `unifiedMouth`.
- Matrice complète menton × mâchoire × expression. Le balayage fait couvre menton × 6 poses × épaisseur × silhouettes, sans la mâchoire.

## Défauts constatés

- La forme historique garde une lèvre inférieure pointue dans certaines poses (inchangée à dessein).
- Les coins d'une bouche grande ouverte restent anguleux.
- La variété de silhouette est modérée au repos : plusieurs graines se ressemblent.
- `sharpBow` au maximum donne un arc de Cupidon très entaillé.
- `tests/nose-visibility` (empreinte du pivot) échoue avec ou sans cette passe.
- Certains tests de volume du nez dépassent le délai de l'environnement et n'ont pas été exécutés.
- Avec une lèvre inférieure très fine (`lowerFull` ≈ 0,2), un anneau de reflet du modelé sculpté déborde sous la lèvre (planche 52).

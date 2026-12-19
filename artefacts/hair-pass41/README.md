# Passe 41 — ourlet (bas) des carrés : preuves

Tout est rendu avec les MÊMES graines et couleurs ; « avant » = HEAD de la branche (passe 40) dans un worktree propre, « après » = cette passe. Recadrage : tête entière + cou.

| Fichier | Contenu |
|---|---|
| `01-bob-avant-apres.png` | carré, graines 3 / 7 / 12 / 20, avant (gauche) / après (droite) |
| `02-wavy-avant-apres.png` | carré ondulé 3 / 6 / 9, ondulé long 3 / 6 (ce dernier a un bas hors cadre : peu lisible, voir REMAINING) |
| `06-detail-ourlet-bob-avant-apres.png` | zoom sur le bas, 4 graines de carré |
| `03-…-apres.png`, `04-…-avant.png` | contours du bas du carré dans le repère H, avec pointes détectées par l'estimateur unique |
| `05-ref06-bas-masque.png` | bas du masque de la réf. 06 (la seule mesurée) |
| `mesures/*.json` | statistiques (rideaux seuls, bas complet) avant / après |

Lecture honnête : la médiane est nette (carré : 12,4 → ~4,0 pointes/H, bouts aigus 59 % → 0 %), mais la graine 3 garde 88 % de pointes aiguës sur le panneau 03 (micro-éperons aux coins bas, visibles au zoom 06). Le long droit `sleek` n'a PAS changé (voulu : bas effilé d'un long).

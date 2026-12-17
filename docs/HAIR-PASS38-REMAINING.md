# Passe 38 — ce qui n'est PAS fait / reste à faire (par composant)

Fait : `HAIR-PASS38-SMOOTH.md`. Preuves : `artefacts/hair-pass38/`. Restes de la passe 37 non repris ici : inchangés.

## 1. Défauts visibles constatés sur mes propres rendus (relecture par moi seul)
- **Reflet de calotte** : arc régulier en travers du sommet, identique d'une graine à l'autre → « mécanique ». Reste le premier signe artificiel.
- **Frange** : pointes triangulaires en dents de scie, régulières (surtout roux/argent, contraste plus fort).
- **Longs** : le haut du rideau garde des bords droits ; seule la retombée est éclatée. Graine 47 : mèche extérieure encore trop rectiligne.
- **Graine 9 sleek** : fin liseré gris-bleu à droite (reste de masse de ton). **Carré 30** : liseré sombre au sommet gauche.
- **Carré 7 (détail)** : bord extérieur droit encore vertical sur ~60 % de la hauteur.
- **Profondeur** : pas d'ombre portée de la mèche sur le visage/cou, pas de strates entre mèches (une seule couche de ton).

## 2. Vérification
- Défaut préexistant : graine 86 (sleek et carré) « reflets de calotte désalignés 0.44 > 0.28 » — détecté en passant de 80 à 200 graines ; non corrigé.
- Garde sur la flaire de la retombée : **statistique seulement** (min 0.09 avec forks) ; pas de borne par graine.
- Couche de vérification limitée aux apports 38 ; pas de contrôle « style » généralisé (régularité, répétition entre mèches voisines).
- Suites capillaires existantes : toutes passées (§6).

## 3. Pas fait
| Composant | État |
|---|---|
| Pixie, ébouriffé | non faits — nécessitent de nouvelles références mesurées (rien d'observé disponible) |
| Migration hime / buns / puff vers `finish.smooth` | non faite |
| Familles wavy : mèches enfants | inactives (`S.wavy` ⇒ `forkLocks` = []) |
| Carré court : mèches enfants | inactives (seuil `jawT + 0.28`) |
| Rotation de tête (yaw ≠ 0) des familles générées | non testée |
| Mèches enfants dans le graphe `structure/` | non branchées (`Lock` rendu seulement) |
| Mesures de références | aucune nouvelle ; `glide`, `fall*`, `finGlide` = DÉDUITS (plages posées, pas observées) ; seules réf. 06 (à l'œil) et 60 (mesures existantes) |
| `finish` : reflets mesurés par mèche | toujours déduits du rendu |
| Coloris | 4 vus (noir bleuté, blond, roux, argent) ; pas de teinte pastel/blanc ni de mèches colorées |
| Relecture indépendante | aucune |

## 4. Risques connus
- `trimWall` borne le mur à l'enveloppe des rideaux + 0.012 : sur une calotte très volumineuse avec rideaux très rentrés, le crâne pourrait apparaître (non vu sur 200 graines, non prouvé).
- `napeHemSmooth` : σ fixe (0.011) ; très large ou très étroite nuque non testée en dehors des plages d'échantillonnage.

## 5. Prochaines pistes (ordre de valeur)
1. Casser la régularité du reflet de calotte (largeur, décalage et fragmentation par graine) — mesurer sur réf. 06/60 avant.
2. Frange : pointes à longueur/inclinaison corrélées par mèche, pas dents égales.
3. Profondeur : ombre portée sous frange et rideaux sur peau.
4. Pixie puis ébouriffé **après** mesure de nouvelles références.

## 6. Tests
`hair-bob, hair-pass37, hair-sleek, hair-wavy, hair-pass36, hair-pass38, hair-cel-band-fragments` : 67 passés + 1 échec attendu. Les 92 autres fichiers `tests/hair-*` : **92/92 passés (1 806 tests)** après `trimWall` + `verify38`.

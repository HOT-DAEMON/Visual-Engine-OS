# Planche de référence, rangées 2 et 3 (cellules 05 à 12) — extraction, représentation, vérification

Passe 15. Suite de `HAIR-REPR.md` / `HAIR-REPR-CELL04.md`. Preuves : `artefacts/hair-board-rows/` (`npx tsx scripts/hair-grammar/artefacts-pass15.ts`).
Vérification du rendu : `HAIR-RENDER-VERIFY.md`. Reste à faire, par composant : `HAIR-BOARD-ROWS-REMAINING.md`.

## 1. Ce qui a été extrait
Sept cellules sur huit, pixel à pixel, avec le MÊME extracteur que 01-04 (`analyze-cell.py` + `trace-bands.py`, sortie par défaut inchangée). La cellule 11 (presque de face) n'est pas extraite : aucun contour lointain n'est utilisable par `fitYaw`.

| Cellule | Coiffure | Rubans cheveux | Masses | Lacet ajusté (graine 321) | Œil lointain visible |
|---|---|---|---|---|---|
| 05 | frange en désordre | 132 | 14 | −47° | non |
| 06 | ondulée balayée | 127 | 4 | −29° | oui |
| 07 | undercut + pompadour | 88 | 9 | −28,5° | oui |
| 08 | chignon bouclé (updo) | 189 | 16 | −39° | non |
| 09 | nœud haut ébouriffé | 125 | 2 | −41° | non |
| 10 | frange sombre étagée | 140 | 25 | −18° | non |
| 12 | cornrows, longue mèche latérale | 119 | 13 | −48° | oui |

Les comptes sont ceux de l'extracteur, repris EXACTEMENT par `tests/hair-board-rows23.test.ts` (pas de fourchette lâche).
Fichiers : `scripts/hair-grammar/cells/NN-*.json` (configs), `src/hair-grammar/profiles/*.ribbons.json` (profils), `repr/builtin-board.ts` (représentations fidèles enregistrées, `ALL_BUILTIN` = 01-04 + ces sept).

## 2. Méthode (ce qui a demandé du travail, pas seulement de la configuration)
1. **Repères mesurés, pas devinés** : `scripts/hair-grammar/make-cell-cfg.py` porte la table des repères lus à la grille (œil proche, œil lointain, nez, bouche, menton, contour, sommet du crâne, enveloppe haute des cheveux) et en génère les configs. Unité = 2 × (menton − œil), origine = œil proche, sommet du crâne = menton − unité (convention de 01-04).
2. **Intrusions des rangées voisines** (rayures de chemise, trame, cols) : polygones `paper_polys` (enveloppe haute des cheveux lue à 6× de zoom), ajoutés aux DEUX scripts d'extraction (option sans effet si absente).
3. **Rôles** : polygones de visage (`face_boxes`, `face_polys`), polygone de nuque `bare_nape` (06, 07, 09, 10, 12) pour que les traits de la nuque ne soient pas pris pour des cheveux. Quelques petits crochets subsistent (06, 07, 09).
4. **Tons** : `tone_exclude_polys` (peau) + `tone_near_hair_px` (9 px) : les bandes de gris ne couvrent plus la peau en rectangles ; voir les limites au §4.
5. **Bornes propres au profil** : `calibrate-limits.ts` lit les profils extraits et écrit `cells/limits.json` (anatomie ± 0,03 H, épaisseur médiane ± 0,3 px, rapport × 0,8 / × 1,2, encre ± 0,03) ; elles sont embarquées dans chaque profil (`limits`, `styleLimits`, nouveau `isoLimits`). Ce sont des garde-fous contre une dérive de l'extracteur : la valeur centrale EST la mesure, ce n'est PAS une preuve de ressemblance. Cycle : extraire → calibrer → regénérer → ré-extraire.
6. **Schéma** : `RibbonProfile.isoLimits` (borne d'encre par profil, lue par `iso-verify.ts`) généralise ce que 04 faisait dans son test (voir `HAIR-REPR-CELL04.md`). La cellule 04 a reçu la sienne ([0,2 ; 0,32]).
7. **Fidélité** : `repr/verify.ts` ne compte plus comme « dégradé propre » un ruban en boucle (ref-05, bouts confondus) : `hasOwnGradient`.

## 3. Résultats mesurés
- `verifyRepresentation` (géométrie, anatomie, style, fidélité) vert sur les 7 ; `silhouette_iou` ≥ 0,999 ; `verifyIso` trois couches vert ; cheveux dans les zones protégées ≤ 0,05 ; empreinte du profil inchangée par la restitution.
- Restitution dans `renderHair` au lacet ajusté (`data-repr`), repli procédural à +15° et de face (test).
- Le lacet ajusté tombe à ≈ 0,001 H d'écart pour toutes les graines essayées (321, 7, 42, 1000).
- Constat honnête : la restitution d'encre fidèle est plus belle que le peintre procédural du moteur ; les nouvelles coiffures passent donc par la voie fidèle (ci-dessus) et pas par de nouvelles familles procédurales (voir le reste à faire).

## 4. Défauts connus (non masqués)
- **Taches de ton à bord plat** : en portée `hair`, les bandes de gris sont coupées net au bord du polygone de peau (haut à `ey − 18 px`) ; visibles sur le front de 09 (et 05-07 plus discrètement) dans `02-moteur-principal-...png`. Essai : `tone_near_hair_px = 3` (09) les réduit mais retire aussi des gris intérieurs aux mèches, donc la fidélité ; NON retenu.
- **Proportions de tête** : le nez du moteur est plus haut que celui des références (pointe à ≈ 0,09 U sous les yeux contre 0,19-0,22 U) ; une frange mesurée pour le nez de la référence recouvre donc le nez du moteur (01, 05, 10 graine 321). Une similitude ne peut pas le corriger (voir `HAIR-RENDER-VERIFY.md`).
- Bouts de mèches coupés au bord inférieur de la cellule d'extraction (04, 12 : bord rectiligne long mesuré).
- Régénération de `tousled` ≠ profil committé : écart PRÉEXISTANT (vérifié : l'ancien extracteur reproduit 04 à l'octet, nouveau = ancien hors `isoLimits` et ordre des clés ; le profil 02 committé diffère déjà avec l'ancien extracteur).

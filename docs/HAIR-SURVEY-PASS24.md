# Relevé des références `references/hair` (passe 24)

Planches : `artefacts/hair-survey-pass24/sheet-01..06.png` ; données : `artefacts/hair-survey-pass24/data/survey.json` (67 lignes : id, vue, recadrage, visage, cheveux, famille, statut, note, provenance).
**Provenance : lu à l'œil sur planche (observé, non mesuré).** Aucune valeur de ce relevé n'est un descripteur ; il sert à choisir les prochaines extractions.

## Légende
Vue : F face (28), 3Q trois-quarts (28), P profil (3), M planche multi-vues (2), X autre (6). Recadrage : T tête coupée, B bas coupé, S côté coupé. Visage : oui 51, partiel 14, non 2.
Statut (déduit des notes) : **R** déjà extraite en profil `ref-hNN` (9) · **C** candidate propre (28) · **M** marginale : bruit, éclairage coloré, mèches volantes (13) · **U** inutilisable : tête < 40 px, gros plan (14) · **S** planche multi-vues, seule source de plusieurs poses (3).

## Familles vues (colonne `family`)
long-lisse 11 · chignon 6 · carré 5 · puff 5 (08, 13, 14, 16, 18) · ébouriffé 5 · chignons-jumeaux 4 (04, 15, 47, 52) · tresses 4 (09, 33, 41, 42) · long-ondulé 3 · pixie 3 · bouclé-long 2 · shag 2 · non classées 12.

## Conséquences pour les familles
- **Couronne bouclée** : 3 références (14, 08, 16) ; 13 (recadrée) et 18 (têtes ≈ 150 px) sont les seules autres « puff » : insuffisant pour un leave-one-out.
- **Touffes jumelles** : h43 seule ; 55 = twists longs (autre famille) ; aucune autre `puff` double dans le relevé.
- **Plaquée en arrière** (03) : classée « bouclé-long », retombée sous le menton ; aucune famille bouclée générée ne descend.
- **Longue tresse** (h09) : 4 références « tresses » (09, 33, 41, 42) dont 41 déjà extraite : candidate la plus riche pour la prochaine famille.
- **Chignons jumeaux** (04, 15, 47, 52) : 4 références, dont 04 extraite : candidate à un générateur (autre topologie que les touffes jumelles : chignons serrés).

## Ce qui n'est pas fait
Les 28 « C » ne sont pas extraites ; aucune mesure pixel de ce relevé ; les 14 « U » et 13 « M » ne sont pas évaluées une à une ; pas de fiche par image (seule la ligne de `survey.json`).

# artefacts/hair-descriptors-pass23 — passe 23 (docs/HAIR-DESCRIPTORS.md, docs/HAIR-FAMILY-GAPS.md)
Reproduction : `npx tsx scripts/hair-grammar/artefacts-pass23.ts [dossier contenant curly1.png]` (≈ 25 s) et `npx tsx scripts/hair-grammar/calibrate-tol.ts > data/tol-calibration.md`.
- `01-couronne-bouclee-tete-entiere.png` — six variations de la famille « couronne bouclée » (graines 1, 4, 7, 13, 14, 15 ; couleurs différentes) sur la **tête complète** du moteur, rendues par la même chaîne que les références. Graine 7 : après correction du raccord de mâchoire (avant : cale en biais).
- `02-masques-references-vs-generes.png` — masques d'encre dans le repère de tête (lignes rouges : sommet t = 0, menton t = 1, axe du visage). Rangée 1 : h14, h08, h16 (famille). Rangée 2 : h43 touffes jumelles, h04 chignons jumeaux, h09 chignon tressé (hors famille). Rangée 3 : graines 1, 2, 3 générées. Les trous pointillés des références sont les fentes entre rubans ; ceux des graines n'existent pas (masse pleine).
- `03-tentative-lames-abandonnee.png` — essai en lames de mèches (`CURLY_PUFF`, abandonné) : gribouillis, pas un volume bouclé.
- `data/descriptors.json` — vecteur complet (observé / déduit / inconnu, raison) pour h14, h08, h16 et trois graines.
- `data/validation.md` — graines de réserve dans la famille, refus des contre-exemples, aires d'encre.
- `data/gap-analysis.md` — famille de lames la plus proche de chaque référence.
- `data/tol-calibration.md` — tol / σ-graines par axe.
Limites : voir `docs/HAIR-DESCRIPTORS-REMAINING.md` (de face seulement, pas de reflets ni de teinte, trois références).

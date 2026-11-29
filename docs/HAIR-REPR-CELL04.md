# Cellule 04 — chignon bas, undercut, longue mèche latérale

Config : `scripts/hair-grammar/cells/04-undercut_bun.json` · profil : `src/hair-grammar/profiles/undercut_bun.ribbons.json` (≈ 137 Ko) · tests : `tests/hair-grammar-cell04.test.ts` · artefacts : `03-oeil-lointain-cellule04.png`, `05-hybride-meches.png`.
Extracteur : `analyze-cell.py` + `trace-bands.py` (inchangés dans leur sortie par défaut ; voir `HAIR-GRAMMAR-02.md`).

## Paramètres mesurés (planche, pixels)
Crop `[414,0,564,170]` · origine `[480,94]` · unité 109,5 px · ROI `[418,0,563,152]`.
Repères : `crown_y` 39,5 · `face_contour_x` 437 · `nose_tip_y` 117 · `mouth_y` 131 · `chin_y` 149.
Polygone de visage final : `[[447,106],[472,108],[500,104],[512,106],[564,106],[564,170],[443,170],[443,150],[444,132],[443,118]]`.
Zones `protect` : œil loin `441,86,455,103` · œil proche `464,82,498,104` · nez · bouche.

## Résultat
13 masses cheveux · 103 rubans cheveux · 8 tons · 8 bandes. Verdicts géométrie / anatomie / style : OK. Cheveux dans œil loin 0,012, œil proche 0, nez 0, bouche 0.
Bornes de test = comptes exacts mesurés (13 / 103), pas de fourchette lâche.

## Trois défauts rencontrés et corrigés
1. **Ruban de mâchoire classé « cheveux »** : le polygone de visage englobait mal le menton → polygone refait (deux itérations).
2. **Œil lointain fondu dans une masse pleine** (artefact 03, au centre) : l'encre de l'œil, connexe à la mèche, devenait une grosse masse. Nouvelle option GÉNÉRIQUE `solid_exclude_boxes` (liste de boîtes `[x0,y0,x1,y1]` en pixels de planche) : les solides y sont effacés, l'encre redevient de fins rubans `face` (artefact 03, à droite). Défaut = liste vide → sortie des autres cellules inchangée.
3. **Appendice cou / col** pris pour des cheveux : coupé par le polygone de visage.

## Borne d'encre propre au profil
L'encre de la réf. 04 est 0,254 de la surface ; la borne globale (0,2) la refusait. Elle n'a PAS été assouplie : le test fixe `[0,2 ; 0,32]` pour ce profil seulement, autour de la valeur de la référence.
Autre mesure : la réf. 02 donne 0,351 → même traitement à faire si on la contrôle (voir restes).

## Défaut non corrigé visible
Un petit trait gris foncé près de la mâchoire (cheveux ou ruban de cou ?) reste sur les rendus 04/06 ; non identifié avec certitude, voir `HAIR-REPR-REMAINING.md`.

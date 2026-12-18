# Passe 40 — bout coupé de la frange : ce qui a été fait

Branche `feat/hair-grammar`. Continue la passe 39 (`HAIR-PASS39*.md`). Mesure : `HAIR-PASS40-MEASURE.md` ; reste à faire : `HAIR-PASS40-REMAINING.md`. Preuves : `artefacts/hair-pass40/`. Tests : `tests/hair-pass40.test.ts`.

## Critique de la liste de la passe 39 (avant de coder)
- **« Rangée régulière de petites pointes »** : confirmée au pixel. Ce n'est pas un défaut de bruit mais de GÉOMÉTRIE : la mèche (`makeClump`) s'effile jusqu'à largeur 0, alors que la matière claire (`strand/material.ts`, bandes rentrées de 0,006 H) s'arrête là où la mèche fait moins de ~0,012 H. Il reste donc une pointe du fond sombre (la « dent rouge ») sous un bloc clair à bout carré : deux géométries qui finissent différemment. Un bout tronqué corrige les deux d'un coup.
- **Le plafond du vérificateur « pointe ≤ 15 % de la largeur » (`verify.ts`) interdisait précisément ce bout franc.** Il venait de mèches fines isolées, pas du bord de la frange (réf. 60 : bord coupé). Il ne vaut plus qu'hors coupe (`!p39.cut`) ; `verify40` le remplace (part de bouts francs, plafond d'un bloc carré).
- **Les « wisps » (mèches 8 % plus longues, déduites en passe 30)** : absents du bord de la 60. En coupe, 70 % sont retirés (`WISP_KEEP = 0,3`).
- **cv 0,4 contre ~0,9** : le chiffre ~0,9 vient de 9 fentes (IC90 [0,54 ; 1,17]) : on vise le bas de l'intervalle, pas 0,9.
- **« Beau » non mesuré, relu par moi seul** : toujours vrai ; ajout d'une couche de vérification en espace de descripteurs (ci-dessous), pas d'une mesure de beauté.

## Modèle
Un bloc `p39.cut` OPTIONNEL (`CutRough`) : `gapMed` (jour médian entre paquets, observé 0,014 H × 0,7-1,35), `gapSig` (étalement log-normal, déduit), `flat` (ondulation LENTE de la ligne de coupe, observé 0,007 H), `jit` (grain d'une mèche à l'autre, ≤ 0,005 H × 0,2-0,6). Tiré d'un flux de PRNG NEUF (`seed × 7919 + 4217`) APRÈS tous les tirages existants.
- `ClumpOpts.tipW` / `LockOpts.tipW` (`hime/clump.ts`, `strand/geometry.ts`) : largeur CONSERVÉE au bout (fraction de la largeur max). Absent = fuseau d'avant, identique.
- `sleek/cut.ts` (`cutRow`) : pour chaque paire de mèches voisines, un jour tiré (même paquet : léger recouvrement) ; la largeur du bout est ce qui reste du pas moins le jour (`tipW ∈ [0,3 ; 0,92]`) ; la queue est RECALCULÉE par la loi géométrique des fentes de la passe 39 inversée pour que la profondeur de fente tirée (queue lourde) soit tenue.
- `outline.ts` (`bangLocks`) : deux passes (plans par rangée, puis `makeLock`), mêmes tirages dans le même ordre ; ligne de coupe = onde lente + grain, remontée de `CUT_RAISE = 0,0064 H` (un bout franc descend là où l'effilé s'arrêtait plus haut ; sans cela le bord descendait de 0,0064 H en médiane et couvrait les sourcils).
- **Rejeu** : sans `cut`, 28 empreintes sha1 (sleek 1-14, carré 1-14, `tests/fixtures/hair-pass39-fingerprints.json`) identiques à la passe 39.

## Vérification (3 couches, `verify40.ts`, branchée dans `verifySleek`)
- **Géométrie** : plages `cut` ; aucun bout > 97 % (bloc carré).
- **Anatomie** : hauteur de frange (le bord garde la hauteur de passe 39, borne basse de `bangH` décalée de `CUT_RAISE`).
- **Style** : ≥ 60 % de mèches à bout franc ; pas plus de 30 % de mèches effilées ; part du bord en fente [3 ; 42 %] ; forme de fente w50/w10 [0,2 ; 0,97].
Balayage 100 graines × 2 familles : 2 % de remarques (reflet de calotte désaligné et hauteur de frange en limite : défauts connus).

## Résultat (60 graines, même méthode que sur la 60)
Voir `HAIR-PASS40-MEASURE.md`. Images : `artefacts/hair-pass40/`.

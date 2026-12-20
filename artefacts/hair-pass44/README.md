# Artefacts passe 44 (preuves visuelles)
- `planche-tetes-avant-apres.png` : 9 familles, têtes entières, avant (haut) / après (bas) de chaque paire.
- `planche-visage-sourcils-avant-apres.png` : gros plans du visage — frange devant sourcils / paupière.
- `planche-cou-avant-apres.png` : gros plans du cou — masse arrière derrière le cou (bob, wavybob, wavylong).
- `avant/`, `apres/` : toutes les images sources (têtes, visages, cous ; graines 1 et 2). `apres/rapport-profondeur.md` : sorties de `checkHairDepth`.
Régénérer : `npx tsx scripts/hair-grammar/artefacts-pass44.ts <dossier> [report=1]` (avant = lancé avec les changements de la passe retirés).
README artefacts: rendus faits sur la base de la passe 43 (avant/après comparés à base identique).

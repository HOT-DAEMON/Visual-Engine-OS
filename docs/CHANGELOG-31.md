# CHANGELOG-31 — moteur de menton sculpté (feat/hair-grammar)

- feat : `chin.finish: 'veil' | 'sculpted'` (défaut `veil`, identique à l'octet près) ; anatomie en volumes `face/jaw/chin-forms.ts`, rendu `render/face/chin/`.
- feat : `asymmetry.chinShift` et déviation du contour par `jawShift` (`Outline.shift`) ; butée douce de la mâchoire ; profil (galoche, houppe, double menton).
- feat : fronce du mentonnier dessinée (`chinBoss` était calculé sans être rendu) ; double menton en pli.
- verif : `verify/chin.ts` (géométrie, anatomie, style) et `verify/chin-pixels.ts` (volume lisible, réglages visibles) ; banc `chin-sculpt-fuzz.ts`.
- tests : `tests/chin-sculpted.test.ts`. Docs : `CHIN-ENGINE.md` (+ `-VERIFY`, `-REMAINING`). Artefacts : `artefacts/chin-sculpt/`.
- feat : diversité ACTIVE PAR DÉFAUT dans `generateRandomFace` (`generation/face-diversity.ts`) : présences tirées, cinq types de visage, `diversity: null` pour les anciens visages. **Change les visages par défaut.** Doc : `FACE-DIVERSITY.md`.

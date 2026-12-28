# Passe 53 — peinture d'iris, variantes, familles dans le pipeline, yeux fermés

## Ce qui a été fait
- **Mesure de fidélité** : `scripts/eye-refs/iris_polar.py` déroule chaque iris (référence et moteur) en coordonnées polaires ; `scripts/eye-iris-fidelity.ts` rend chaque famille isolée. Références mesurées : `references/eyes/measures-iris-polar.json`.
- **Atomes communs** (aucun moteur par référence) : `iris.chroma` (fond peint haut / bas, étalonné par `calibrate_chroma.py`), `detail.filaments` (mèches, barbes, volutes), `detail.grain`, `detail.ornaments` (formes posées sur une trajectoire, `schema/eye-ornament.ts`), perles `shape: wedge`, bordure et contour discontinu des perles et rosaces.
- **Familles retravaillées** : 21 sur 26. Les réfs 41 et 44 ont été reconstruites (aiguille, pupille en fuseau, couronne de tirets ; éclat cerné, trame de losanges, guirlande, limbe violet, bouquet de lumière).
- **Familles « photo 2 » (04, 07, 08a, 10a, 10b) non retouchées** : un essai dégradait les mesures calibrées des passes 11 à 42 (part sombre, luminance, étoiles).
- **Variantes** (`generation/eye-iris-variation.ts`) : la variante 0 est fidèle à la référence ; les autres combinent 3 à 6 des 13 axes (nombre, taille, trajectoire, inclinaison, orientation, teinte, saturation, brillance, intensité, irrégularité, bordure, continuité, motifs ajoutés). La pupille n'est jamais touchée.
- **Pipeline de visage** : famille sur 40 % des graines (`eyeIris`), variante tirée (`eyeIrisVariation`, un quart fidèle). `eyeIris: null` rend les visages d'avant la passe 53.
- **Yeux fermés** (`lids.closed`, option `eyeClosed` : `rest`, `smile`, `tight`, `wink`) : cils, liner, aile ou encre tracée de l'œil sont retournés sur une ligne de fermeture déduite de sa forme (`geometry/eye/closed.ts`).
- **Têtes en rotation** : fond, grain, ornements et encre des yeux fermés.
- **Vérification** : `verify/eye-iris-paint.ts`, `verify/eye-closed.ts` (géométrie, anatomie, style).

## Preuves
- `artefacts/eyes-pass53/` (`scripts/artefacts-eyes-pass53.ts`) : têtes entières, yeux ouverts / fermés, variantes, iris face aux références.
- `tests/eye-pass53.test.ts`, `tests/eye-pass53-variation.test.ts` : chaque paramètre et chaque axe change des pixels. Audit des orphelins (`eye-pass20-audit`) : 0.

## Mesures (dernière comparaison complète)
ΔE 2000 moyen des 26 familles contre leur référence : 12,65 (16,5 avant la passe). Richesse de texture médiane : 1,08 × la référence. C'est une mesure de couleur et de grain, pas de dessin : elle ne remplace pas l'œil.

## Échecs connus, présents aussi sur la base
`chin-continuity` (800 visages) et l'empreinte `first-eye` de `engine.test.ts`.

## Non fait
Voir `EYES-REMAINING.md`, § passe 53.

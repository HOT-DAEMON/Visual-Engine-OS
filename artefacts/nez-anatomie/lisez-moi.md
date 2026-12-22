# Preuves visuelles : charpente anatomique du nez (22 déc. 2026)

Doc : `docs/NOSE-ANATOMY.md`. Code : `src/head-turntable/nose-volume/anatomy.ts`, `verify-anatomy.ts`, `sdf.ts`. Tous les rendus : nez volumétrique, graine 102.

| Fichier | Ce qu'il montre |
|---|---|
| `argile-avant.png` / `argile-apres.png` | géométrie seule (`scripts/nose-volume/argile.ts`), 3 familles (droit, charnu, aquilin) × 5 angles (face, 35°, 70°, dessous 45°, 3/4 dessous 30°). C'est ici que le puits pointe–aile, la marche et le rebord en câble se voient |
| `gros-plan-avant.png` / `gros-plan-apres.png` | rendu stylisé (cel, lumière à droite), mêmes familles, face / 35° / profil / dessous 40° |
| `tete-avant.png` / `tete-apres.png` | têtes entières, mêmes familles et angles. L'écart y est quasi invisible : le nez est petit |
| `leviers-1.png`, `leviers-2.png` | chaque nouveau levier à son extrême bas, au défaut, à son extrême haut (argile). Une ligne par levier, dans l'ordre : skinRegions.dorsum / tip / alae, fat.supratip, fat.alarLobule, septalDorsum ; puis domeSkew, lateralCrus.width / cephalic / asymmetry, columella.relief / crura |
| `leviers.txt` | part de pixels différents entre les extrêmes de chaque levier |
| `regles-avant.txt` / `regles-apres.txt` | les trois règles de charpente sur 14 familles, avant et après |
| `campagne.txt` | ce qui a réellement été joué (familles, graines, réglages) et les marges minces |

## Lecture honnête
- **Net** : à 35° et 70° (argile) la pointe et l'aile ne sont plus séparées par un puits ; la marche horizontale en travers du lobule a disparu ; le rebord n'a plus d'ailette.
- **Modeste** : en rendu stylisé, le gain se lit à 35° ; de face une ligne sombre sépare encore le lobule de la masse alaire ; de profil et de dessous l'aplat d'ombre noie le travail de columelle.
- **Discret** : septum dorsal, largeur du crus, `crura` (1,5 à 1,9 % de pixels) ; `cephalic` à −1 ≈ à 0.
- **Défaut du script** : dans `argile-*.png`, les narines restent claires (assombrissement de cavité inefficace).
- **Non fait ici** : peaux foncées, styles `soft` et `cel3`, éclats de ton résolus (voir `NOSE-VOLUME-REMAINING.md`).

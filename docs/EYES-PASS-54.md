# Passe 54 — iris des références restantes, juge des variantes, vérification artistique

## 1. Ce qui est fait
- **20 familles d'iris**, une par référence restée sans famille : 11, 18, 19, 20, 21, 22, 23a, 23b, 24, 25, 26, 27, 28, 29, 31, 32, 35, 39, 42 pluie, 42 neige. Registre : 26 → 46.
  Données dans `eye-iris-families-photo5.ts`, recettes dans `eye-iris-recipes54a.ts` / `54b.ts`. Aucun moteur nouveau : atomes existants, une seule forme ajoutée (ornement `moon`, vraie lune à deux cornes).
- **Mesure** : `scripts/eye-refs/extract_iris_photo5.py` (réutilise `measure()`) → `references/eyes/measures-iris-photo5.json`. Fonds peints étalonnés (`calibrate_chroma.py` accepte désormais une liste de familles et borne le résultat).
- **Juge des variantes** (`eye-iris-judge.ts`) : la charge (`geometry/eye/iris-load.ts`) est bornée à 1,35 × la famille + 0,12, centre dégagé, teintes limitées.
- **Détails fins** sur 04, 07, 08a et 10a (`PHOTO2_FINE54`). Rien sur 10b : tout grain ajouté faussait la mesure de ses étoiles.
- **Pipeline** : les 20 familles entrent dans le tirage par défaut (40 % des graines) et dans le mode `rich` (troisième flux, `IRIS54_SHARE` = 0,2).
- **Têtes en rotation** : mèches et emblème peints (`head-3d-eye-strokes.ts`, mêmes fonctions de rendu que la face).
- **Vérification** `eye-iris-art54.ts` (géométrie, anatomie, style), appelée par `verifyEye`.

## 2. Preuves (`artefacts/eyes-pass54/`)
`00-iris-photo5-superposition`, `iris-vs-references`, `tetes-familles-1/2`, `tetes-tirage-par-defaut`, `juge-avant-apres`, `rotation-meches-embleme`. Script : `scripts/artefacts-eyes-pass54.ts`.

## 3. Mesures
- Écart de couleur moyen des 20 familles : ΔE 13,48. Les plus éloignées : `gold-gem`, `rain-ring`, `koi-flame`, `kaleido-star` (≈ 19 à 20).

## 4. Effet sur l'existant
- Certaines graines changent d'iris (les nouvelles familles participent au tirage).
- Tests ajustés : passe 46 (40 graines, réponse `fixed` ignorée), passe 50 (le flux photo 5 est autorisé), passe 53 (46 familles, `snow-dots` sans fond peint).
- Échecs antérieurs à la passe, inchangés : `eye-pass38`, `eye-pass39`, `eye-pass46` (`pupil-effective-in-iris`), `engine.test.ts` (`first-eye`).

## 5. Reste à faire
Voir `EYES-REMAINING.md`, section « Passe 54 ».

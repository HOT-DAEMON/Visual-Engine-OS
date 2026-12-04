# Passe 20 — deux nouvelles familles de coiffures extraites de références de face

Suite de `HAIR-PASS18.md` (recette d'extraction de face) et de `HAIR-EXTRACTION-REMAINING.md` (« nouvelles familles : non faites »). Méthode : `HAIR-EXTRACTION-METHOD.md`
(protocole `TODO-HAIR-REFERENCE-EXTRACTION.md`). Ce qui n'est pas fait : `HAIR-PASS20-REMAINING.md`.

## Ce qui est livré

| Id du registre | Source | Famille | Rubans cheveux / masses cheveux | Tons |
|---|---|---|---|---|
| `ref-h43-curly_twin_puffs` | `references/hair/43.jpg` (563 × 748) | deux touffes de boucles serrées jumelles, raie centrale tressée, mèches bouclées pendantes | 289 / 44 | 5 |
| `ref-h06-voluminous_flip_bob` | `references/hair/06.jpg` (626 × 626) | carré bouclé dégradé, raie latérale, frange balayée, bouts retroussés vers l'extérieur | 111 / 18 | 5 |

Ces deux familles n'existaient pas : le registre avait des chignons (04, 08, 09), un afro (14), un puff haut (08 de face), mais ni touffes jumelles ni carré retroussé.
Le registre compte désormais 16 représentations fidèles (`ensureBuiltinRepresentations`, inventaire dans `HAIR-REPR-INIT.md`).

## Méthode appliquée (protocole du TODO)

1. **Inventaire avant de coder** : rien de ce qui est utilisé n'a été réécrit. Réutilisés tels quels : `make-ref-cfg.py`, `analyze-cell.py`, `trace-bands.py`, `render-profile.ts`,
   `faithfulRepresentation`, `verifyRestitution`, `fitYaw`. Ajoutés seulement : deux lignes de table, `jaw-ring.py`, un cadrage de rendu, deux entrées de calibration.
2. **Mesure sur les pixels** (et non à l'œil), luminance 0-255 : 06 fond 238, peau de la joue 215, cheveux 14-79 dans l'ombre et 62-126 dans les reflets ; 43 fond 252 (blanc uni), peau 112,
   cheveux 17-80 au centre et 32-217 dans la touffe gauche (les reflets des boucles montent haut). Étendue réelle du non-papier : 06 x 35-588, y 12-489 (la coiffure touche presque le bas de l'image,
   d'où `cut_y` 480) ; 43 x 75-483, y 1-299 (le sommet des touffes est coupé par le bord haut). Ces mesures ont fixé `hair_mask_paper_t` (243 pour 43, 228 pour 06), le recadrage et les niveaux de ton.
3. **Repères du visage** (iris, nez, bouche, menton, contour) lus sur des zooms quadrillés à 10 px. Limite : lecture visuelle sur grille, précision ≈ ± 5 px d'origine, soit ≈ ± 0,014 unité de profil.
   Aucun détecteur automatique n'a été ajouté (les visages stylisés les mettent en échec ; voir `HAIR-PASS18.md`).
4. **Extraction** : rubans fins + masses pleines + bandes iso-ton (5 niveaux) par `analyze-cell.py` puis `trace-bands.py`, profils `src/hair-grammar/profiles/{curly_twin_puffs,flip_bob}.ribbons.json`.
5. **Restitution** sur la tête du moteur à lacet 0° (`fitYaw`), puis couche de vérification.

## Corrections faites pendant le travail (erreurs trouvées par le contrôle visuel)

- 06 : le premier recadrage coupait le sommet de la coiffure (`crop` à y = 15 alors que les cheveux commencent à y = 12 de l'image d'origine, soit ≈ 4 px réduits) et rognait les côtés ; recadrage élargi (`crop` [10, 0, 616, 505]), `roi` idem.
- 06 : un lisère clair de fond gris entourait la silhouette (premier seuil de ton à 236, au-dessus du fond) ; seuil ramené à 228, `cut_y` à 480 (sous la dernière mèche, au-dessus du col du pull).
- 43 : des résidus noirs de la capuche restaient sous la mâchoire ; `cut_y` ramené à 289.
- 43 : `jawBacking` **retiré** après contrôle visuel : la référence montre du papier blanc à côté des joues, un fond sombre sous le visage du moteur aurait été faux. 06 le garde (cheveux sombres derrière le visage dans la référence).
- Outil : cadrage `xlarge` ajouté à `render-head.ts` (toile 1000 × 1000, tête réduite à 0,62) car les touffes de 43 valent 2,6 × la largeur de tête et étaient rognées au cadrage `large`.

## Couche de vérification (géométrie, anatomie, style)

`verifyRestitution` (inchangé, `HAIR-RENDER-VERIFY.md`) sur 2 références × 4 graines (321, 7, 42, 1000), couche `bands` : **8 / 8 restituées, zéro échec** sur les trois couches.
Écarts de contour : 43 de −0,040 à +0,015 ; 06 de −0,028 à +0,027 (tolérance 0,08). Rapport : `artefacts/hair-engine-pass20/verification-GAS.txt` ; script : `scripts/hair-grammar/verify-pass20.ts`.

**Réserve honnête.** Les bornes de vérification des deux profils (`limits`, `styleLimits`, `isoLimits`) sont calibrées sur LEUR PROPRE extraction (`calibrate-limits.ts`, ± 0,03 H pour l'anatomie).
Elles détectent une dérive de l'extracteur ou du profil ; elles ne prouvent pas la ressemblance. La ressemblance se juge sur les planches d'`artefacts/hair-engine-pass20/`.

## Tests

- `tests/hair-refs-front.test.ts` : étendu à 43 et 06 (enregistrement, provenance, inventaire, plage de rubans, lacet 0°, 4 graines, rendu principal) — 24 tests passent.
- `tests/hair-structure-build.test.ts` : compte de profils fidèles passé de 14 à 16 ; les 34 contrôles de structure passent, y compris pour 43 et 06.
- Cinq autres fichiers qui lisent le registre (`hair-render-verify`, `hair-repr-init`, `hair-repr-hybrid-masses`, `hair-board-rows23`, `hair-refs-h09`) : passent. Au total 229 tests dans ces six fichiers, tous verts après correction du compte de profils.
- **Non fait** : la suite complète du dépôt (le sous-ensemble hair dépasse déjà 10 min, `HAIR-PERF-PASS19.md`). Un échec hors périmètre est déjà connu sur HEAD (`engine.test.ts`, empreinte de first-eye).

## Recette pour ajouter une référence de face (vérifiée sur 43 et 06)

1. Choisir une image : fond uni, visage de face, **menton visible**, coiffure lisible (voir les refus dans `HAIR-PASS20-REMAINING.md`).
2. Mesurer luminances et étendue réelle du non-papier ; lire les repères sur un zoom quadrillé.
3. Ajouter une entrée à `scripts/hair-grammar/ref-table-frontal.py` ; `make-ref-cfg.py --only <id> --overlay <dossier>` et contrôler le polygone sur l'overlay.
4. `analyze-cell.py` puis `trace-bands.py` ; regarder `extraction-masks.png` (un bloc ou un lisère parasite = seuil ou recadrage faux).
5. `calibrate-limits.ts` (ajouter la cellule), regénérer, ré-extraire ; `jaw-ring.py <id>` si le fond derrière le visage est sombre dans la référence.
6. Enregistrer dans `src/hair-grammar/repr/builtin-refs-front.ts`, étendre `tests/hair-refs-front.test.ts` et le compte de `tests/hair-structure-build.test.ts`.

## Artefacts

`artefacts/hair-engine-pass20/` : une planche par coiffure (référence | extraction seule | tête entière du moteur, graines 321, 7, 42), les rendus unitaires (`render/`, `profile/`) et `verification-GAS.txt`.

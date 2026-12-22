# Passe 48 — Reste à faire, par composant

## Forme (`sweep/guides.ts`, `back.ts`)
- Front : diagonale plus franche, nappe qui couvre davantage un côté, comme la référence.
- Flancs gauche et droit encore proches en largeur ; bas de la masse arrière à rythmer davantage.
- Longueur jusqu'au bassin : attend un buste (épaules, torse, bras) pour que les cheveux aient quoi longer.
- Intervalles fins entre mèches libres et pointes : voulus, mais certains peuvent se lire comme des fentes.

## Peinture (`sweep/paint.ts`)
- Trop de demi-teintes (21 % contre 9 %) : passer à des aplats à bords francs sur les flancs.
- Lumière (42 % contre 55 %) et reflet (3,3 % contre 7 %) en retrait.
- Axes de dégradé à orienter selon la nappe (u) et non dans le plan.

## Nappe (`sheet/surface.ts`)
- 2D : ni épaisseur, ni torsion, ni face arrière. Une nappe 3D est la condition du profil et du dos.
- Utilisée par la seule famille `sweep` : `bob`, `wavybob`, `wavylong`, `sleek`, `hime`, `puff`, `twin`, `braid`, `buns` ne sont PAS migrées.
- Aucune racine ni champ de direction : la raie n'est pas une vraie frontière d'implantation.

## Palette (`repr/palette-lacquer.ts`)
- Calée sur UNE image ; noir et bleu jugés à l'œil. Ombres et reflets non réglables séparément.

## Vérification
- Silhouette, raie et occlusion non mesurées contre la référence (il faut une annotation manuelle).
- Les seuils sont des garde-fous ; aucune relecture artistique indépendante.
- Tests liés aux cheveux (132 fichiers) : 3 306 réussis, 1 échec attendu, 1 échec HORS PASSE : `hair-sleek.test.ts` lit
  `artefacts/hair-pass30/measure/ref60.json`, supprimé sur la branche (commit `22bca5f`). À restaurer, ou déplacer dans `references/`.
- La suite entière du dépôt (376 fichiers) n'a pas été menée à son terme sur cette machine à 2 cœurs.

## Pose et mouvement
- Face seulement. Rotation de tête, caméra, vent, gravité calculée, collisions : non faits.

## Intégration (hors famille)
- `renderHair` procédural ne propose pas les familles générées.
- Le module visage tire sourcils (roses, gris) et pattes indépendamment de la coiffure ; retouchés dans les ARTEFACTS seulement.
- Aucun buste : le cou finit à plat au milieu des cheveux.
- `repr/restitute.ts` dépassait déjà 200 lignes (231, maintenant 232) : à découper dans une passe dédiée.

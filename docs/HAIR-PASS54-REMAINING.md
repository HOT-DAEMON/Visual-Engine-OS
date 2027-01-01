# Passe 54 — Reste à faire, par composant

## Raccordement
- La chaîne `face` (`render/face/hair-reference.ts`) n'utilise pas `runtime` : la dynamique n'existe que sur le
  mannequin (`renderSweep`). Même manque qu'en passe 53.
- Seule la famille `gen:sweep` a un rendu artistique. Verlet et volume passent par le même solveur et la même
  caméra, mais ne sont montrés qu'en fils de contrôle.
- L'ancien moteur Verlet (`face/hair/sim`) et son paramètre `sim.wind` (horizontal) sont inchangés : ils
  fabriquent une forme initiale. Le vent 3D vit dans `runtime`.

## Vent
- Pas de sillage derrière la tête, pas d'obstacle épaules ni décor.
- La rafale et la turbulence n'agissent que sur les fils : pas de battement fin à l'intérieur d'une nappe.
- Vent frontal et arrière se voient peu de face (mouvement en profondeur) ; ils se lisent de trois-quarts et de
  profil.

## Dynamique
- 14 guides seulement : pas de mèche qui se détache seule, pas de cheveux volants.
- Pas de collision entre mèches ni avec les épaules (les pointes traversent le vêtement du mannequin).
- Sauts de pose de 90° en 1/24 s (2160°/s) : la collision l'emporte parfois sur la longueur (jusqu'à environ
  0,11 H d'étirement sur de rares pointes, moins de 0,2 % des segments).
- Fils rigides tête retournée dès la première image : un écart infime est ajouté pour sortir de l'équilibre
  instable.
- Fils rigides courts (volume) : la raideur de racine domine, ils bougent peu ; à 180° les chaînes Verlet se
  plissent au lieu de retomber franchement.
- Raideurs et traînée choisies à l'œil : non calées sur une mesure de cheveux réels, non réglables par coiffure.

## Rendu
- Un trait de silhouette léger apparaît dès que la chevelure bouge.
- Vent ascendant vu de profil : petit jour possible au milieu de la masse.
- Roulis 120° : la retombée se resserre en ruban ; tête retournée : masse en « cape ». Défauts de la passe 53
  (`HAIR-PASS53-REMAINING.md`), la dynamique ne les corrige pas.
- Coût : simulation 10 à 23 ms par image ; le dessin tourné ou déformé coûte environ 1,3 s par image (coût de la
  passe 53). Rendu hors temps réel.

## Vérification
- Les tests mesurent directions, longueurs, retour au repos et repères, pas la beauté : elle se juge sur les
  planches et les animations.
- Suite complète non rejouée d'un seul tenant. Deux échecs antérieurs connus (`HAIR-PASS53-REMAINING.md`).

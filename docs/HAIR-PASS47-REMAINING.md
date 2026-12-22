# Passe 47 — Reste à faire, par composant

## Mesure (`sweep/spec.ts`)
- Aucune valeur n'est mesurée sur pixels : une seule image (05), vue de trois-quarts, lue à l'œil et transposée de face. Les plages et les seuils de `verify.ts` sont DÉDUITS.

## Forme (`sweep/shape.ts`)
- La grande nappe frontale en diagonale de la 05 reste timide : la lisière est plus horizontale et le front plus symétrique que sur la référence.
- Les longueurs de la 05 (jusqu'au bassin, épaules, passage devant / derrière le bras) ne sont pas faites : pas de torse dans la scène.
- Oreille dégagée : ajustée à l'œil, non calée sur la position réelle de l'oreille du moteur ; sur certains visages une nappe la recouvre en partie.
- Fond de nuque : lobes encore répétitifs, peu de modelé.
- Pointes du bas : petits crochets à liseré visibles près des creux.

## Rendu (`sweep/profile.ts`)
- Cheveux plus ternes et moins contrastés que la référence (rampe de la palette commune).
- Contours et séparations à épaisseur plus uniforme qu'un vrai trait d'illustration ; pas de grain de fibres.
- Le fond de nuque ne suit pas le dégradé racine → pointe d'un visage qui en porte un (vu sur le visage 900).
- Blond : la sous-couche tire vers le rose brun.

## Pose et mouvement
- Vérifié de face seulement (lacet ajusté par `fitYaw`) ; rotation de tête, profil, dos et vent non faits.

## Intégration
- Famille générée seulement : `renderHair` procédural ne la propose pas (même limite que les autres familles générées).

## Hors périmètre de cette passe
- Les mèches en bandes de `bob`, `wavybob`, `wavylong`, `sleek` ne sont PAS corrigées. Piste : leur appliquer les lentilles et pointes de `sweep/curves.ts`, famille par famille, avec leurs tests d'empreinte.
- Aucune relecture artistique indépendante : la beauté reste un jugement à l'œil.

> Suite : `HAIR-PASS48.md`, `HAIR-PASS48-REMAINING.md`.

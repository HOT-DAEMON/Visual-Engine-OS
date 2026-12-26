# Nez volumétrique : transitions de la base (priorité 2)

Opt-in `nose.volume`. Code : `src/head-turntable/nose-volume/` (`sdf.ts`, `sulcus.ts`, `paint.ts`).
Voir aussi `NOSE-ALAR-SULCUS.md` (sillon) et `NOSE-RELATIONS.md`.

## Défaut constaté (rendu argile, forme seule)

En profil, l'aile ne se lisait pas : bourrelets horizontaux parallèles entre la pointe et la joue.
Cause principale : le pli alaire était calé sur la demi-profondeur de l'ellipsoïde qui porte la narine,
donc collé à la joue, loin de la pointe.

## Ce qui a changé

- **Cadre de profil du pli** (`anchors.folds`) : centre à 0,26 et demi-longueur à 0,42 de la projection.
  Couronne de l'aile, paroi prolongée, sillon et trait dessiné le suivent tous.
- **Lobule bombé** : déplacement borné à l'intérieur du contour fermé par le sillon (`ALAR_BULGE`).
- **Paroi minimale** : le creux s'efface près d'une cavité ; il perçait le toit de la narine.

Les valeurs sont des choix artistiques calés sur les rendus, non mesurés sur des sujets.

## Essayé puis retiré

- Congé élargi massif de base ↔ pointe, cartilage latéral en retrait, rebord affiné : effet visuel
  inférieur à 0,5 % des pixels, et le congé faisait échouer des tests.
- Ailes allongées d'avant en arrière : débordement du contour de joue à 30° sur des cas extrêmes.
- Cadre 0,30 / 0,32 : le bras arrière du sillon traversait le milieu de l'aile (courbure négative).

## Validation

**Incomplète.** Aucune suite n'a été menée au bout depuis le passage au cadre 0,26 / 0,42.
Juste avant (0,30 / 0,32) passaient : `nose-volume` 28/28, `nose-anatomy` 20/20, `nose-relations` 9/9,
`nose-volume-rim-cap` 7/7, `nose-volume-cel` 6/6 ; `nose-volume-light` échouait sur la courbure.
Non lancés : `nose-volume-lights`, `-transition`, `-views`. Règles sur 14 familles : à rejouer.
Non contrôlés : rendus éclairés, tête entière, compatibilité `veil`.

## Restes

- Transition pointe–ailes : couture visible (`charnu` de face).
- Pli lobule–aile : à confirmer sur toutes les familles et en rotation.
- Pointe–columelle, columelle–septum : base plate vue de dessous, columelle à peine lisible.
- Dos du nez à arêtes dures (effet « poutre »).
- Coutures, recouvrements, contacts, occultations : non traités.
- Priorités 3, 4, 5 et couche de vérification géométrie / anatomie / style : non commencées.

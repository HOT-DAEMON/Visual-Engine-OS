# BODY-JUNCTIONS-23 — reste à faire

Voir `BODY-JUNCTIONS-23.md` (fait) et `artefacts/body-23/` (preuves). **Tout point de `BODY-JUNCTIONS-22-REMAINING.md` non repris ci-dessous reste ouvert tel quel.** Le point 2 de ce fichier (clavicules adultes de dos) est traité, voir limites ci-dessous.

## Clavicule de dos : limites
1. **Périmètre mesuré** : 180° sur les hôtes 3, 7, 11 sans correction et 1, 3, 7, 11 avec ; 135° et 225° sur l'hôte 7 seulement et pour `thin`, `obese`, `elderMale`, `elderFemale`. Autres archétypes adultes (`muscular`, `veryMuscular`, `adultMale`, `adultFemale`, `teen*`) à 135° et 225°, hôtes 1, 3, 11, 13 à ces lacets : non mesurés. `adultMale` et `muscular` sont à 0 px à 180° sans correction (hôtes 3 et 11).
2. **Résidu** : `elderMale` 16 px à 225° (côté gauche), `elderFemale` 3 px ; cause non cherchée (sous le seuil de 50 px).
3. **Profil à 90° et 270°** : non mesuré, la borne n'y est pas appliquée (cos = 0 > −0,2). 
4. **Seuil** : 50 px posé à 1400 px de haut, non recalibré à une autre résolution ; calibré sur des enfants à l'itération 21.
5. **Sans effet par défaut dans le corps** : les paramètres valent 0 dans `bodyVolumes` ; seule `backFigure` les active. Tout autre appelant qui rend le corps de dos doit passer `clavicleTipFit` et `clavicleSink` (ou utiliser `backFigure`).
6. **Un seul compromis visuel connu** : la clavicule enfoncée est moins en relief de dos (invisible dans les planches 01 et 02) ; aucune comparaison avec une photo de dos.
7. **Aucun critère de style** sur la clavicule : couche géométrique seulement (`clavicleExposure`).

## Défauts visibles résiduels (inchangés)
- Cheveux de l'hôte 3 à 180° (cheveux blancs en cellules, bas coupé à l'horizontale), cause non cherchée.
- Marche d'épaule de `baby` et `child` ; muscle du cou en îlot (`teenMale`, `adultFemale`, hôte 7) ; mâchoire, menton et lèvres féminins presque invisibles.

## Mesure et vérification (inchangé)
- Détecteur d'éclats du muscle du cou (`shoulderSpecks`) : dépendant de la teinte ; un détecteur indépendant reste à écrire.
- Teinte à 45° et 135° et de dos sur 13 archétypes, contrôle de l'hôte 3 à 90° : non revus.
- Couche d'anatomie nouvelle : aucune ; verdict unique géométrie + anatomie + style : inexistant.
- Référence « sans cheveux » rendue une seconde fois quand la nuque est cachée : ≈ +5 s par figure, non optimisé.
- Aucune comparaison avec une photo de dos ou une référence mesurée.

## Tests
- Échecs hérités, non traités : `body-13` (2) et `body-12` (1).
- Non relancés : `body-legs3d` (signalé en échec avant leurs modifs dans les notes d'itérations antérieures, non revérifié ici), la suite complète du dépôt (tests yeux, oreilles, etc.). Les tests listés dans `BODY-JUNCTIONS-23.md` ont été lancés.

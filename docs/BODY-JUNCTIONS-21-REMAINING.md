# BODY-JUNCTIONS-21 — reste à faire

Voir `BODY-JUNCTIONS-21.md` (fait) et `artefacts/body-21/` (preuves). **Tout point de `BODY-JUNCTIONS-20-REMAINING.md` non repris ci-dessous reste ouvert tel quel** (bloc de peau sous les cheveux de l'hôte 1, gradin à 150°, hôte 13 à 150°, nodule de 3 px, contour crénelé, seuil de nuque 150°, détection des cheveux par couleur, style limité au contour, archétypes non mesurés).

## Défauts visibles résiduels
1. **Femme de 70 ans, hôte 11, `elderFemale` à 180°** (planche 02, bas gauche) : cheveux blancs dessinés en bloc rectangulaire avec marches, sans contour, oreilles détachées. La femme de 30 ans (cheveux sombres) à 180° est correcte (planche 02) ; l'homme de 70 ans à 180° n'a pas été regardé. Cause non cherchée (piste : détection des cheveux / peau par couleur du masque de nuque, cheveux blancs sur peau claire).
2. **Corps plus pâle quand la nuque est cachée par les cheveux** (hôte 11, persona féminin à 180° : 188, 173, 144 contre 171, 142, 117 sans persona) : sans peau visible (< 100 px) la cible retombe sur la couleur de base de l'hôte, plus claire que la peau ombrée de la tête. Les 13 archétypes de l'hôte 3 à 180° sont dans ce cas (non concluants).
3. **Marche d'épaule de l'enfant** (planche 04) : le haut du bras est plus bas que la pente du trapèze ; non corrigée, c'est elle que mesure le critère de marche pour `baby` (9,1 %) et `child` (12,5 à 13,1 %), à 46–58 unités sous la coupe. La marche à la base du cou des enfants n'est pas chiffrée par ce critère.
4. **Fragments isolés restants, hôte 7** : `teenMale` (22 px) et `adultFemale` (59 px) : sterno-cléido-mastoïdien visible en îlot au flanc du cou (test « limite documentée »). Non corrigés.

## Persona (sexe, âge)
- Valeurs de canon artistique, **aucune référence mesurée** ; mâchoire, menton et lèvres féminins presque invisibles (planche 01) ; pas de rides (aucun paramètre de schéma) : l'âge se lit par cheveux, cou, bajoues.
- `sex: 'male'` ne change que par l'âge. Moins de 18 ans : seule la longueur du cou (`ageNeckScale`) ; pas de visage d'enfant.
- Vérifié à l'œil : têtes de face (hôtes 3, 11), corps sur l'hôte 11 (90°, 135°, 180°) seulement ; 3 hôtes en paramètres. Pas de balayage des 13 archétypes × hôtes féminins / âgés, pas de mesure de teinte avec persona.
- `persona` n'est consommé que par `generateRandomFace` et les scripts d'essai (pas de CLI, pas de schéma de scène).

## Teinte
- **135°** : hôte 3, 5 archétypes (enfants, ados) non concluants (nuque cachée) ; 9 sur 13 mesurés après correction. Seuil `NAPE_TARGET_FROM_DEG = 120` choisi sur ces mesures, non validé entre 100° et 120°. Mesure partiellement circulaire (fenêtres voisines de celle du réglage) ; le contrôle écarté est indépendant.
- **180°** : hôte 3 non concluant (13 sur 13) ; hôtes 11 et 42 concluants.
- **90°** : contrôle écarté de l'hôte 3 relu en Δab (≤ 2,97, marge 0,03 pour `adultFemale`) ; ΔL\* d'ombrage de −2,7 à −3,6 non plafonné. Hôte 11 : `elderMale` 2,92 et `teenMale` 2,91 au ras de 3.
- **45°** : non mesuré cette fois. Hôtes 1, 7, 13 : non mesurés. Aucune comparaison avec une photo.

## Col et marche
- La résolution déplace les cas limites de ≈ 0,6 point (`teenMale`, `teenFemale` hôte 7 basculent) : toute marge < 1 point est indécise. Mesuré à 2800 px sur l'hôte 7 seulement (`adultMale`, `baby`, `child`, `teenMale`, `teenFemale`, `obese`).
- Aucune référence mesurée contour cou → épaule (photo de dos) ; `baby` et `child` ne sont toujours pas validés au col.
- `clavicleTipChild` = 0,15 est une valeur d'essai (aucune anatomie de référence d'enfant) ; vérifiée de face sur un enfant, hôte 11, et de dos sur trois hôtes ; clavicule des ados et adultes d'autres hôtes minces non balayée. Le détecteur d'éclat n'est calibré que sur les hôtes 3, 7, 11 (aires 6 à 80 px).

## Tests et vérifications
- `body-12` : échec **préexistant** (début d'élargissement, 1,33 u > 1 u). Non relancés : `body-10, 11, 13, 15, 16, 17`, `body-back`, `body-pixel`, `body-profile`, `body-shoulder`, reste de la suite (≈ 240 fichiers).
- Couches de vérification : géométrie (marche, pincement, éclat) et style (teinte, contour) seulement ; **aucune couche d'anatomie nouvelle** ; les trois couches ne sont pas branchées en un seul verdict par rendu.
- Planches 01 à 05 faites à l'œil sur peu d'hôtes ; pas de régénération des artefacts des itérations 16 à 20.

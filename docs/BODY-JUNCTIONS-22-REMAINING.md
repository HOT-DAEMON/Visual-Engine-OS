# BODY-JUNCTIONS-22 — reste à faire

Voir `BODY-JUNCTIONS-22.md` (fait) et `artefacts/body-22/` (preuves). **Tout point de `BODY-JUNCTIONS-21-REMAINING.md` non repris ci-dessous reste ouvert tel quel.**

## Défauts visibles résiduels
1. **Cheveux de l'hôte 3 à 180°** (planche 01, ligne 2) : cheveux blancs en cellules, bas coupé à l'horizontale en rectangle plus large que le cou. Identique avant et après la correction (cause non cherchée : style de cheveux de l'hôte 3 ou masque de nuque).
2. **Bouts de clavicule visibles de dos, adultes** : `thin`, `obese`, `elderMale`, `elderFemale` (hôte 7 : 62 à 181 px). `clavicleTipAdult` 0,22 réduit (16 à 66 px) sans annuler ; défaut laissé à 0,38 pour ne pas changer les rendus. Cause non cherchée au-delà de la portée (profondeur z du bout de clavicule, épaisseur de la coque de l'épaule non vérifiées). Hôtes 3 et 11 non mesurés pour les adultes.
3. **Marche d'épaule de `baby` et `child`** : non touchée (critère mesuré à la jonction trapèze / bras).
4. **Muscle du cou en îlot** (`teenMale`, `adultFemale`, hôte 7) : non corrigé ; `shoulderSpecks` le signale encore (test « limite documentée »), mais ce détecteur d'images reste dépendant de la teinte (voir ci-dessous).
5. **Mâchoire, menton et lèvres féminins** presque invisibles sur les têtes : non touchés.

## Mesure et vérification
- `shoulderSpecks` / `speckChecks` (itération 21) : seuil de luminance 170, aveugle sur les peaux foncées, faux positifs sur les peaux pâles. Seul le cas des clavicules d'enfants passe au G-buffer. Un détecteur indépendant de la teinte pour le sterno-cléido-mastoïdien en îlot reste à écrire (essais seuil relatif et anneau sombre : inutilisables, voir doc 22 § 3).
- `clavicleExposure` : seuil 50 px posé à 1400 px de haut sur 3 hôtes (enfants) ; non calibré à d'autres résolutions, et **aucun archétype adulte n'est conforme** pour `thin`, `obese`, âgés (donc pas de critère adulte appliqué).
- **Couche d'anatomie nouvelle : aucune.** `body.geo.no-exposed-clavicle` est une couche géométrique ; le verdict unique géométrie + anatomie + style n'existe toujours pas (les trois ne sont pas réunies).
- Référence chauve : validée sur 2 hôtes (11 et 3) et pour un seul lacet de nuque ; 45°, 90° et 135° non refaits avec `napeSource: 'bald'` ; hôtes 1, 7, 13 non mesurés. La référence chauve ignore l'ombre portée des cheveux sur la nuque (non évaluée).
- La référence « chauve » est rendue une seconde fois à chaque nuque cachée : ≈ +5 s par figure (non optimisé).
- Aucune comparaison avec une photo de dos ou une référence mesurée.

## Cheveux et teinte
- `HEAD_SKIN_AB_TOL = 9` : seule la femme de 70 ans (hôte 11, blanc, 180°) montre l'effet ; autres couleurs de cheveux (blond, gris foncé, roux), autres lacets, hôtes 1, 7, 13 : non balayés. Cheveux clairs de teinte proche de la peau (blond platine) : non testés.
- Teinte : 45° (hôtes 3 et 11 en échec en itération 18), 135° et dos sur 13 archétypes, contrôle de l'hôte 3 à 90° : non revus.

## Col et tests
- `baby` / `child` : marche à l'arrière de la base du cou, non validée ; marge de l'hôte 7 (2800 px) non revue.
- `body-13` : 2 échecs hérités (cou-crayon, `baby` hôte 3) ; `body-12` > 300 s en une commande et `body-11` non menés à terme ; `body-10`, `body-back`, `body-pixel`, `body-profile`, `body-shoulder` et le reste de la suite non relancés.
- Empreintes `figure-layers` inchangées (aucune régénération).

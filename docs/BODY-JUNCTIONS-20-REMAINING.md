# BODY-JUNCTIONS-20 — reste à faire

Voir `BODY-JUNCTIONS-20.md` pour ce qui a été fait et `artefacts/body-20/` pour les preuves. Les points ci-dessous ne sont **pas** traités ou sont traités avec réserve.

## Défauts visibles résiduels (relevés sur les planches de `artefacts/body-20/`)

1. **Bloc de peau sous les cheveux de l'hôte 1 de dos** (planche 03) : un rectangle large comme le cou, de la couleur de la peau de la tête (plus brune que le cou), reste entre la base des cheveux et le haut du cou ; la mesure `head-cut` ne le voit pas (il repose sur le cou, donc n'est pas « exposé », 0,064 h). Piste : retirer aussi la peau de la colonne du cou sous la base des cheveux et monter le cou du corps, ou lisser le raccord comme pour les crânes nus.
2. **Gradin résiduel à 150°** à côté de l'oreille (planche 02, hôte 3, côté droit) : le masque de nuque laisse un petit palier de peau.
3. **Hôte 13 à 150° : 0,110 h**, au ras du seuil 0,125 : le raccord crâne / cou d'un crâne nu y est proche d'un bord horizontal.
4. **Nodule de 3 px** à l'emplacement de la pointe du contour à 90° (sous la tolérance du filtre) ; le filtre peut aussi retirer des mèches fines qui pendent sous la mâchoire (testé sur quelques coiffures seulement).
5. **Contour du corps** crénelé (dilatation raster à ≈ 3,6 px) ; il est actif par défaut pour tous les consommateurs de `backFigure` : les artefacts des itérations 16 à 19 n'ont pas été régénérés.
6. **Couleur** : l'ancien rendu à 135° est orangé, le nouveau non (le gain de couture dépend du mode de coupe) ; les valeurs de teinte de l'itération 19 n'ont pas été remesurées avec le contour de corps actif, sauf le test 19 (qui passe).

## Mesures limitées ou non concluantes

- **`head-cut`** : mesuré sur le corps `adultMale` et 11 hôtes, 3 lacets (90°, 150°, 180°) ; 45° et 135° seulement sur 3 hôtes (2, 11, 42), sorties brutes non conservées ; l'ancienne coupe n'est pas détectée dans 2 cas sur 14 (0,106 et 0,117 h) ; ne voit pas un bloc posé sur le cou.
- **Seuil de nuque 150°** : choisi sur la planche de transition de l'hôte 3, pas revalidé hôte par hôte ; la transition 140° à 160° n'est pas lissée (saut de masque à 150°).
- **Détection des cheveux par couleur** : cheveux de la couleur de la peau (blond très clair sur peau claire) non testés ; peau détectée à ΔE76 < 25 de la peau de l'hôte.
- **Style** : mesuré sur `adultMale` et `child` (hôte 3), 90° et 180° ; seuil 0,35 empirique ; une seule métrique (contour) : ni épaisseur du trait comparée entre couches, ni ombrage, ni palette.
- **Anatomie** : bandes empiriques sur 5 hôtes (cou) ; aucune référence externe vérifiée ; le rapport cou / tête de dos n'est mesuré que de dos.
- **Archétypes** : tête entière vérifiée à l'œil sur `child`, `adultFemale`, `elderMale` (planche 07) ; pas de mesure automatique sur les 13.
- **Face (0° à 20°)** : rendu vérifié à l'œil (planche 08), sans mesure ; la tête n'a plus de bloc de cou en dessous de 150°.

## Points de la liste de l'itération 19 non traités

- Teinte : contrôle de l'hôte 3 à 90° (3,29 à 4,35) ; matrices de dos et 135° sur 6 archétypes sur 13 ; hôte 42.
- Marche de `baby` / `child` à la base du cou (non chiffrée).
- Marge de 0,2 point (< 1 px) de l'hôte 7 sur le critère de marche du col de l'itération 14 : demande un rendu à `heightPx` 2800, non fait.
- Hôtes féminins ou âgés : le générateur n'a pas d'option de sexe ou d'âge.
- Couche de style : ne couvre que la teinte et le contour.

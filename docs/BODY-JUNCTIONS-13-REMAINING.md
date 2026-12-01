# Itération 13 — ce qui reste

Part de `BODY-JUNCTIONS-13.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-13/`.

## Mise à jour de l'itération 14 (`BODY-JUNCTIONS-14.md`)
- **Hôte à cou fin : cause localisée et corrigée** pour adultMale, thin, muscular, veryMuscular, elderMale (`torso.neckFlare`) ; teenMale, obese, baby, child, teenFemale restent en échec (voir `BODY-JUNCTIONS-14-REMAINING.md`). `it.fails` converti en `it`.
- **Négatif réel** : l'ancienne géométrie sur cou fin est maintenant reproductible par paramètre (`neckFlare = 0`).
- **`legs3d.sty.no-translucent-hole`** : sa cécité à une fissure est mesurée et un second contrôle (`legs3d.geo.silhouette-continuity`) la couvre ; la portée « sans bras » n'a toujours pas de négatif sur une main.
- **`figure-golden.json`** : comparé à l'état `3a0bcf4` (écarts forts 0,06–0,09 % des pixels, sur la pente des trapèzes).
- **Cou d'enfant** : mécanisme posé (`withAgeNeck`), facteurs non mesurés, non appliqué par défaut. **Vues face/profil/3-4 arrière** : constat seulement.
- Les autres éléments ci-dessous sont inchangés.

## Col
- **Hôte à cou fin (graine 7, 0,29–0,31 h) : la marche mesure 10–14 % (seuil 8,5 %)** et l'ancienne géométrie n'est pas meilleure sur cet hôte (baby, child identiques). Cause probable non démontrée : pente des clés `acr`/`yk` de `trunk.ts` à partir de la rangée `base`. Aucune correction tentée : les clés ont été calibrées sur ref-02/ref-04 (itération 05) ; toute modification doit être re-vérifiée contre ces références. Test enregistré : `it.fails` dans `tests/body-13.test.ts` (à convertir en `it` une fois corrigé).
- **Le critère de marche est mal normalisé et peu lié au visible** : il divise par la largeur du cou ; le cou-crayon × 0,6 et l'hôte 7 se distinguent à peine à l'œil (planche `03`). Une mesure « pic / pente locale » a été essayée et rejetée (bruit de quantification à 1 px). À faire : une référence mesurée de contour cou → épaule (photo de dos) pour fixer ce qu'est une marche visible, puis une mesure sous-pixel (rendu plus fin).
- **Seulement 5 hôtes et 4 archétypes** (13 archétypes seulement sur l'hôte 11). Vue de dos uniquement : pas de face, de profil ni de trois quarts arrière du col.
- **`veryMuscular` non discriminé par la marche** sur l'hôte 11 (7,2 % ancien et nouveau) ; marge des seuils 1,3 point (neuf), 0,9 point (ancien) sur l'hôte 11.
- **Négatif réel limité** : le cou-crayon fait échouer la marche (adultMale ≥ × 0,75, baby ≥ × 0,6), pas le pincement ; l'ancienne géométrie, elle, reste non reproductible par paramètre.
- **Cou d'enfant plus court** : non traité, côté moteur de cou (la longueur est celle de l'hôte, voir `BODY-JUNCTIONS-12.md` §1). Aucune référence mesurée de cou d'enfant dans le dépôt.
- Clé `yt` à 1,05 × la demi-largeur du cou : non balayée (1,15 et 1,0). Points clairs à l'acromion de `child` : non investigués.

## Deltoïde de `veryMuscular`
- **Cause localisée, pas corrigée** : ombre portée de la masse du deltoïde sur les pointes hautes de `biceps.long` (fente face) et `triceps.long` (fente dos), sorties de sous son bord. Décaler leur départ de +0,2 de l'humérus supprime les fentes de profil mais détache le biceps de face (planche `02b`) ; +0,1 laisse la moitié de l'ombre.
- **Pistes non essayées** : pointe de muscle plus progressive (rayon initial et rampe de `sinProf`/`tend`) en gardant le départ et le pic du ventre ; ombre adoucie au contact (`growth`, `penumbra` de `castShadowScaled`, effet global : refait les empreintes de `figure-golden.json`) ; pas de balayage de `m` (musculature) ni des autres archétypes musclés.
- **Mesure** : zone d'ombre mesurée sur des images de 600 px avec un seuil de luminance fixe, un seul archétype, un seul éclairage. Aucun test automatique ne verrouille ce diagnostic.

## Tests et dette
- **Non exécuté** : le reste de la suite du dépôt (≈ 240 fichiers) ; les 7 lignes d'erreurs `tsc` hors des fichiers de l'itération ne sont pas examinées.
- `legs3d.sty.no-translucent-hole` : changement de portée (sans bras) toujours sans négatif automatique. `figure-golden.json` : empreintes de l'itération 12 non comparées à un état antérieur. Non touchés cette itération.

## Non touché (inchangé depuis l'itération 12)
- Bande ±12° de `baby` avant 4 ans : aucune référence mesurée.
- Tête de dos : style cel de `head_3d` contre corps ombré (rupture à la nuque), un seul hôte et une coiffure, pas de trois quarts arrière.
- Mains : voir `BODY-JUNCTIONS-10-REMAINING.md`.
- Relief du dos : pas de mesure d'amplitude, pas de comparaison à une photo de dos.

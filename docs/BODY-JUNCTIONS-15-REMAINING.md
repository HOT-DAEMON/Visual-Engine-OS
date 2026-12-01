# Itération 15 — ce qui reste

Part de `BODY-JUNCTIONS-15.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-15/`.

## Cou en vues non dorsales (traité en partie)
- **Haut plat du cou du corps visible de profil** : après correction (planche `01`, profil, rangée du bas) un bord supérieur droit dépasse derrière l'angle de la mâchoire. Non mesuré, non corrigé ; `raise = 0,12 h` est le réglage de la vue de dos, non ajusté pour le profil.
- **Décalage tête / corps de profil** : le corps n'est toujours pas aligné sur l'axe de la tête (planche 05 de l'itération 14 non refaite). Aucune mesure.
- **Teinte visage / corps** : ΔE76 ≈ 10 (hôte 11) et ≈ 18 (hôte 3), non corrigé (voir `BODY-JUNCTIONS-15.md` §5). Pistes non essayées : donner à la tête 3D la peau rendue du corps, ou relier l'éclairage de la tête à `src/relief`.
- **Seul `adultMale`** et **deux hôtes (11, 3)** testés ; les 12 autres archétypes, les enfants et les hôtes féminins ou âgés ne sont pas balayés dans ces vues. Hôte 3 de face, ancien rendu : non mesuré.
- **Aucun critère géométrique de l'abat-jour** (`widthGrowth` rejeté) ni critère anatomique (largeur du cou vs mâchoire).
- **`neck: false` n'est pas le défaut** : aucun chemin du pipeline ne le choisit, `figure-layers` et les empreintes ne sont pas touchés.
- **Cou de dos des enfants, hôtes et de l'avant** : non re-vérifiés avec `neck: false` (seule la vue de dos garde sa coupe nucale de l'itération 11).

## Col de dos (inchangé depuis l'itération 14)
- Hôte 7 : `teenMale` 9,8 %, `obese` ≈ 8,5 %, `baby` 10,0 %, `child` 13,8 %, `teenFemale` 8,6 % échouent encore la marche ; marge de `adultMale` 0,2 point (< 1 px) ; aucun critère indépendant de la largeur du cou. Voir `BODY-JUNCTIONS-14-REMAINING.md`.
- Cou d'enfant : facteurs 0,55 / 0,7 / 0,85 / 0,95 non mesurés ; `baseHalf` non réduit avec l'âge ; `neck.system.modifiers.age` non relié.

## Non touché
- **Bande ±12° de `baby`** avant 4 ans : aucune référence mesurée.
- **Mains** : voir `BODY-JUNCTIONS-10-REMAINING.md`.
- **Style cel de la tête de dos** (rupture à la nuque) : la couture de teinte est supprimée par `neck: false`, mais la tête reste cel et le corps ombré ; un hôte, une coiffure.
- **Deltoïde de `veryMuscular`** (fentes), **relief du dos** (pas de mesure d'amplitude), **critère jambes** (fissure de 1 px, `baby` à la limite), **empreintes** : voir les REMAINING 13 et 14.
- Le reste de la suite du dépôt n'a pas été exécuté.

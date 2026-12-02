# Itération 15 — ce qui reste

Part de `BODY-JUNCTIONS-15.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-15/`.

## Cou en vues non dorsales (traité en partie)
- **Haut plat du cou du corps visible de profil** : mesuré et corrigé à l'itération 16 (`BODY-JUNCTIONS-16.md` §3 et §4). Reste : voir `BODY-JUNCTIONS-16-REMAINING.md`.
- **Décalage tête / corps de profil** : axe du cou mesuré, correction optionnelle `torso.neckLean` (itération 16 §4) ; alignement oreille / épaule non traité (`BODY-JUNCTIONS-16-REMAINING.md`).
- **Teinte visage / corps** : corrigée à l'itération 16 par `skinAnchor` (ΔE76 ≤ 1,14 sur 13 archétypes et 6 hôtes ; `BODY-JUNCTIONS-16.md` §2). Option, non activée par défaut.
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

# Planches de l'itération 14

Voir `docs/BODY-JUNCTIONS-14.md` (fait) et `docs/BODY-JUNCTIONS-14-REMAINING.md` (reste). Reproduction : `scripts/artefacts-body-14.sh [legs|fingerprints|col|age|all]` (≈ 25 min sur 1 cœur ; planches composées par `scripts/body-14/plate0*.py`, Pillow + numpy).

| Planche | Contenu |
|---|---|
| `01a-col-hote7-figure-entiere` | `adultMale` de dos, tête 3D comprise : hôte 7 (cou fin) ancien profil / profil corrigé, et hôte 11 (cou normal, inchangé). |
| `01b-col-hote7-gros-plans` | Col en gros plan, hôte 7, `adultMale`, `veryMuscular`, `thin` : ancien (`neckFlare = 0`) / corrigé. Marches mesurées 13,1→8,3 %, 14,1→8,2 %, 11,1→7,4 % (seuil 8,5 %). **L'amélioration visible est modeste** : le « V » du trapèze démarre plus haut sur le cou. |
| `02-jambes-fissure-critere-continuite` | Jambes seules saines / fissure de 4 px au genou : le compteur de trous translucides donne 0 dans les deux cas, le creux de couverture passe de 0,978 à 0,353 (seuil 0,88). |
| `03-empreintes-avant-apres` | Trois cas de référence de `figure-golden.json`, état avant l'itération 12 (`3a0bcf4`) / état courant / différence × 4 : les écarts forts sont de fines pointes sur la pente des trapèzes. |
| `04-cou-enfant-dos` | `baby`, `toddler`, `child`, `adultMale` de dos, cou de l'hôte adulte (haut) / cou selon l'âge (bas). Canon artistique non mesuré. |
| `05-profil-composition-tete-corps-non-resolue` | **Limite, pas une preuve** : profil avec coupe de la tête sous le menton ; l'effet du cou d'âge n'y est pas lisible. |
| `06a-vues-face-profil-3q-arriere-bloc-de-cou-de-la-tete` | Face, profil, trois quarts arrière de l'hôte 11 sans coupe : le bloc de cou plat de la tête 3D recouvre le trapèze. |
| `06b-vues-face-profil-3q-arriere-coupe-sous-le-menton` | Mêmes vues coupées sous le menton : le corps réapparaît, mais couture de teinte nette (cou de la tête plus sombre). Défaut non corrigé. |

# Itération 10 — ce qui reste

Part de `BODY-JUNCTIONS-10.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-10/`.

## Mains (traitées en partie)
- **Doigts toujours des cylindres segmentés** : pas de pulpe, de taille d'articulation ni de ongles mesurés sur `ref-05` (proportions de phalanges non mesurées, segments de couleur ambigus). Les losanges sont plus fins et moins contrastés que ceux du mannequin (planche `04-comparaison-ref05.png`).
- **Contrôles en partie constructifs** : l'allongement du losange (1,67) vient de mes propres dimensions, issues de la même mesure : il ne prouve rien d'indépendant. `thumb-metacarpal-attached` mesure 0,00 : le métacarpien se termine exactement sur la phalange par construction.
- **Style des losanges NON prouvé** pour `baby`, `toddler`, `child`, `thin`, `obese`, `elderMale`, `elderFemale` (palier 2 non atteint). Aucune comparaison à une vraie photo de main.
- **Lambeau fin à la base du pouce** (visible sur l'enfant, planche paume) : palmure du pouce, antérieure à l'itération 10, non corrigée.
- **Pouce au repos** : ≈ 29° d'écart à l'index ; une main relâchée est plutôt vers 20° (non tranché, pas de référence). Le pouce n'a toujours pas de pulpe ni de pli.
- **Marge faible** : écart transversal du losange de l'auriculaire 0,55 rayon pour un seuil de 0,6.
- **Seuils de pixels** : mesurés sur la main L seule (symétrie prouvée par la géométrie, pas par l'image).
- **Contrôle `diffOf` de `body-09.ts`** : sans garde de cadrage (celui de `body-10.ts` refuse de comparer deux tailles d'image différentes).
- **Obèse** : image « après » de la figure complète non générée dans `artefacts/body-10/`.

## Liste 09, NON traitée dans cette itération
- **Tête de dos** : non traitée, le moteur de visage est 2D.
- **Deltoïde** : croissants sombres durs à l'origine de chaque chef, de profil ; style des enveloppes non applicable (non prouvé) pour `baby`, `toddler`, `child`, `thin`, `obese`, `elderMale`, `elderFemale`.
- **Dos** : relief du grand dorsal et du losange discret (1,7–3,0 % du corps, 0,65 % chez l'obèse) ; `relief-soft` n'a que 0,4/255 de marge sur `teenFemale` ; aucune comparaison à une photo de dos.
- **`baby`** : bande ±12° avant 4 ans justifiée par l'anatomie pédiatrique, non confrontée à une référence mesurée (aucune référence disponible).

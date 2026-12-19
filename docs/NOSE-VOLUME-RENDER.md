# Nez volumétrique : défauts de rendu et mesure du contour (19 déc., suite de `NOSE-VOLUME-RIM-DIAG.md`)

Cette passe traite deux défauts que le diagnostic du rebord alaire avait relevés « sans levier » (tache blanche du tombant, pointe sombre du retroussé) et la correction de mesure qu'il demandait (contour du nez, pas du fond de la tête). Elle ne corrige **pas** `alarRim` (voir « Non fait »).
Preuves : `artefacts/nez-volume-rendu/` (planches, campagnes). Scripts : `scripts/nose-volume/{trous-rendu,contour-nez,planche-rendu}.ts`. Code : `enclosedHoles` et `noseVisibility().holes` (`src/head-turntable/nose-volume/verify.ts`), règle `vol.nose.render-holes`, test de défaut injecté (`tests/nose-volume.test.ts`).

## 1. « Tache blanche dans l'aile du tombant à 30° » : ce n'est pas du fond visible
Lecture du rendu (`defauts-30deg.png`, ligne du haut, gauche) : un aplat clair, à bords nets, dans l'ombre de la sous-face. Mesures sur les tampons de rastérisation (tombant, graine 102, lacet 30°, éclairé) :
- les 620 pixels du rectangle qui contient l'aplat (31 × 20 px de la planche) sont tous la pièce `nose`, aucun pixel de tête ni de fond ;
- position (x 0,010 ; y 0,79 ; z 0,55), normale (1 ; 0 ; 0), attribut de cavité 0,000, ciel dégagé 0,74 à 0,93 : c'est le **flanc de la columelle tourné vers la lumière**, pas une cavité mal assombrie ;
- couleur 200–206 / 177–182 / 143–146 : le ton de peau éclairée.
**Conclusion** : l'aplat est de la peau éclairée à sa place physique. L'affirmation « le fond blanc se voit à travers le nez » est fausse sur le code actuel. Il reste un jugement de rendu, **le tien** : un flanc de columelle éclairé en pleine ombre se lit comme une tuile claire (tons trop contrastés pour une surface de 9 px de large à cette échelle).

## 2. « Pointe sombre du retroussé à 30° » : forme d'ombrage, pas ombre portée
(`ombre-retrousse.png`.) Avec `volume.shadow` = 0 (ombre portée coupée) la pointe est **inchangée** : ce n'est pas l'ombre portée du nez. Les 1 475 pixels sombres de la zone sont tous la pièce `nose` (point lu : x 0,026 ; y 0,674 ; z 0,470 ; normale (0,80 ; 0,57 ; 0,12), soit 0,067 U au-dessus de la base, flanc d'aile). C'est le terminateur de l'ombrage cel sur le creux supra-alaire du retroussé, qui prend une forme de pointe ; un autre éclairage la remplace par une grande masse d'ombre (3e cellule).
**Non corrigé** : l'origine exacte de la découpe (courbure des normales du maillage ou seuil du cel) n'est pas isolée.

## 3. Garde-fou ajouté : trous du rendu
`enclosedHoles` compte les îlots de pixels non-nez (≥ 3 px) enfermés dans le masque du nez : tête ou fond vus à travers. Une échancrure ouverte et un pixel isolé ne comptent pas (test : un îlot 2×2 enfermé = 1 ; ouvert = 0 ; 1 pixel = 0).
Campagne `trous-campagne.txt` : 14 familles × 5 graines (102, 7, 31, 55, 200) × 5 vues (0/0, 30/0, 45/0, 30/25, 0/40) = 350 vues, **1 trou**, en **devie, graine 200, 30°/25°** : 3 px de peau (103 / 96 / 79) dans l'ombre, à la jonction nez-joue (x −0,080 ; y 0,611 ; z 0,443) — `trou-devie-200.png`. Visible seulement en gros plan ; la règle `vol.nose.render-holes` lit 0/0, 30/0 et 45/0, donc ne le signale pas (30°/25° n'est pas dans ses vues, par choix : l'ajouter rendrait cette tête non conforme sans correctif).

## 4. Contour du nez par levier (graine 102, ±1 contre 0)
`contour-nez.ts` compare le **masque du nez** (rastérisation) : surface changée ÷ réunion, contour changé ÷ contour. Le contour compte les deux tracés : un simple décalage donne jusqu'à 200 %.
`volume.alarRim` (`contour-alarRim.txt`), 14 familles :
- **de face : 0,0 % partout** (surface et contour) ; l'ancienne colonne « silhouette 0,00 % » disait donc vrai pour la face, mais pour une raison que le fond blanc ne montrait pas ;
- **à 30°** : contour 0,0 % à +1 sur 14 familles ; à −1 de 0,0 % (retroussé, fin, epate) à 15,1 % (bifide, surface 1,4 %), 9,8 % (charnu) ;
- **de dessous (40°)** : surface 0,0 à 2,6 %, contour jusqu'à 25,8 % (grec 21,1, ensellure 24,6, retroussé 23,8, bifide 25,8 à −1) ;
- **epate : 0,0 % dans toutes les vues et aux deux signes** : le levier ne change pas son contour (son effet, 2,4 à 3,5 % en gros plan éclairé, est intérieur au masque) ; cabosse −1 : 0,0 % de dessous.
`morph.alae.asymmetry` (`contour-asymetrie.txt`) : surface 14 à 25 % (face), 5 à 16 % (30°), 16 à 23 % (dessous) ; le contour change presque entièrement (38 à 172 %) : **le levier est net, y compris de face et sur le contour**, ce que la colonne « silhouette » ne pouvait pas établir.

## Vérification (couches demandées)
- **Cohérence géométrique** : 349 vues sur 350 sans trou ; surface fermée (règles existantes `vol.nose.holes`, `manifold`, `parts` inchangées, non relancées sur d'autres graines).
- **Cohérence anatomique** : le flanc éclairé du §1 est une face réelle de la columelle ; rien de contraire à l'anatomie n'a été mesuré dans cette passe (aucun levier d'anatomie touché).
- **Style artistique** : le jugement des §1 et §2 (tuile claire, pointe) reste à trancher par toi ; à l'échelle de la tête entière (`tetes-entieres.png`) ni l'un ni l'autre ne se lit : le nez y est une petite masse peu lisible.

## Tests lancés
`tests/nose-volume.test.ts` : 28 passés (dont le défaut injecté et la grille lacet × tangage avec `holes` = 0), 255 s. `tsc` : aucune erreur dans `src/` ni dans les fichiers de cette passe (deux erreurs préexistantes dans `tests/hair-pass37.test.ts`). **Non lancés** : suite complète, 8 fichiers voisins, `verifyFace` sur la nouvelle règle.

## Non fait (par composant)
- `alarRim` : paroi minimale autour de la narine à ±1 (critère et correctif), arbitrage gain / propreté, validation sur les 14 familles : **inchangé** (trois essais négatifs de `NOSE-VOLUME-RIM-DIAG.md`). La mesure de contour du §4 est le premier outil pour juger un futur correctif ; elle ne remplace pas un critère d'épaisseur.
- Trou devie/200 à 30°/25° : cause non cherchée.
- Pointe sombre du retroussé : origine de la découpe non isolée.
- Peaux foncées, style `soft`, familles proches de face, 48 identités, planches de référence, rejets `verifyFace` : non touchés.
- Graines : une seule (102) pour le §4 ; amplitudes `wide` et `extreme` non rejouées pour les trous.

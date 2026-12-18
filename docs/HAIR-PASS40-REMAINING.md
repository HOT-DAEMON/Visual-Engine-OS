# Passe 40 — ce qui reste (par composant)

## 1. Frange
- **Largeur au bord ~1,8× trop grande** (0,028 contre 0,015 H, voir MEASURE) : cause non isolée ; piste : forme des flancs du bout (arrondi), coupe perpendiculaire à la tangente de la mèche (bouts inclinés par l'éventail) au lieu d'horizontale (cisaillement des derniers échantillons).
- **cv de profondeur** 0,53 (bas de l'IC [0,54 ; 1,17]) ; max p90 0,074 H contre 0,049 observé : queue trop lourde par endroits.
- Bord encore « festonné » (bouts arrondis) au zoom ; rideaux (`sweep`) et ondulés non touchés (leur bord est `wavy/verify.ts`).
- Mèches fines isolées devant le front : toujours non mesurées.

## 2. Rideaux longs et pointes de fin
- Le bas des longueurs reste un peigne de pointes régulières (visible sur `02`, mèches de droite). Même démarche que la frange (bout coupé, jours tirés) à mener, mais il faut d'abord MESURER le bas des longueurs sur les réf. à cheveux longs (aucune mesure faite).
- « Carré 7 : bord vertical ~60 % » : **toujours non chiffré** (aucune mesure de part verticale du bord extérieur sur le moteur ni sur 21).

## 3. Profondeur / ombre sur cheveux sombres
- Non traité : l'ombre entre mèches reste quasi invisible sur `#2a1d18`. Piste : exprimer les écarts d'ombre en luminance perçue (conversion de gris en boucle fermée) et mesurer ΔL sur le rendu ; non entrepris.

## 4. Familles non faites (faute de mesures — pas d'invention)
Pixie (réf. 32, 44, 34, 53, 10 présentes, non mesurées), ébouriffé, migration hime / chignons / puff vers `p39`, rotation de la tête (3/4 : ancrage dans le repère de tête, parties « inconnu »). Règle d'atlas : composer des primitives génériques, pas de générateur par référence.

## 5. Vérification
- La couche « style » vérifie des descripteurs de sortie, pas la beauté ; images relues par l'auteur seul.
- Aucune comparaison pixel au rendu de référence ; aucune vérification sur têtes tournées.
- Graine 86 : reflet désaligné (défaut connu).
- Durée de la suite `tests/hair-*` : ~10 min (relancée en bloc cette passe).

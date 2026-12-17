# Passe 38 — modelé continu, nuque festonnée, longs en mèches enfants

Suite de `HAIR-PASS37-FINISH.md`. Limites de départ : `HAIR-PASS37-REMAINING.md` §1-3. Preuves : `artefacts/hair-pass38/`. Reste à faire : `HAIR-PASS38-REMAINING.md`. Dissection du TODO : `HAIR-PASS38-TODO-DISSECTION.md`.

## Convention de rejeu
Chaque ajout est un champ optionnel de `FinishSpec`/`SleekSpec` (`finish.smooth`, `fall`). Champ absent ⇒ sortie de la passe 37 **octet pour octet** ; flux aléatoires neufs (`prng(seed*6007+1999)`, `prng(seed*7919+211)`) pour ne déplacer aucune graine existante. Test : `tests/hair-pass38.test.ts` (hash de profils sleek/bob graines 1-6 identiques à HEAD ; 24 graines × 2 familles comparées hors descripteurs 38).

## 1. Modelé continu (causes trouvées, pas seulement masquées)
| Symptôme (graine 7 du carré) | Cause mesurée | Correctif |
|---|---|---|
| Coupe horizontale en milieu de rideau | `tonal()` (strand/material.ts) applique un « creux derrière le reflet » −35 % de luminance, mesuré sur la réf. 60 pour un reflet **transversal** ; la passe 37 a mis des reflets **le long** de la mèche : le creux tombait sur toute la hauteur | `tonal(M,u,withTrough)` ; `CelSpec.flat` le coupe pour les rideaux `smooth` |
| Paliers de ton le long des mèches | quantification de gris à 3-5 pas (`CelSpec.step`) ; la réf. 06 est un dégradé **continu** (l'hypothèse « 4-5 tons durs » valait en travers, pas le long) | `CelSpec.glide` (pas de ton le long de la mèche, 1.2-2.2) |
| Nuque en escalier | ourlet à dents « tente » à facettes droites, mèches à 9 segments | `napeHemSmooth` : noyau gaussien σ = 0.011 de la largeur de nuque sur 240 échantillons ; polygones à 16 segments |
Mesure (saut de gris max entre pièces `curtain-band` voisines) : passe 37 min 21 / médiane 31 / max 40 (sleek), 21/30/38 (carré) → passe 38 4/7/10 et 5/7/10. Borne vérifiée : `TONE_STEP_MAX = 12`.
Bug latent trouvé : `napeHemOffset` renvoie NaN en a = 1 (tente légèrement négative sous `pow`), jamais échantillonné avant ; échantillons bornés à [1e-6, 1−1e-6].

## 2. Longs sleek : fin du rectangle à bords parallèles (`sleek/fall.ts`)
Un rideau long = une mèche pleine largeur ⇒ bords parallèles. Maintenant, si la pointe est ≥ `jawT + 0.28` sous la mâchoire, 1-2 mèches enfants naissent à `split` (0.34-0.5) de la mère, avec sa tangente, divergent de `spread` (0.05-0.11), largeur `childW` × largeur max de la mère (0.5-0.72), longueur décalée de `drop` (−0.08..0.18). Peintes **derrière** la mère (devant, elles ressemblaient à des gousses collées). Bord interne gardé ≥ 0.8 × demi-largeur du visage (ou `NECK_CLEAR` sous t = 1). Inactif si `S.wavy`.
Mesure (120 graines, longs extrêmes) : pointes distinctes médiane 3 → 6 ; largeur bas/milieu médiane 0.22 → 0.54 (p10 0.32, min 0.09 : **test statistique**, pas une borne par graine).

## 3. Mur de calotte (`trimWall` dans `sleek/build.ts`)
Le mur latéral de l'anneau de calotte descend à hauteur de mâchoire à pleine largeur (graine 9 : 0.44 H de large de t = 0.29 à 0.47) et dépasse des rideaux courts/rentrés ⇒ bloc noir derrière l'oreille. Les sommets du mur (|s| ≥ rD·k − 0.03, t ≥ tSide − 0.02) sont bornés à l'enveloppe des rideaux + 0.012 et à la pointe la plus basse + 0.015. Appliqué aussi aux anneaux de ton (échelle `k`), sinon les masses claires apparaissaient en plaque gris-bleu.

## 4. Couche de vérification (`sleek/verify38.ts`, branchée dans `verify.ts`)
- **Géométrique** : anneau d'une mèche enfant non auto-sécant, largeur valide (≤ 0.2), pointe sous la racine, racine dans le corps de la mère (« pièce collée »).
- **Anatomique** : mèche enfant ni sur le visage ni sur le cou ; longs sans mèche enfant ⇒ défaut de famille « dalle à bords parallèles ».
- **Style** : `glide` dans la plage ; saut de ton entre bandes ≤ 12.
Résultat : 200 graines sleek + 200 carré → 1 défaut (graine 86, reflets de calotte désalignés 0.44 > 0.28), **déjà présent sur HEAD** (couverture plus large que les 80 graines des tests), documenté, non corrigé. Tests négatifs : racine détachée, mèche sur visage, descripteurs hors plage, long sans enfant, ancien modelé rejeté.

## Fichiers
`strand/{material,cel}.ts`, `sleek/{spec,look,build,profile,outline,verify}.ts`, `sleek/{fall,verify38}.ts` (neufs), `bob/profile.ts`, `tests/hair-pass38.test.ts`.

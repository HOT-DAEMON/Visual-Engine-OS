# Passe 32 — bande de reflet par groupe de mèches, nuque modelée, vérification

Code : `src/hair-grammar/strand/band.ts` (nouveau), `strand/cel.ts` (`bandLayers`), `sleek/look.ts` (`sleekBands`, `fitBand`), `sleek/continuity.ts` (nouveau), `bob/profile.ts` (`napeBandsOf`), `repr/types.ts` + `repr/restitute.ts` (`jawBackingBands`).
Tests : `tests/hair-pass32.test.ts` (15). Mesure : `scripts/hair-grammar/measure-hl-continuity.ts`. Artefacts : `artefacts/hair-pass32/`. Critique de la demande : `HAIR-PASS32-CRITIQUE.md`. Reste à faire : `HAIR-PASS32-REMAINING.md`.

## 1. Le défaut, et pourquoi la passe 31 n'a pas pu le corriger
Le reflet était une **lentille par mèche** : chaque mèche posait la sienne, à la hauteur donnée par son propre pic Kajiya-Kay. Résultat vu aux planches : un chapelet de pastilles au sommet du crâne, des lozenges isolés sur les côtés.
La passe 31 a essayé d'aplatir la lentille : sans effet. Ce n'était pas la forme de la lentille mais **son appartenance** : une lentille qui appartient à une mèche ne peut pas se raccorder à celle de sa voisine.

## 2. Le principe : la bande appartient au groupe
Deux courbes dans le repère de la tête définissent la bande : bord haut `t(s) − e(s)`, bord bas `t(s) + e(s) + dent(s)` (`s` = abscisse de tête). Chaque mèche en **découpe sa part** : pour chaque ligne de fibre (15 par mèche) on cherche où elle coupe le bord haut puis le bord bas.
Deux mèches voisines coupent les **mêmes courbes** : la bande est continue d'une mèche à l'autre sans qu'on la raccorde. Propriété testée (`tests/hair-pass32.test.ts`, 1ᵉʳ test) : tous les sommets des morceaux de deux mèches voisines restent à ≤ 0,0035 H des deux courbes.

| Élément | Statut | Origine |
|---|---|---|
| Bande ⟂ au sens des mèches, bord bas en peigne, creux derrière | **mesuré** (réf. 60, passe 30) | inchangé |
| Courbe de la calotte | **déduit** | parabole ajustée (moindres carrés pondérés par le pic) sur les pics Kajiya-Kay des mèches de couronne et de frange, bornée à ± 0,08 H de l'arc `ringT` |
| Courbe des rideaux | **déduit** | degré 0 (constante) par côté : le terme KK de mèches droites est quasi constant, son maximum tombe n'importe où (0,30 à 0,67 mesuré) ; une droite ajustée partait en diagonale et ne touchait qu'une mèche |
| Longueur des groupes (enveloppe) | **déduit** | `groupEnvelope` : trois sinus seuillés ; **inconnu** sur les références (aucune mesure de longueur de groupe) |
| Interruptions | **observé à l'œil** (50, 28) | enveloppe nulle entre groupes ; mèche dont KK < 0,12 au croisement : pas de part |

Garde-fous trouvés en cours de route : une mèche presque **parallèle** à la courbe la coupait très loin le long d'elle (morceaux de 0,17-0,24 H aux extrémités). Étirement plafonné à 0,085 H (`MAX_SPAN`) ; au-delà la mèche ne reçoit pas sa part.
`groupEnvelope(cover)` : la couverture croît avec `cover` mais **n'est pas l'identité** (0,3 → ≈ 0,16 ; 0,6 → ≈ 0,68 ; 0,85 → ≈ 0,96). Le générateur passe `hlCover × 0,92`.

## 3. Le descripteur de continuité : deux versions écartées
`hlContinuity` mesure la **sortie peinte** (polygones `*-hl`), pas la spécification.
1. « Part de l'arc couverte + nombre de tronçons » — **écarté** : projetées sur l'abscisse, les pastilles voisines se recouvrent (legacy 0,66 de couverture, 2 tronçons ; bande 0,73 et 2). Il ne voyait pas le défaut.
2. « Lobes d'épaisseur » — **écarté** : legacy 3, bande 4 ; l'épaisseur sommée sur une fenêtre masque le défaut.
3. **Alignement** — retenu : écart quadratique des centres des morceaux à une parabole, rapporté à l'épaisseur médiane. C'est ce que l'œil lit : chaque mèche posait sa lentille à une hauteur différente.

| 60 graines (centiles 10 / 50 / 90) | lentille par mèche (legacy) | bande commune |
|---|---|---|
| alignement | 0,118 / **0,317** / 0,482 | 0,020 / **0,031** / 0,096 (max 0,247) |
| couverture de l'arc | 0,589 / 0,668 / 0,772 | 0,627 / 0,747 / 0,855 |
Donnée brute : `artefacts/hair-pass32/data/hl-continuity-avant-apres.json`. Borne de vérification : `SLEEK_BOUNDS.hlAlign = 0,28` (max mesuré + 0,03).

## 4. Nuque du carré
Cause chiffrée : la nuque était un aplat de **gris 122** (`jawBackingGray` = ton le plus sombre des bandes de ton) alors que le corps des panneaux est à **≈ 48-53** (relevé sur quelques graines de la passe, non systématisé). Ce n'était pas un défaut de palette, c'était un mauvais gris de support.
Fix : `jawBackingBands` (champ optionnel de la représentation) : 4 marches peintes dans le même masque que le fond (le visage les découpe). Fond = gris des panneaux − 16 ; +9 et +18 à 32 % et 62 % de la hauteur ; liseré d'ourlet +28 sur les 0,03 H du bas.
Statut : **déduit** (cheveux derrière la tête = dans son ombre ; aucune vue arrière ne le mesure). Les autres familles n'ont pas le champ : comportement inchangé (testé).

## 5. Couche de vérification (ajouts)
- **style** `sleek` (donc `bob`) : alignement des reflets de calotte ≤ 0,28. Le vérificateur **mord** : le test exige ≥ 10 refus sur 40 graines legacy (seuil de test, pas une mesure exacte) ; 0 refus sur les 60 graines en bande (max mesuré 0,247 < 0,28).
- **style** `bob` : nuque jamais plus claire que le corps des panneaux ; marches strictement croissantes vers l'ourlet. **géométrie** : anneaux de marches simples.
- Régression : 21 fichiers de tests liés (415 tests) passent, dont l'empreinte figée de `sleek` (calottes, masses, tons).

## 6. Reproduire
```
npx tsx scripts/hair-grammar/render-pass32.ts <dossier> <sleek|bob> 1,2,3 321 '#6b4226' 860 [legacy]
python3 scripts/hair-grammar/artefacts-pass32.py <rendus> artefacts/hair-pass32/images
npx tsx scripts/hair-grammar/measure-hl-continuity.ts 60 artefacts/hair-pass32/data/hl-continuity-avant-apres.json
```
`legacyLens: true` dans `spec.mat` rejoue les passes 30-31 (mêmes masses et tons, reflet en lentilles) : sert à la mesure avant / après.

# Nez volumétrique : l'anatomie contre la lumière (plis lus sous deux éclairages)

Suite de `NOSE-VOLUME-SHADOW.md` (cœur d'ombre) et `NOSE-VOLUME-VIEWS.md` (vues). Restes : `NOSE-VOLUME-REMAINING.md`. Passe du 20 déc. Opt-in comme tout le volume.

## 1. La consigne
« Mieux distinguer les éléments anatomiques des simples effets de lumière. » Le seul point resté **non fait** le 19 déc. était la comparaison de deux éclairages.
Critère retenu : un pli (sillon alaire, raccord) est de l'anatomie : **il se lit sous les deux éclairages**. L'ombre est de la lumière : **elle bouge avec eux**.

## 2. Mesure de départ : l'anatomie dépendait de la lumière
Éclairages comparés : trois-quarts droite (celui du banc) et son symétrique `three-quarter-left`, à 0° et 90°, 720 px, graine 102, 14 familles (`scripts/nose-volume/lumieres.ts mesures`).
Un pli est « lu » s'il est plus sombre de 6 niveaux que la peau voisine du même rendu (seuil de `vol.nose.creases-in-shadow`).

| Sans `crease` (14 familles) | Min | Max |
|---|---|---|
| Plis lus sous l'éclairage de droite | 0,58 | 1,00 |
| Plis lus sous l'éclairage de gauche | 0,39 | 0,83 |
| Plis **éclairés** lus (dans la lumière) | 0,08 | 0,31 |
| Pixels du nez dont l'ombre change d'un éclairage à l'autre | 0,56 | 0,80 |

Le cœur d'ombre (`core.ts`) n'existe que **dans** l'ombre : un pli touché par la lumière disparaît. C'est un effet de lumière, pas de l'anatomie.
Données : `artefacts/nez-volume-lumieres/mesures-crease0.txt`.

## 3. Ce qui a été fait
**`volume.material.crease`** (0 à 1, défaut 0,6, `schema/face-nose-volume.ts`) : un pixel de pli perd la part `crease × force du pli` de sa lumière (`noseCreaseShade`, `core.ts`). Il prend le **ton d'ombre** du modèle, pas le ton de cœur (le cœur reste l'effet de lumière). Mêmes seuils que le cœur (`CREASE_LO` / `CREASE_HI`), bord net en `cel`, progressif en `soft`.

**`creases.ts` : un pli a une longueur et une profondeur.** Le premier essai montrait deux défauts :
des miettes de 1 à 3 px dans le reflet de la pointe, et des filets de 1 px sur le flanc. Les zones de pli (sommets connexes d'occlusion ≥ 0,18) ont été mesurées sur le maillage, en unités tête (U) :

| Zone | Étendue | Occlusion max |
|---|---|---|
| Miette sous le reflet (jointure des dômes, droit) | 0,007 à 0,009 U | 0,22 à 0,24 |
| Filet du raccord nez-joue (droit) | 0,116 U | 0,21 |
| Sillons alaires (droit, charnu) | 0,044 à 0,049 U | 0,81 à 0,82 |
| Grande zone de jonction (droit, charnu) | 0,26 à 0,27 U | 0,97 à 0,98 |

Règle : une zone plus courte que 0,015 U ou moins profonde que 0,26 n'est pas un pli : son occlusion est ramenée juste sous le seuil (pas de saut). Sur 14 familles × (base, asymétrique) = 28 nez, il reste **3 ou 4 zones profondes** (≥ 0,6) : le filtre n'efface pas l'anatomie.

**Couture des dômes.** Sur charnu, aquilin et bifide, une zone peu profonde (0,28 à 0,31) couvre le devant de la pointe et se lisait en deux taches de part et d'autre du reflet (planche charnu, première version). Elle est centrée sur la pronasale (|dx| ≤ 0,06 demi-largeur du lobule, |dy| ≤ 0,09, sommet à +0,001 U du point de pointe) ; les vrais sillons lobule-aile sont à au moins 1,07 demi-largeur (mesuré sur les 14 familles). Une zone **peu profonde** (< 0,6) centrée sur la pointe est donc retirée.

**Impasses, pour mémoire.**
- Un filtre de voisinage en pixels (≥ 5 voisins de pli sur 8) n'a rien retiré : la peinture tourne suréchantillonnée, une miette de 2×1 px fait ~4×2 échantillons. Retiré.
- Un seuil d'occlusion plus haut (0,28 à 0,40) retire les miettes **et** tout le bénéfice (0,0 à 2,2 % de pixels en gros plan) : l'amplitude seule ne sépare pas les bons plis des miettes. Retiré.

## 4. Couche de vérification (`verify-lights.ts`, dans `noseVolumeStyle`)
| Règle | Couche | Borne | Sans `crease` | Avec |
|---|---|---|---|---|
| `vol.nose.sulci-deep` : zones de pli profondes (≥ 0,6) du maillage | géométrie | 3 à 8 | 3 à 4 | 3 à 4 |
| `vol.nose.creases-lit` : plis éclairés lus | anatomie | ≥ 0,8 | 0,08 à 0,31 (14 en échec) | 1,00 |
| `vol.nose.creases-any-light` : plis lus sous le pire des deux éclairages | anatomie | ≥ 0,9 | 0,39 à 0,83 (14 en échec) | 0,96 à 1,00 |
| `vol.nose.light-moves` : part du nez dont l'état ombre / lumière change | style | 0,3 à 0,95 | 0,56 à 0,80 | 0,49 à 0,72 |

Avec `crease` : `artefacts/nez-volume-lumieres/mesures-crease0.6.txt`. Moins de 40 pixels de pli cumulés : la règle de lecture n'est pas jugée (mesuré : 164 à 284).
`sulci-deep` ne protège que contre un filtre trop zélé (elle est vraie par construction pour les miettes). `creases-lit` plafonne à 1,00 : elle garde contre la régression, elle ne mesure pas un degré de qualité.
Les bornes sont des choix de style calibrés sur ce moteur, pas des mesures sur des sujets réels.
Test de défaut injecté (`tests/nose-volume-lights.test.ts`) : `crease: 0` fait échouer `creases-lit` et `creases-any-light`, l'ombre bouge toujours.

## 5. Preuves visuelles (`artefacts/nez-volume-lumieres/`)
Gros plans (330 px, zoom 4) : lignes = éclairage droite sans / avec `crease`, gauche sans / avec ; colonnes = face, 30°, profil.
| Famille | Éclairage | Face | 30° | Profil |
|---|---|---|---|---|
| droit | droite | 3,2 % (>40 : 0,9) | 6,2 % (2,4) | 0,6 % (0,0) |
| droit | gauche | 4,5 % (2,3) | 3,0 % (0,8) | 8,9 % (4,3) |
| charnu | droite | 3,1 % (0,6) | 6,8 % (3,0) | 0,5 % (0,0) |
| charnu | gauche | 3,5 % (1,2) | 3,4 % (0,8) | 10,3 % (6,9) |
Fichiers : `gros-plans-droit.png`, `gros-plans-charnu.png`, `pixels-gros-plans-charnu.txt`.

Lecture critique :
- **Net** : en profil, le sillon lobule-aile (forme en Y sur charnu) est identique dans l'ombre (éclairage de droite) et dans la lumière (éclairage de gauche) ; sans `crease` il n'existe pas du côté éclairé.
- **Discret** : filets sur le flanc de la voûte (raccord nez-joue), presque invisibles à cette taille.
- **Défauts trouvés puis corrigés** : miettes dans le reflet (droit), taches de part et d'autre du reflet (charnu).
- **Tête entière** (`tete-entiere.png`, `pixels-tete.txt`, 420 px, 35°) : 0,0 à 0,1 % de pixels changés (0,0 % au-delà de 40 niveaux) sur droit, charnu et fin : **imperceptible**, comme les autres leviers du nez.
- Fin n'a pas de planche gros plan, seulement les chiffres.

## 6. Reste à faire
- Transition ailes / pointe / cloison : cassure sous la pointe et seuil narinaire traités le 21 déc. (`NOSE-VOLUME-BREAK.md`, opt-in) ; cloison et pli lobule-aile restent. Avant, **non résolue**. `crease` rend le sillon alaire lisible sous toute lumière, mais la cassure sous la pointe, le seuil narinaire et la cloison restent comme dans `NOSE-VOLUME-SHADOW.md` §5.
- Style `soft` (gain adouci de `noseCreaseShade`) et `cel3` : testé en fonction pure seulement, jamais regardé.
- Autres graines que 102 pour les quatre règles ; campagne 14 familles × graines ; peaux foncées ; autres paires d'éclairages (haut, bas, contre-jour).
- Le défaut 0,6 est un choix : à 1 les sillons sont plus lourds. Arbitrage esthétique à toi.
- Le filtre des plis modifie aussi, très peu, l'occlusion que lit le cœur d'ombre : les tableaux de `mesures-core*.txt` du 19 déc. n'ont pas été recalculés.
- Coût : +4 rendus par tête (~15 s) dans `noseVolumeStyle`.

## 7. Fichiers
`src/head-turntable/nose-volume/{core,creases,mesh,verify,verify-lights,verify-views}.ts`, `src/head-turntable/paint.ts`, `src/schema/face-nose-volume.ts`, `scripts/nose-volume/{lumieres,kit,ombre,params}.ts`, `tests/nose-volume-lights.test.ts`.
`tsx scripts/nose-volume/lumieres.ts {mesures <crease> | tete <dossier> | gros-plans <dossier> <famille>}`.

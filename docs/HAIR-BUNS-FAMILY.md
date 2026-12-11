# Famille « chignons jumeaux » — passe 27

Code : `src/hair-grammar/buns/{buns,refs,verify,measure-data}.ts` · mesure : `scripts/hair-grammar/measure-buns.py` → `gen-buns-data.py` · preuves : `artefacts/hair-pass27/` · tests : `tests/hair-buns.test.ts` (13). Reste à faire : `HAIR-PASS27-REMAINING.md`.
Étiquettes : **observé** (mesuré sur pixels), **déduit** (lu à l'œil ou raisonné), **inconnu** (jamais inventé).

## 1. Critique de la demande, avant de coder
- « Candidates : chignons jumeaux (04, 15, 47) **et** bouclé long (03, 07, 10, 11, 19) » : **seule la première est retenue.** Les cinq « bouclés longs » ne sont pas une famille : 03 est un crayon 2D (boucles dessinées, pas de volume), 07/10/11/19 sont des rendus 3D de structures différentes. Les réunir donnerait des plages creuses (un « moyen » qui ne ressemble à rien). Décision : ne pas inventer une famille pour cocher une ligne.
- Référence **52 écartée** (tête renversée, cheveux coupés par le cadre) : aucune mesure de chignon fiable.
- « Une famille n'est jamais un calque figé » : le générateur tire **r, c, cy, dôme, jupe, frange, mèches latérales, raie, bras de spirale, mèches folles** dans des plages dérivées des mesures ; chaque référence n'est qu'un échantillon.
- « Vérification dans l'espace des descripteurs » : implémentée en **mesurant en retour** sur le contour généré (voir §5), pas en relisant la spécification.

## 2. Découverte critique : l'unité est W, pas Hc
Les passes 12-26 exprimaient tout en Hc (menton − sommet du crâne). Pour les chignons c'est faux :
- le menton de 15 est caché par les mains ; le front des références est ≈ 2 × plus haut que celui du moteur ; la tête de 15 est piquée ;
- résultat mesuré : en Hc le moteur donnait des chignons **≈ 30 % trop petits** (0,18-0,20 H) ; en W on trouve **0,24-0,35 H**.
**Unité retenue : W = largeur du visage aux pommettes de chaque image**, ramenée au moteur par `FACE_W_H = 2·faceHalfAt(0,42) ≈ 0,691 H`. Origine verticale : **sommet de la calotte** (haut de la masse entre les chignons), le seul repère vertical qui se transporte d'une pose à l'autre (pas la ligne d'implantation).

## 3. Mesures (observé)
RANSAC de cercle sur le contour du masque (`measure-buns.py`, chaque rayon avec sa part d'inliers), ancres W / sommet du crâne / ipd lues sur grille (`manual`).
| Chignon | rayon W | centre W | cy sous la calotte W | largeur hors tout W | sommet au-dessus du crâne W |
|---|---|---|---|---|---|
| 04 gauche | 0,385 | 0,435 | 0,062 | 0,820 | 0,323 |
| 15 gauche | 0,461 | 0,62 | 0,04 | 1,085 | 0,421 |
| 15 droit | 0,384 | 0,62 | 0,00 | 1,008 | 0,381 |
**Refusés** (coupés par le cadre → rayon sous-estimé) : 04 droit, 47 (le seul disque détecté ; les deux chignons sont hors cadre). Trois autres ajustements de 15 sont des doublons contaminés (verdict `duplicate`, écartés). Les valeurs complètes sont dans `measure-data.ts` (généré, test d'égalité avec les JSON des artefacts).
Plages du moteur (H) : r ∈ [0,235 ; 0,323] (borne haute = max observé + 0,005 après contrôle visuel « oreilles de souris »), c ∈ [0,237 ; 0,492], cy ∈ [−0,021 ; 0,064] — élargies par `widenBounds` (non biaisé, n = 3).

## 4. Le modèle (ce que le générateur tire)
- **Anneau plein** : dôme (ellipse) ∪ deux disques à bosses (`lump`), dissymétrie `skew` / `lean`, jupe de tempe effilée jusqu'à la mâchoire, ouverture du visage à 59 points (9 flanc + 41 haut + 9 flanc, réutilise `openingRing`).
- **Chignons** : bras de spirale × brins (largeur en fuseau, torsion), attache (`bunTie`), 4 bandes de ton emboîtées (lumière du haut).
- **Calotte et raie** : brins qui naissent DANS la masse et se peignent vers les chignons (`domeStrands`, `bunPart`).
- **Frange** (p = 0,66 ; déduite : franche sur 04 et 47, absente sur 15) : 26 brins par touffes de 4, bouts alignés sur le bord de l'ouverture, qui ne passent jamais sur un chignon.
- **Mèches latérales** : 0 ou 1 large par côté (déduit : 04 en a 2, 15 aucune, 47 une), prolongées sous le bord du visage pour ne laisser aucun fond enclos.
- **Mèches folles** à angles stratifiés (pas groupées).
Contraintes jointes tirées des observés : `TOP_H` (sommet r − cy) et `OUTER_H` (c + r) — tirer r, c, cy indépendamment fabriquait des coins jamais observés (grand r + petit cy), détectés par la vérification.

## 5. Couches de vérification (`buns/verify.ts`, toutes sur la SORTIE)
1. **Géométrie** : anneau fini, non nul, **simple** (0 croisement d'arêtes), masses pleines simples, rubans de masse dans la masse.
2. **Anatomie** : jupe de tempe ≥ 0,05 H ; deux chignons + calotte (2-3 sommets) ; intervalle entre chignons mesuré sur les cercles ajustés ≥ 0,03 H ; jonction visage/masse (`verifyJointModel` sans le critère de lobe) ; frange au-dessus des yeux ; mèche latérale hors du centre du visage.
3. **Style** : 4 tons décroissants, largeur de ruban ≤ 0,047 H, + `verifyRibbonGeometry/Anatomy/Style` du moteur de rubans.
4. **Famille (espace des descripteurs)** : RANSAC sur le contour extérieur → r, centre, cy de chaque chignon ; (a) la mesure retombe sur la demande (le générateur fait ce qu'il dit), (b) r, c, cy, largeur hors tout, hauteur au-dessus du crâne restent dans `FAMILY_BOUNDS` (plages élargies des observés).
5. **Rendu** (`verify-render.ts`, famille `buns` ajoutée à `EXPECT`) : fond enclos, composantes, symétrie, teinte.
**Tests négatifs** (`hair-buns.test.ts`) : r = 0,45 → `family` ; jupe amincie → `anatomy` ; chignons qui se chevauchent → `anatomy` ; anneau en nœud papillon → `selfCrossings > 0`.

## 6. Défauts réellement trouvés PAR cette vérification (et corrigés)
- Anneau **non simple** sur 99 / 200 graines (bec de l'ouverture recoupant le flanc quand la frange change le bord) → bord reconstruit.
- Chignon **absent de la masse pleine** quand le dôme passe sous le disque (arc parcouru par le bas) → arc par le haut (rendu : chignons creux sur la graine 19).
- Jupe de tempe amincie à 0 par ma propre retouche (effilage 0,06) → 0,045 + rD ≥ 0,42.
- Coins r / cy et c / r hors observé → bornes conjointes. Mèches de frange dégénérées (< 0,03 H) sous un chignon → supprimées.
- Fonds enclos entre joue, oreille et mèche latérale (8 / 24 graines) → mèche prolongée sous le visage ; encoche de fond au coin de tempe → liseré de fond 0,05 H.

## Passe 28
Liens (couche d'accessoires à couleur propre), touffes / nœud et reflets rejoués : `HAIR-PASS28.md` ; reste à faire : `HAIR-PASS28-REMAINING.md`.

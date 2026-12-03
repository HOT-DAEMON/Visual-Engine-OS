# Itération 17 — alignement oreille / épaule, axe du cou vérifié, haut du cou sur 13 archétypes

> **Correction (itération 18)** : cette itération a mesuré sur une figure dont la tête regardait vers le DOS du corps à 45°, 90°, 135°, et son écart oreille – épaule a le mauvais signe (porion placé à −0,0335 U). Voir `BODY-JUNCTIONS-18.md` §2–§3 ; les valeurs ci-dessous ne sont plus la référence.
Part de `BODY-JUNCTIONS-16-REMAINING.md`. Planches et données : `artefacts/body-17/` (README). Reste à faire : `BODY-JUNCTIONS-17-REMAINING.md`. Reproduction : `scripts/artefacts-body-17.sh`.
Rien n'est actif par défaut : `torso.neckForward` (nouvelle option, défaut 0) et `neckForward` de `backFigure` (scripts) sont absents du rendu par défaut ; test d'égalité des volumes.

## 1. Ce qui était annoncé non traité, et ce qui est fait
| Point de l'itération 16 | État |
|---|---|
| Alignement oreille / épaule (épaule ≈ 0,12 h devant le pivot, sans référence) | mesuré sur 13 archétypes × 3 hôtes, corrigé en option (§2, §3) |
| Le bloc de cou de la tête 3D est-il centré sur son pivot ? | mesuré (§4) : approximativement oui, écart ≤ 0,045 h, aucune correction |
| Haut du cou mesuré seulement sur `adultMale` | 13 archétypes × hôtes 3 et 11 × 45°, 90°, 135° (78 cas) (§5) |
| Teinte hors face, hôtes féminins/âgés, marge de l'hôte 7 | NON traité (REMAINING) |
| `baby`, `child` : marche à l'arrière de la base du cou | NON traité (REMAINING) |

## 2. Mesure oreille / épaule
- Porion de la tête 3D : `ENGINE_FIT.zPorion` = 0,0335 U (constant pour toute personne, d'après `engine-fit.ts`) ; 1 U = hauteur de tête `h`. Acromion : `landmarks.get('acromion.R')` du corps.
- **Vérification sur l'image** (`scripts/body-17/overlay-markers.ts`, planche `01`) : le cercle du porion tombe sur le conduit de l'oreille rendu ; la croix de l'acromion tombe sur le sommet du deltoïde.
- Écart acromion − porion de profil (h, négatif = épaule devant l'oreille), identique à ±0,005 sur les hôtes 3, 11, 42 : `baby` −0,007 · `toddler` −0,019 · `child` −0,05 · `teenFemale` −0,077 · `teenMale` −0,079 · `adultFemale` −0,087 · `adultMale`, `thin`, `obese` −0,09 · `muscular`, `veryMuscular` −0,092 · `elderFemale` −0,129 · `elderMale` −0,134 (planche `04`).
- **Référence** : la ligne de plomb de la posture neutre (lobe de l'oreille à l'aplomb de l'acromion) est une convention de manuel d'anatomie, **pas une mesure faite sur une image du dépôt**. Cible retenue : écart 0. Tolérance de la vérification : 0,02 h (`EAR_SHOULDER_MAX_H`, un choix).

## 3. Correction : `neckForward`
- `torso.neckForward` (h, 0–0,2, défaut 0, `src/body/volume/neck.ts`) : le haut du cou avance de `forward × h` vers le visage, 0 à la base, même lissage que `neckLean`.
- `earShoulderForward(acromionZ, porionU, h)` (`src/body/head-back.ts`) calcule l'avance qui met le porion à l'aplomb de l'acromion ; `headForwardShiftX(yaw, forward, h, scale)` décale la tête d'autant (nul de face et de dos, `sin(lacet)` entre). `backFigure(…, { neckForward: 'auto' | nombre })` (scripts) applique les deux.
- Valeurs `auto` (h) : `baby` 0,007 · `toddler` 0,018 · `child` 0,047 · `teenFemale` 0,073 · `teenMale` 0,076 · `adultFemale` 0,082 · `adultMale` 0,086 · `thin` 0,084 · `obese` 0,086 · `muscular` 0,087 · `veryMuscular` 0,088 · `elderFemale` 0,123 · `elderMale` 0,126. Écart après : 0 pour les 39 cas (test).
- Visuel : planches `01` (adultMale, hôtes 11 et 3), `02` (six archétypes), `03` (tête entière à 45°, 90°, 135°). La tête avance au-dessus de l'épaule, le cou penche vers l'avant sans bord plat sous le crâne.
- **Découverte de signe** : dans l'image composée, l'avant du visage ET du corps est à gauche à lacet 90° ; pour le corps cela correspond à z décroissant (profondeur du torse à la hauteur de l'acromion de −214 à +140 px, silhouette de −211 à +138, `adultMale` hôte 11). Le commentaire de `vec3.ts` (« z vers l'avant ») n'y correspond pas. Non corrigé (REMAINING) ; `neckLean` et `neckForward` soustraient tous deux de z, ce que les mesures confirment.

## 4. Axe du cou : le pivot de la tête (hypothèse de l'itération 16)
- Bloc de cou de la tête (`neckSection`) : centre à z = −0,012 à −0,068 U selon l'hôte (3, 11, 42) et la hauteur (`scripts/body-17/head-neck-center.ts`) : légèrement devant le pivot.
- **Mesure directe sur image** (`neck-center-px.ts`, rangées à 0,04 / 0,07 / 0,10 h sous le menton, silhouette du bloc de la tête seule contre cou du corps seul) : décalage du cou du corps derrière celui de la tête, sans `neckLean` : +0,029 à +0,063 h (hôtes 3 et 42), +0,033 à −0,006 (hôte 11) ; avec `neckLean` 1 : +0,019 à +0,045 (hôtes 3 et 42), +0,014 à −0,013 (hôte 11). Hypothèse donc vérifiée à ≤ 0,045 h près ; le corps reste légèrement derrière.
- `neckLean` de 0,6 à 1 donne le même bord plat (5 px, hôte 3, 90°) : la marge de 5 px ne vient pas de l'axe. `neckLean` > 1 est refusé par le schéma (borné à 1) ; non essayé.
- Le bloc de cou de la tête est plus large que le cou du corps (166–201 px contre 152–169 px) : non traité, la tête n'a pas de bloc de cou dans la composition (`neck: false`).

## 5. Haut du cou : 13 archétypes (`neck-top-numbers.ts`, `data/necktop-*.jsonl`)
| Cas | Avant `neckForward` | Après (`auto`) |
|---|---|---|
| 90°, 13 archétypes × hôtes 11 et 3 (26) | suite max 6 px (`teenMale` h11, `obese` h3), 0 échec | suite max 6 px (`adultMale`, `muscular`, `veryMuscular` h11), 0 échec |
| 45° et 135°, mêmes cas (52) | suite max 2 px, 0 échec | suite max 2 px, 0 échec |
Seuil 8 px (`NECK_TOP_RUN_MAX`) : marge minimale 2 px, inchangée. Trois cas de l'hôte 11 passent de 3–4 px à 6 px avec l'avance.
- **Limite de la mesure** : décaler la tête de 0,2 h sans avancer le cou donne 4 px (< 8) : `neck-top` ne voit pas un décalage tête / cou (test). La cohérence de l'avance repose sur le calcul de `earShoulderForward`, pas sur cette mesure.

## 6. Couche de vérification (état)
| Cohérence | Vérifié | Non vérifié |
|---|---|---|
| Géométrie | bord plat du haut du cou, 78 cas ; décalage de silhouette tête / cou (mesure, pas de seuil) | décalage de tête sans cou (limite §5) ; continuité tête → cou → épaule |
| Anatomie | écart oreille – acromion ≤ 0,02 h (`verifyEarShoulder`, 39 cas) | valeur de la cible (convention, pas de référence du dépôt) ; cyphose âgée |
| Style | — (inchangé : teinte de face, itération 16) | ombrage du corps contre cel de la tête |

## 7. Essais non retenus
- Premier jet de la planche de contrôle : marqueurs insérés dans le mauvais `<svg>` (la tête 3D est un `<svg>` imbriqué) ; corrigé (dernière balise fermante).
- Test négatif « tête avancée sans cou fait dépasser le bord plat » : faux (4 px) ; remplacé par le négatif de `verifyEarShoulder` et la limite consignée en §5.

## 8. Tests exécutés (tous verts)
`body-17` (6 : formule et bornes, décalage de tête, défaut inchangé et base immobile, 13 archétypes × 3 hôtes avec négatifs, rendu de profil des hôtes 3 et 11, négatifs et limite) · `body-16` · `body-volumes` · `body-15` (23 à eux trois). `tsc --noEmit` : 7 erreurs, toutes hors des fichiers de cette itération (`artefacts-eyes-pass26.ts` 1, `artefacts-figure-perf.ts` 4, `hand-shot.ts` 1, `artefacts-pass13.ts` 1).

# Passe 35 — racine accrochée au crâne, fils volants qui se retournent, mesure de profondeur de la 06

Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md` (descripteurs au lieu de calques ; étiquettes **observé / déduit / inconnu**). Restes : `HAIR-PASS35-REMAINING.md`.
Famille touchée : « ondulés à frange rideau » (`wavybob`, `wavylong`) seulement. Les familles antérieures gardent leurs octets (test dédié).

## 1. Point de départ : une revue indépendante, puis un contrôle de ce qu'elle affirme
Un agent n'ayant jamais vu le projet a jugé les planches de la passe 34 (images seules, pas de code) : « casque de mannequin », silhouette en cloche, reflets en taches, pas d'ombre d'occlusion, aucun fil volant, dégradé uniforme.
Ses affirmations ont été **vérifiées avant d'être suivies** ; deux se sont révélées incomplètes ou fausses :
- « 15 à 30 fils de 0,5 à 1 px » : la mesure sur la 06 donne **17 crochets** de ≈ 0,008 H, pas des poils. Les fils ont été modélisés d'après la mesure, pas d'après la suggestion.
- « ombre d'occlusion absente aux endroits clés » : sur la 06 l'ombre de la frange sur le front ne fait que **0,01–0,02 H** (rapport 0,66 au bord). Un gradient large ne serait pas fidèle.

## 2. Mesures (`scripts/hair-grammar/measure-depth-06.py` → `artefacts/hair-pass35/data/measure-depth-06.json`)
Une image (réf. 06, 3D stylisée), repère de tête identique à `measure-pass33.py` (H = 326,6 px). Incrustations de contrôle : `artefacts/hair-pass35/depth-06-*.png`.
| Grandeur | Valeur | Étiquette |
|---|---|---|
| Contours hair→hair retenus | 7 305 (loin de la silhouette et du visage) | observé |
| Marche de luminance au bord d'une masse (L* sombre / clair) | ×0,77 (contraste faible, n = 5 488) ; ×0,65 (moyen, 1 536) ; ×0,57 (fort, 281) | observé |
| Zone sombre qui suit le bord | minimum ×0,53 ; **se résorbe** (plateau ×0,91) en **0,031 H** | observé |
| Ombre de la frange sur le front (peau) | ×0,66 au bord, ×0,89 à 0,009 H, ×0,98 à 0,018 H (20 colonnes) | observé |
| L* moyenne par zone de cheveux | calotte 32 ; côté gauche 30 ; côté droit 35 ; sous les oreilles 30 ; pointes 40 | observé |
| Fils volants rattachés à la masse (étendue ≥ 0,03 H) | **17** ; étendue médiane 0,074 H, p90 0,103, max 0,154 ; largeur ≈ 0,008 H | observé |
| Répartition des fils | ourlet (t ≥ 0,8) 9 ; tempes (t < 0,4) 7 ; côtés 1 ; gauche 12 / droite 5 | observé |
| Enroulement des crochets, couleur sous 1 px | — | déduit / inconnu |
**Limites assumées** : une seule image ; seuil de largeur ≈ 6 px (les fils plus épais comptent dans la masse, les plus fins ne sont pas vus) ; les profils sont des médianes, jamais une mesure par mèche.
**Conséquence pour l'ombre portée (passe 34)** : la largeur `castD` (0,020–0,036 H) est **compatible** avec l'observé (0,031 H). Le contraste (`castA`, `castGray`) n'a **pas** été comparé au rendu : il reste déduit.

## 3. Racine accrochée au crâne (`sleek/outline.ts`, `curtainLocks`)
Défaut vu au rendu (graine 3) : deux petits coins carrés aux tempes. Cause : la racine de la mèche externe était centrée à `rD − 0,045` alors que sa demi-largeur (0,041 H) dépassait encore l'ellipse du crâne.
Correction (famille ondulée seulement, `S.wavy`) : le bord extérieur de la racine reste dans l'ellipse du crâne à sa hauteur, marge 0,006 H.
Mesure (40 graines × 2 longueurs, hauteurs au-dessus de l'équateur) : dépassement moyen **0,033 → 0,012 H**, maximum **0,063 → 0,034 H**. Le maximum résiduel vient de l'évasement de la mèche (largeur maximale à u = 0,3), pas de la racine.

## 4. Fils volants (`sleek/strays.ts`)
Descripteur `StraySpec` = `{ n, len, curl, skew, hem }`, tiré **en dernier** dans `sampleWavy` (la géométrie des graines précédentes ne bouge pas). Plages (`STRAY_RANGES`) élargies autour des mesures, jamais ajustées dessus : n 8–18, len 0,055–0,10, curl 0,9–2,2 rad, skew 0,3–0,75 (06 : 0,71), hem 0,45–0,62 (06 : 9/16).
Placement par descripteurs : repère (point, tangente, normale, largeur) d'une mèche de rideau via `frameAt` ; naissance sous le bord extérieur de la mèche (la racine est cachée par la matière) ; ourlet = u ∈ [0,84 ; 0,98], tempe = mèche la plus externe, u ∈ [0,04 ; 0,28] ; direction et sens d'enroulement variés (un fil sur quatre s'enroule vers l'extérieur) pour éviter les peignes de crochets identiques constatés sur la première planche.
Source unique des tracés : `strayPaths` (lue par le rendu `strayRibbons` ET par `verifyWavy`).

### Défauts trouvés par la couche de rendu pendant le travail (tous corrigés dans le générateur, jamais dans le test)
1. « 54 px de fond enclos » (wavybob, visage 321, graine 2) : un crochet qui se recolle à la masse referme une poche → contrainte de marge 0,016 H sur la seconde moitié du fil.
2. « 69 px » puis « 475 px » : deux fils d'un amas se frôlent ; la marge ne comptait que les rideaux, pas la calotte ni la frange ; des fils d'ourlet partaient droit vers le bas puis s'enroulaient **sous** l'ourlet devant la nuque → séparation mutuelle (0,025 H), toute la matière dans la marge, excursion vers l'extérieur ≥ 0,015 H et retour ≤ 0,02 H en deçà de la racine.
3. Un test d'excursion trop strict de ma part (le crochet qui revient est légitime) : assertion corrigée sur la vraie propriété.
Un fil rejeté est **tiré à nouveau ailleurs** (jusqu'à 30 essais) : sans cela seuls 32 % des fils demandés survivaient et `n` aurait menti.

## 5. Couche de vérification (`wavy/verify.ts`, `verifyWavy`)
- FAMILLE : les cinq grandeurs de `StraySpec` dans leurs plages.
- STYLE : au moins 3 fils émis (sinon « silhouette fermée »).
- GÉOMÉTRIE : points finis, axe sans boucle.
- ANATOMIE : étendue ≤ 0,2 H (max mesuré 0,154), aucun point sur le visage.
Tests : `tests/hair-pass35.test.ts` (9, dont tests négatifs et déterminisme). Ensemble : 16 fichiers, **357 tests** verts (`wavy`, `sleek`, `bob`, `cast`, `render-verify`, `pass32`, `hime`, `buns`, `braid`, `twin`, `color`, `v2`, board, intent).

## 6. Résultats chiffrés
- Fils émis / demandés : 88 % (carrés), 91 % (longs) sur 40 graines chacun ; ≈ 11 fils par tête (06 : 17).
- 3 têtes sur 400 (longs, graines 68, 89, 165) sortent sous 3 fils : signalées par le vérificateur, non corrigées (cf. restes).
- Artefacts : `artefacts/hair-pass35/01-avant-apres-tetes.png` (4 têtes entières, avant/après), `02-zoom-tempes.png`, `heads/` (têtes recadrées), `depth-06-masques.png`, `depth-06-fils-volants.png`. Script : `scripts/hair-grammar/artefacts-pass35.py`.

## 7. Essai écarté
Allonger la portée du reflet des mèches ondulées (`hlSpan` 0,3 → 0,5) : reflets plus gros mais toujours en **ovales isolés**, pas d'amélioration → valeur d'origine restaurée.

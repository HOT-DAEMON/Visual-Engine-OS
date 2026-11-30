# Reste à faire après la passe 15, par composant

Bilan : `HAIR-BOARD-ROWS.md`, `HAIR-RENDER-VERIFY.md`. Reprend `HAIR-REPR-REMAINING.md` (inchangé pour ce qui n'est pas cité ici).
Statuts : FAIT · PARTIEL · NON FAIT (raison) · DÉCIDÉ DE NE PAS FAIRE (raison). Rien n'est « fait » sans preuve (tests, planches, JSON).

## Extraction
- Cellules 05-10 et 12 : FAIT (comptes exacts testés). Cellule 11 (presque de face) : NON FAIT (aucun contour lointain : `fitYaw` n'a pas de repère ; demande une autre règle d'ancrage).
- Cellules 05-12 sont des trois-quarts à œil proche à droite (`imageRight`) ; une référence à œil proche à gauche n'a pas été essayée (`engineLandmarks` et le signe de `faceContourU` en dépendent) : NON FAIT.
- Références 28, tresses (09/33/55), queue (12), chignons (15/21/47/48) de `references/hair` : NON mesurées (fond noir ou cheveux sans contraste ; segmentation absente, dépendance non acceptée sans accord).
- Petits crochets de nuque restants sur 06, 07, 09 : NON corrigés (traits de nuque classés cheveux).
- Taches de ton à bord plat (front de 09, plus discret 05-07) : PARTIEL. Cause : polygone de peau à bord horizontal ; essai `tone_near_hair_px = 3` : bord réduit mais gris intérieurs perdus (fidélité) ; non retenu. Piste : exclure la peau par le contour réel de la frange plutôt que par un polygone.
- Bouts de mèches coupés au bord inférieur de la cellule (04, 12) : NON FAIT (extension de cellule impossible sans pixels).

## Restitution dans le moteur principal
- Similitude seulement (échelle + translation). Le nez du moteur est plus haut que celui des références (≈ 0,09 U contre 0,19-0,22 U) : une frange recouvre le nez (01, 05, 10). NON FAIT : recalage anatomique par morceaux (v) entre les repères yeux / nez / bouche / menton ; exige de transformer les chemins, pas un `<g transform>`.
- 2D plat, pas de rotation des cheveux (lacet ± `contourTolU`, sinon repli procédural) : NON FAIT. Roulis, tangage, vent : non validés.
- `renderHair` : assemblage complet de `HairGeometry` (`base`, calotte, limites, côtés) : NON FAIT (la restitution rend `front` seulement).
- Réf. 02 à −75° (limite du moteur) : masse noire lourde et boucle d'oreille : NON corrigé (aucun contrôle ne la voit : à ajouter, part d'encre sombre).
- Trait gris près de la mâchoire sur 03 : NON identifié.

## Hybride
- Masses → mèches : FAIT (`solidsToLocks`). Sens racine → pointe, racine 3D, profondeur, trajectoire : NON FAIT (`rootKnown` / `depthKnown` restent `false`).
- Les mèches de masses se superposent aux mèches de rubans (mêmes zones couvertes deux fois) : pas de dédoublonnage. NON FAIT.

## Vérification du rendu
- 15 cas sur 44 en échec (liste dans le test) : défauts réels, pas assouplis.
- Le bord rectiligne ne voit pas les taches de ton à bord plat (0,09-0,14 H) ; seuil 0,22 H : NON resserré (il flaguerait aussi des bords de coupe légitimes).
- Pas de contrôle de ressemblance stylistique à une référence, ni de contrôle sur le roulis / tangage : NON FAIT.

## Nouvelles coiffures procédurales
- Pompadour, ondulée balayée, frange étagée comme FAMILLES procédurales (`FamilySpec`) : NON FAIT. Raison : le peintre procédural est visiblement plus grossier que la restitution fidèle (comparer `02-...png` à `01*.png`) ; ajouter des familles sans améliorer le peintre donnerait des coupes moins belles que les références restituées. Les statistiques de rubans (`HAIR-GRAMMAR-STATS.md`) n'alimentent pas encore ces familles.

## Dette préexistante (non traitée)
`tousled` régénéré ≠ profil committé (écart préexistant, vérifié) ; délais de 30 s de `hair-engine-part` / `hair-engine-art` ; TS2307 `/tmp/orig/...`, TS6133 (`hand-shot.ts`, `artefacts-pass13.ts`, `eye-pass23-follow.test.ts`).

## Sécurité
Le jeton GitHub collé en clair dans la conversation doit être RÉVOQUÉ (remplacer par un jeton limité au dépôt). Il n'est écrit dans aucun fichier, config git, commit ni mémoire.

# Itération 11 — ce qui reste

Part de `BODY-JUNCTIONS-11.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-11/`.

## Deltoïde
- **Fentes dures à la jonction deltoïde/bras** sur `veryMuscular` (deux ouvertures sombres à l'extrémité basse, planche `01-deltoide-profil-apres-veryMuscular.png`) : elles existent AUSSI sans les enveloppes (`DROP=deltoid-wrap`), elles ne viennent donc pas des enveloppes ; non traitées.
- **Style des enveloppes NON prouvé** pour `baby`, `toddler`, `child`, `thin`, `obese`, `elderMale`, `elderFemale` : les enveloppes n'y sont pas dessinées (palier 2 non atteint), le contrôle de croissants y est « non applicable » ; la masse seule n'a pas de mesure de croissants.
- **Mesure coûteuse** : ≈ 16 s par archétype (deux rendus à 2400 px). Elle n'est PAS dans `verifyJunctions`, seulement dans `tests/body-11.test.ts` (3 archétypes + négatif). Les 10 autres archétypes ne sont pas mesurés.
- Seuil à 0,75 % posé sur 4 archétypes seulement (marges ≈ 0,2 point).

## Relief du dos
- **Gain modéré** : à pente 0,7 le relief reste discret ; une pente de 1,0 (plus lisible) fait échouer `relief-soft` sur 3 archétypes. Pour aller plus loin il faut élargir les formes (largeur des lignes, `edge` des polygones) plutôt que la pente, non essayé.
- **Aucune mesure d'amplitude fiable** (l'énergie moyenne avec/sans relief est insensible) : le gain n'est prouvé que par les images `02-dos-*`.
- **Marge faible** : `relief-soft` de `veryMuscular` 65,4 pour un seuil de 66.
- **Comparaison à une photo de dos : toujours absente.** `ref-01` (vue de dos d'un mannequin stylisé) montre des formes de dos bien plus tranchées que celles du moteur ; elle n'a pas été mesurée.
- Grand dorsal en « sabres », angle inférieur de l'omoplate, losange du trapèze inférieur : non revus.

## Tête de dos

> **Mise à jour itération 12** : le constat « cou d'enfant plus long que celui de l'adulte » ci-dessous est un effet de mesure (seuil +50 % = raideur de l'épaule) ; à +25 % les 13 archétypes ont le même cou (celui de l'hôte). Voir `BODY-JUNCTIONS-12.md` §1 et `-12-REMAINING.md`.
- **Moteur dédié absent** : la tête de dos est la tête 3D du pipeline recalée sur le corps ; elle a le style cel de `head_3d` (contours, cheveux), pas le rendu ombré du corps. Le raccord nuque/cou reste une rupture de rendu visible (`05-raccord-nuque-avec-cou-remonte.png`), seulement plafonnée à 95/255.
- **Cou du corps remonté pour la vue de dos seulement** (0,12 h) : le cou est donc plus haut de dos que de face. Le remonter dans toutes les vues est justifié anatomiquement (la base du crâne est au-dessus du menton) mais change les empreintes de tous les rendus : non fait.
- **Cou trop long et fin chez `baby`, `toddler`, `child`** vu de dos (planche `04-tete-de-dos-baby.png`) : non corrigé. Mesuré (`scripts/body-11/neck-len.ts`, longueur de cou visible depuis la coupe jusqu'au premier élargissement > 1,5 × la largeur du cou, en hauteurs de tête visibles) : adultes 0,39–0,43, aînés 0,41–0,46, enfants 0,47–0,49 (baby 0,49) : l'enfant a un cou PLUS long que l'adulte, l'inverse de la réalité. Régler la remontée de cou (0,12 h) ne suffit pas (au mieux ≈ 14 unités sur 49) : la longueur vient du corps, pas du raccord. Aucun contrôle ajouté : le dépôt ne contient aucune référence mesurée de longueur de cou d'enfant pour fixer une borne, et je n'en invente pas.
- **Rapport tête/épaules** : 0,45 pour adultFemale/teenFemale (≈ 0,38–0,42 attendu), 0,34 pour veryMuscular ; la même tête hôte sert à tous les archétypes. Les seuils sont des bornes de bon sens, pas un calage anthropométrique.
- **Recalage vérifié par superposition sur 3 graines seulement** (planches `06`), pas par un contrôle automatique à lacet 0.
- Un seul hôte (graine 11) dans les tests ; une seule coiffure ; oreilles et occiput de dos non comparés à une référence. Pas de vue de dos à lacet ≠ 180° (trois quarts arrière).
- Figure complète : la planche `03` est coupée aux pieds (cadre 760 px).

## `baby` : bande ±12° avant 4 ans
Non traitée. Aucune référence mesurée dans le dépôt ; je n'en ai pas inventé.

## Mains (ref-05) et autres restes de l'itération 10
Non touchés dans cette itération : voir `BODY-JUNCTIONS-10-REMAINING.md` (doigts encore en cylindres segmentés, losanges, pouce, seuils de pixels sur la main L seule).

## Dette de tests

> **Mise à jour itération 12** : `body-legs3d` corrigé (les « trous » étaient les doigts, voir `BODY-JUNCTIONS-12.md` §3) ; `figure-layers` régénéré à nouveau ; la suite du corps/cou et le reste du dépôt ont été exécutés (résultats dans `BODY-JUNCTIONS-12.md`, §Tests).
- `tests/body-legs3d.test.ts` (« teenMale : aucun échec, 3 couches présentes ») échoue AUSSI sans les modifications de cette itération : non investigué.
- `tests/figure-layers.test.ts` : 6 des 7 empreintes étaient périmées avant l'itération (cause inconnue : empreintes jamais régénérées, ou variance d'environnement). Régénérées ici, donc l'identité « couches ≡ monolithique » n'est plus vérifiée contre un état antérieur à l'itération.
- Seule la suite du corps/cou a été relancée ; la suite complète du dépôt n'a pas été exécutée.

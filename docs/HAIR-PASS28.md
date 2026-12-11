# Passe 28 — liens, touffes / nœud, reflets rejoués (famille « chignons jumeaux »)

Suite de `HAIR-PASS27-REMAINING.md`. Ce qui reste **non fait** est dans `HAIR-PASS28-REMAINING.md`. Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md` (observé / déduit / inconnu, descripteurs plutôt que calques, 4 systèmes séparés).

## Critique de la demande, avant tout
1. **« Touffes irrégulières, nœud de 15 »** — l'hypothèse de départ (la silhouette de 15 est irrégulière) est **fausse à la mesure** : creux de convexité 0,07–0,10 r pour 15, 0,06 r pour 04 (bruit de segmentation), solidité 0,94–0,95 contre 0,96. La silhouette ne sépare presque pas les deux ; le « nœud » vit **à l'intérieur** (mèches qui s'enroulent autour de 2–3 lobes et se croisent). Implémenté donc en deux effets : lobes de faible amplitude sur le contour (plage = creux observés) **et** bobinage intérieur par touffe + cordes (ce second est une lecture à l'œil : *déduit*). Un seul chignon noué observé (15 : 3 et 2 lobes) → **provisoire**.
2. **« Les liens »** — un lien n'est pas du cheveu : vert sur noir (04), rose sur lavis gris (15), or sur blond (47). La passe 27 le peignait avec la palette des cheveux (`bunTie`, placeholder sombre) : c'était faux par construction. Il devient une **couche d'accessoires à couleur propre** (`RibbonProfile.accessories`), séparée des cheveux.
3. **« Les reflets ne sont pas rejoués »** — un reflet est de la **lumière**, pas une pièce de couleur : il suit la teinte des cheveux. Rejoué donc en gris passé par la palette (`Accessory.gray`), pas en couleur fixe. La teinte des reflets mesurée (`dHue`, ±20°) n'est **pas** rejouée (dit, pas caché).
4. **« Le trois-quarts n'est pas vérifié »** — plus grave que « non vérifié » : l'hôte (`hair-reference.ts`) ne restitue une représentation de face **qu'à lacet < 1°** ; au-delà, repli sur la coiffure procédurale. Le 3/4 est **non supporté**. Le corriger demande un modèle de pose du volume du chignon + un crochet hôte : **hors de cette passe** (voir REMAINING), au lieu d'un faux « vérifié ».
5. **« Utiliser TOUTES les images »** — les 3/4, rognées, sans visage (12, 21, 48, 65, 33, 55) n'ont pas été mesurées ici : sans modèle de pose, une mesure en 3/4 reviendrait à *inventer* de la 3D. Marquées `inconnu`, pas estimées.
6. **« Vérifier dans l'espace des descripteurs »** — fait pour les trois nouveautés, **sur la sortie** (contour, pièces peintes), pas sur la spécification. Un test négatif a révélé qu'une première version relisait la spécification : corrigée (le contour mesuré est celui de `P.solids[0]`).

## Mesures (pixel, `scripts/hair-grammar/`)
`measure-bun-shape.py` (forme du chignon) et `measure-bun-ties.py` (liens) → `artefacts/hair-pass28/measure/ref{04,15,47}-*.json|png`.

| Réf. | Chignon | Solidité | Creux ≥ 0,06 r | Lien : couleur | angle / rayon (r) | pièces |
|---|---|---|---|---|---|---|
| 04 | G observé | 0,957 | 1 (0,061) | `#6b913e` perles | −80° / 0,31 | 5 |
| 15 | G observé | 0,938 | 1 (0,083) | `#d07489` bande | −148° / 0,43 | 2 |
| 15 | D observé | 0,954 | 2 (0,069 ; 0,101) | `#c27087` bande | −133° / 0,75 | 1 |
| 47 | refusé (coupé) | 0,917 | — | or `#e7af49` (lecture manuelle) | **inconnu** | — |

Pour 47 la segmentation automatique capte le fond jaune : géométrie du lien **refusée**, seule la couleur (composantes dorées isolées) est conservée. 04 D refusé (coupé par le cadre). Le disque RANSAC de 15 est mal centré : le profil radial ρ(θ) était pollué, d'où le passage aux défauts de convexité (indépendants du centre).
Reflets : les 4 références déjà mesurées (16, 38, 04, 07 ; 18 en est dépourvue → 20 % d'absence dans la famille), plages par `widenBounds`.

## Code (additif)
- `ribbon.ts` : `Accessory` + `RibbonProfile.accessories?` (absent → rien ne change, scène identique octet pour octet) ; `ribbon-scene.ts` : `accessoryMarkup` (peint après les rubans ; `fill` propre ou `gray` → palette) ; `repr/verify.ts` : le compte structurel tient compte des pièces.
- `buns/ties.ts` : 3 genres (perles, bande à plis, anneau à rivets), couleur parmi les 4 observées ± clarté ; **le genre × couleur est libre (déduit)**.
- `buns/knot.ts` : `lobeScale` (sommets sur le disque, creux vers l'intérieur, bouts exacts), spirales par touffe, cordes. `lump` plafonné à 0,15 × `lobeAmp` pour les chignons noués (sinon la sinusoïde masque les creux).
- `buns/highlights.ts` : lentilles groupées en paquets de ~4 le long d'une mèche, 1–2 lentilles emboîtées selon la dureté, gris = ton local + marche (dL), ≤ 240. Longueur / largeur corrigées du biais de mesure (×1,25 / ×1,41, mesuré sur 300 graines).
- Tirages **séparés** (`prng(seed·977+13)`) : les graines de la passe 27 donnent le même chignon qu'avant.

## Vérification
`buns/verify-extras.ts` (appelé par `verifyBuns`) : GÉOMÉTRIE pièces finies et simples ; ANATOMIE lien sur un chignon, dans la masse, hors ouverture du visage, reflet dans la masse ; STYLE reflet plus clair que le ton couvert (gris 120–240), teinte de lien à ≤ 40° d'une teinte observée ; FAMILLE creux mesurés = `lobes − 1`, reflets mesurés en retour (part, longueur, largeur, part en haut) dans les plages observées.
Rendu (`lib-render-verify.ts`) : les pixels des accessoires sont **exclus** de l'accord de teinte et des statistiques de luminance, et comptés (`accShare` ≤ 20 %). Sans cela, 17 / 24 graines étaient faussement en défaut (teinte dispersée). Résultat : **96 / 96** sans défaut (4 familles × 24 graines).
300 graines : 0 défaut de modèle. Tests : `tests/hair-pass28.test.ts` (17, dont 3 groupes négatifs) + `hair-buns` (13) verts.

## Artefacts
`artefacts/hair-pass28/` : `contact-sheet-12-seeds.png` (tête entière), `features-lobes-ties-highlights.png`, `compare/ref-vs-generated.png`, `measure/`. Contrôle visuel : ressemblance **partielle** — liens et touffes lisibles, reflets en feuilles un peu « confettis », chignons restent plus lisses que 15 ; le blond rend saumon sur la palette hôte (hors périmètre).

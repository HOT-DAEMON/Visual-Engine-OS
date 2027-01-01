# Passe 53 — rotation, gravité, inertie

Code : `src/hair-grammar/sweep/turn/`. Vue d'ensemble : `HAIR-PASS53.md`. Principe (cf. Rivers et al.,
« 2.5D cartoon models », 2010) : des dessins 2D déplacés par une profondeur, sans maillage visible.

## Modules
| Fichier | Rôle |
|---|---|
| `space.ts` | pose, matrices tête et caméra, projection, enveloppe du dessin, profondeur cachée |
| `hang.ts` | ce qui pend : gravité, section des mèches, retard (inertie), crâne et cou non traversés |
| `clip.ts` | découpe d'un anneau en morceaux, soudure des morceaux |
| `turn.ts` | déplacement des pièces, dégradés, glissement du reflet, ordre de peinture, flancs, silhouette |
| `rear.ts`, `side.ts` | le dos et les flancs, DESSINÉS dans la grammaire du moteur |
| `scalp.ts` | cuir chevelu : lisière, mèches racines, reflet de calotte |
| `top.ts` | la vue de dessus, DESSINÉE : épi, raie, mèches rayonnantes, anneau de reflet, bord en pointes |
| `under.ts` | la vue de dessous, DESSINÉE : couronne de pointes, cadre sombre autour du visage |
| `tidy.ts` | aucune miette détachée, aucun petit jour fermé dans la masse |
| `mannequin.ts`, `scene.ts` | tête de construction et scène SVG |
| `motion.ts` | ressort amorti : la pose que suit la chevelure libre |
| `verify.ts` | contrôle d'une pose |

## Pose
`yaw` (lacet), `pitch` (tangage, > 0 menton levé), `roll` (roulis, > 0 sens horaire), appliqués dans cet ordre
sur les axes du monde ; `elevation` et `azimuth` pour la caméra ; `persp` (distance, sinon orthographique) ;
`pivot` (centre de la tête par défaut, `NECK_PIVOT` fourni). La caméra ne change pas la gravité.

## Profondeur cachée
À chaque hauteur `t`, l'enveloppe du dessin donne un bord gauche et un bord droit ; la section est une ellipse.
Un point d'abscisse relative `u` reçoit `z = ±b·√(1−u²)` (face avant, face arrière). Les deux moitiés se
rejoignent exactement sur le contour dessiné. De face, `(s, t)` est inchangé.

## Gravité
Au-dessus de la hauteur d'attache la chevelure tourne avec le crâne. Dessous, chaque fil quitte la direction de
la tête pour rejoindre le bas du monde, par une courbe continue sur la sphère ; tête renversée il contourne le
crâne par l'extérieur et l'attache remonte vers la calotte. La section (largeur, profondeur) pivote avec le fil
tant que la tête n'est pas renversée ; au-delà elle est **cisaillée** (seule la composante le long du fil se
retourne), ce qui évite d'intervertir l'avant et l'arrière.

**Épaisseur.** Tête couchée, la largeur gauche-droite devient verticale et la retombée se réduisait à un fil
(aire 0,65 à roulis 90° contre 0,84 de face). La part avalée par l'axe de chute se rouvre à l'horizontale
(`BODY`), racines comprises : 0,82. Passé le quart de tour vers l'envers, gauche et droite doivent s'échanger ;
l'ouverture s'éteint plus tôt près de la racine que vers la pointe, la mèche se vrille comme un ruban, et à
l'instant de la vrille (vers 110°) elle se plie en deux au lieu de tomber sur une ligne (`FOLD`).

**Étagement (tête couchée).** Avec une attache à la même hauteur d'un côté à l'autre, les fils tombaient dans le
même plan et la nappe se pinçait en ruban entre 50° et 130° de roulis. La hauteur d'attache varie désormais avec
l'abscisse (`STAGGER`), le sens s'échangeant vers 115° ; à la vrille, les bords s'attachent plus haut que le
milieu (`SPLAY`). L'effet est pondéré par la composante latérale de la gravité : nul de face et en tangage pur.
Il ne vaut que pour un visage resté de face (il s'éteint vers 37° de lacet ou de tangage) : appliqué au-delà, la
retombée sortait du cadre et couvrait le visage. Aire `checkPose` (graine 2) à roulis 100° : 1,02 → 1,82 ; à 90° :
1,35 → 2,09 ; élargissement revu à l’œil sur les graines 1, 3, 5 et 8 à 70° et ±100°.

**Le crâne n'est pas traversé.** Un fil qui tombe à travers la tête ressort par SON côté (l'arrière par
l'arrière, l'avant par l'avant) depuis un centre décalé. Poussés depuis le centre, deux fils voisins partaient à
l'opposé et une nappe se tendait en travers du visage.

**La moitié arrière passe derrière la tête** (`headClearance`, `mannequin.ts`). Elle est découpée là où la
tête la précède ; la découpe suit une distance continue, donc la silhouette du crâne, sans dents. De plus elle ne
passe jamais sur le VISAGE tourné vers nous, quelle que soit sa profondeur calculée : tête de face (menton levé
compris) toute la silhouette est protégée ; tête tournée de côté, le visage seul, car sur le flanc du crâne elle
passe bien devant.

**Ourlet de profil** (`side.ts`). Le flanc s'arrêtait avant le bas : de profil on ne voyait que les pointes de
face et de dos par la tranche. Quatre mèches effilées par flanc descendent jusqu'en bas ; elles grandissent avec
la part de flanc découverte (aucune transparence).

**Mannequin vu de dessous.** Épaules derrière la tête, base du cou, mâchoire, dessous du nez. De profil, le nez
dépasse de la silhouette.

Loin du crâne, la chute prend des normales de **rideau** (vers le dehors d'un axe vertical) : le dos ne
s'allume plus d'un coup entre 90° et 100° de tangage.

## Inertie
`swing(trajectoire, images, fps, {stiffness, damping})` rend, image par image, la pose de la tête et la pose en
retard. La partie libre pivote en partie vers la pose en retard, d'autant plus qu'elle est loin de l'attache
(angle borné). La chevelure traîne au départ, dépasse à l'arrêt, puis se pose.

## Peinture
1. trait de silhouette, traits du fond, petits jours rebouchés, fond sombre du volume, envers ;
2. mannequin (le cou sous le menton tant que le visage nous regarde) ;
3. cuir chevelu (retiré derrière les épaules ; son reflet ne descend jamais sous la lisière) ;
4. trait de silhouette, limité à la tête et aux épaules, bandes de flanc, bouchon de calotte ;
5. moitié la moins regardée, puis moitié la plus regardée ;
6. vue de dessus, quand le sommet se tourne vers le lecteur (fondu court vers 40–50°, nulle de face) ;
7. les miettes détachées sont effacées, les petits jours rebouchés.

**Changement de dessin.** Au-delà d'environ 70° de contre-plongée, la vue de dessous REMPLACE les précédentes,
comme un animateur change de dessin : empilées par la tranche, les pièces de face et de dos faisaient un
enchevêtrement troué. Le passage est franc (pas de fondu, qui doublerait le trait).

Tête renversée, les reflets et les grands plans d'ombre s'atténuent (ils s'empilaient en transparence).

**Sous le crâne (tête couchée vue de profil).** La moitié tournée vers le sol restait collée jusqu'à la nuque et
tous ses fils lâchaient à la même latitude : la tête couchée portait un nœud et une queue pincée. Cette moitié se
décroche désormais dès la calotte (`UNDER`), sauf aux bords partagés avec l'autre moitié. Réservé aux **têtes
tournées de côté** : nul de face, et nul quand seule la caméra tourne (la forme ne dépend que de la pose de tête,
jamais de la caméra). Sans cette limite, menton levé vu de face, le revers de la nappe apparaissait en grande
langue sombre. Graine 2, jugé à l'œil.

## Vérification
`checkPose` poche la chevelure de devant sur une grille et rend : `out` (coordonnées non finies ou hors
cadre), `scalp` (surface chevelue du crâne tournée vers nous et couverte, cuir chevelu compris), `cover`
(calotte couverte par les seules pièces dessinées), `face` (part du visage couverte), `area`, `scraps`
(morceaux détachés restants), `bbox`.

Limite : `scalp` garantit « jamais de peau nue là où poussent les cheveux », pas la beauté ; `cover` est la
mesure qui voit un trou dans les pièces dessinées. Ni l'une ni l'autre ne détecte une forme laide.

Balayage final (`scripts/hair-grammar/verify-turn-pass53.ts`, 4 527 poses) :

| Mesure | Résultat |
|---|---|
| `out` > 0 | 0 pose |
| `scalp` | mesuré sur 4 069 poses ; 33 sous 0,95 ; minimum 0,43 (caméra de dessous −70/−90, très peu de points de crâne visibles) |
| `cover` | 30 sous 0,95 ; 7 sous 0,80 ; minimum 0,33 |
| `area` | 0,58 à 2,22 (les minima : caméra de dessous −70/−80) |
| plus grand saut d'aire relatif par axe (pas de 10°) | lacet 0,07 ; tangage 0,13 ; roulis 0,41 (−110→−100 et 110→120) |
| paires de poses voisines (7 776) | saut médian 0,035 ; 157 au-delà de 0,25 ; 9 au-delà de 0,40 |

Les sauts de roulis viennent du changement de régime de retombée (`docs/HAIR-PASS53-REMAINING.md`). Avec
l'étagement, 9 poses (roulis 110°, lacet ou tangage faible) ont plus de 10 points de visage couvert en plus
(0,14 → 0,29 en roulis pur) et 5 en ont moins. Les poses hors de sa zone reprennent les mesures précédentes : leur
géométrie est identique par construction.

Tests : `tests/hair-pass53.test.ts`.

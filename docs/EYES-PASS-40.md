# Yeux — passe 40

Reprise des constats visuels du commanditaire : caroncule « boule », canthus interne absent sur certaines formes, pli inférieur incomplet, plis doublés / triplés, bords de bulles noirs (réf. 07), iris de la réf. 10 infidèle.
Chaque conclusion est **mesurée** (script, test, artefact) ; ce qui n'est pas résolu est dit en § 8.
Artefacts : `artefacts/eyes-pass40/` (planches, comparaisons réf. / moteur, `verification-g-a-s.json`) ; script `scripts/artefacts-eyes-pass40.ts` ; tests `tests/eye-pass40.test.ts`.

## 1. Bulles de glace (réf. 07) : le bord n'est pas noir

Mesure au pixel : profil radial moyen (72 directions) de 6 bulles de `07.jpg`. Le bord (0,98 à 1,06 du rayon) est **plus clair** que l'intérieur (0,5–0,7) et que l'extérieur (1,2–1,4), de +8 à +50 de luminance ; teinte blanc froid verdâtre translucide, jamais noire.
Cause : `crispBubble` (passe 28) dessinait un contour extérieur `darken(pal.edge, 0.9)` en lisant la réf. comme « contour sombre franc ».
Changement (`src/render/eye/iris-crystal.ts`) : liseré clair `mix(lighten(light), #e8fbf6)` d'épaisseur `rim`, fine ombre de réfraction (arc interne côté lumière, teinte d'iris), caustique conservée, une bulle sur trois « lentille » à intérieur assombri (réf. : 103 pour 133 autour). Le trait pointillé n'existant pas dans la liste blanche d'attributs SVG, l'ombre est un arc.
Preuve : `eye-pass40` — bord > intérieur et > extérieur pour 3 réglages (rayon, `rim`, `crisp`) ; `eye-pass11` — pas plus de pixels sombres avec `crisp`, davantage de pixels clairs.

## 2. Caroncule : un corps adossé au canthus, plus une boule

Constat : ellipse `caruncleOf` posée à t = 0,07, centrée dans le coin, sans lien avec les bords libres.
Anatomie retenue : monticule du lac lacrymal, adossé à l'angle où les deux bords libres se rejoignent ; il touche haut ET bas, seul son bout latéral est libre et arrondi.
Modèle (`src/geometry/eye/caruncle-body.ts`) : **demi-ellipse centrée sur le canthus**, demi-hauteur ≥ demi-ouverture locale × 1,12, longueur = **largeur mesurée 2·rx** (passe 33 : 0,365 R sur 10b), plafonnée à 0,15 × 0,95 w. Le clip de l'ouverture en fait un coin rempli à bout arrondi.
`inner.position` reste consommé : il fait glisser le centre de la demi-ellipse le long de l'axe (vers le globe ≤ 0,5 × longueur, vers le nez ≤ 0,3), relativement à la position 0, qui rend comme avant (test `eye-pass29` : −1 contre 1 change les pixels).
Pourquoi 2·rx et pas l'ancrage : la distance |cx − canthus| vaut de 0,26 à 4,1 rx selon l'enveloppe (`diamond_v2` : 4,1) ; elle ne peut pas porter la largeur.
Rendu (`src/render/eye/caruncle-render.ts`) : dégradé le long de l'axe (creux sombre côté nez), ombre de paupière sur le tiers haut, deux lobules, sillon avec la plica sur le bout libre, reflet humide ; `relief` (EYE-02C) garde son sens (liseré, modelé côté opposé à la lumière, reflet plus fort). Fini plat : aplat + sillon.
Preuve : 36 cas (12 enveloppes × 3 tailles) géométrie ; rendu — sur les 12 enveloppes des pixels de la couleur de la caroncule bordent le coin interne (`round` : 23 → > 60 px après correction du seuil).

## 3. Canthus interne « absent »

Sur `round`, `circle`, `chibi`, `rounded_rect` le coin interne est arrondi et la caroncule, petite et ronde, disparaissait sous l'encre. Le corps adossé (§ 2) remplit désormais le coin sur les 12 enveloppes (`avant-` / `enveloppes-` dans les artefacts). La **convergence des bords libres** vers l'angle n'est pas modifiée (§ 8).

## 4. Pli inférieur : d'un canthus à l'autre

Avant : tronçon de t = 0,20 à 0,88, distance au bord libre constante aux extrémités → il s'arrêtait avant les deux canthi.
Maintenant (`src/geometry/eye/lower-lid.ts`) : t = 0,01 → 0,99 ; la distance est multipliée par `creaseTaper(t)` (sinus^0,6, plancher `CREASE_END_KEEP` = 0,12) : il converge vers le bord libre et suit sa courbure, passe par l'externe et rejoint l'interne.
Preuve : 12 enveloppes, écart des extrémités aux canthi ≤ 6 % de la largeur ; règle `lower-crease-reaches-canthi`.

## 5. Plis doublés ou triplés : pourquoi, et ce qui change

Origine : la passe 30 a ajouté des plis de « compression » (peau repoussée) : jusqu'à **2 plis au-dessus** (au-delà de c = 0,66) et **3 sous l'œil** (`1 + round(2c)`). Seule la **distance du premier pli** avait été mesurée sur les références ; le **nombre** de plis empilés ne l'a jamais été. Avec le pli palpébral, le pli inférieur et la crête orbitaire, une même paupière portait 3 à 5 lignes parallèles.
Décision : ce n'était pas un choix de style mesuré. `UPPER_FOLDS_MAX` = `LOWER_FOLDS_MAX` = **1** : au plus 3 lignes au-dessus (pli palpébral, 1 pli de peau, crête) et 2 dessous (pli inférieur, 1 pli du raccord). Règles `fold-stack-upper` / `fold-stack-lower`. Tests de la passe 30 mis à jour.

## 6. Iris ice-star (réf. 10b) : atome `iris.detail.constellation`

Mesures sur `10.jpg` (iris : centre 366, 789 ; R ≈ 118 px) : **8 étoiles** (et non 6) à ≈ 45° (angles −96, −45, −4, 37, 88, 133, 170, −145 ; rayon 0,65–0,83 R, moyenne 0,74), longues sur l'axe radial, crème à liseré cyan ; 8 pétales de nébuleuse sombre tachetés (points orange, jaune, blanc) entre les bras ; étoile centrale à 8 rayons ; bras fins du centre aux étoiles ; anneaux cyan à ≈ 0,58 et 0,70.
Atome générique (`src/render/eye/iris-constellation.ts`, schéma `iris.detail.constellation`, opt-in) : `count`, `ringRho`, `jitter`, `size`, `radial`, `points`, `tint`, `bloom`, `glow`, `spokes`, `petals`, `specks`, `centre`. Tous consommés et prouvés (`eye-iris-pass11` : retirer pétales / bras / points, changer `count` ou `centre` change les pixels). La recette `ice-star` lui donne les valeurs mesurées ; les 6 reflets blancs (`hexStars`) sont supprimés (code mort).
Choix de recette (`size` 0,19, `radial` 2,2, `lift` 0,4, `vibrance` 0,15, `petals` 0,25) fixés par balayage contre les cibles du protocole : saturation 0,751 (réf. 0,729), part sombre 0,282 (0,297), luminance 97,8 (103,3), Feret des étoiles 0,443 (0,473), cellules 60 (borne 62). L'étoile centrale reste un reflet posé sur la pupille (comme la réf.).

## 7. Vérification G / A / S (`src/verify/eye-anatomy40.ts`, branchée dans `verifyEye`)

| Couche | Règle |
|---|---|
| geometry | `caruncle-body-finite`, `caruncle-free-end-inside-opening` (avertissement) |
| anatomy | `caruncle-length-within-canthus` (≤ 15 % w), `caruncle-touches-lids` (demi-hauteur ≥ demi-ouverture), `lower-crease-reaches-canthi` (≤ 6 % w), `fold-stack-upper` (≤ 3), `fold-stack-lower` (≤ 2) |
| style | `caruncle-hue-flesh` (avertissement : teinte rouge-rosé) |

0 échec sur 96 yeux générés. Limite : le plafond de plis rend `fold-stack-*` infranchissable par le schéma — pas de contre-exemple possible, la règle garde contre une régression du plafond.
Tests : `eye-pass40` 58 verts (bulles, 36 + 12 cas de caroncule, pli inférieur ×12, pile de plis, 40 graines d'angles, étoiles et anneau en pixels).

## 8. Ce qui reste (honnêtement)

- ⬜ **Étoiles ice-star environ 2× trop grandes à l'œil** (`comparaison-10b-…png`) et nébuleuse moins noire que la réf. : la taille a été calée sur le Feret du détecteur (0,473) ; des étoiles de la taille vue (size 0,11–0,12) donnent Feret 0,28–0,31, part sombre 0,46–0,50, luminance 71, cellules 72–75, hors cibles. Le détecteur compte les halos et anneaux clairs de la réf. : à réconcilier (mesurer les étoiles seules).
- ⬜ Étoiles de la réf. 10a (`fire-halo`) : couleurs d'émission, positions des étincelles et convergence des cercles non reprises au pixel ; texture de la sclère et de l'iris ; croissance de la pupille et de l'iris (non traitées cette passe).
- ⬜ Détection d'étoiles en pixels : 6 à 8 séparées (celles du limbe fusionnent avec les zones claires).
- ⬜ Plica : reste à son ancrage historique (`cx + s·rx`) ; sur `diamond_v2` elle s'écarte du bout libre de la caroncule.
- ⬜ Convergence des bords libres vers le canthus interne non mesurée ; encore des lignes sous l'œil sur certaines têtes (pli inférieur + pli du raccord + crête).
- 🟡 Tolérances modifiées (documentées dans les tests) : taille × allongement ≥ 0,4 (0,5), minimum Feret des 5 étoiles 0,35 (0,36), reflet humide de la caroncule plus grand (0,3 L × 0,26 ry) pour rester mesurable.
- 🟡 Empreintes `face-variety` (9) mises à jour : tous les visages changent (caroncule, pli inférieur). `regress` : 34 « close », sortie 0.
- ⬜ Reflet cel des mèches (`hair-lock.ts:114`), `body-12` / `body-13` : inchangés. Fichiers de tests hors yeux / visage non rejoués (cheveux, corps, nez…).

# Passe 51 — enveloppes relevées sur les références, composition, iris retravaillés

Principe : les références nourrissent des composants du moteur existant (`openingGeometry`, `lids-fold`, motifs et fleurs d'iris) ; aucun moteur par référence.

## 1. Retiré
- Les 14 « familles d'enveloppe » de la passe 50 et le fard (`lids.shadow`) : coloration d'un même œil, rendu refusé.
- La marge palpébrale (`lids.margin`) et le pli renforcé / double (`lids.crease.weight / echo`), qui n'avaient plus de consommateur.
- `gothic-lens` (réf. 35) : l'aquarelle ne donnait qu'une tache après seuillage.

## 2. Enveloppes tracées (20 familles de `shape.style`)
| Famille | Réf. | IoU | Écart moyen (px source) | 95e centile |
|---|---|---|---|---|
| `upswept` | 14 | 0.931 | 0.13 | 0.33 |
| `tall` | 14 | 0.899 | 0.22 | 0.67 |
| `tareme` | 14 | 0.940 | 0.17 | 0.48 |
| `fierce` | 14 | 0.929 | 0.14 | 0.33 |
| `wave` | 14 | 0.931 | 0.17 | 0.48 |
| `sleepy` | 14 | 0.920 | 0.15 | 0.33 |
| `feline` | 33 | 0.925 | 0.54 | 2.39 |
| `doll` | 34 | 0.956 | 0.49 | 1.41 |
| `flame` | 36a | 0.926 | 0.70 | 2.02 |
| `hooded` | 38 | 0.918 | 0.30 | 0.80 |
| `crown` | 13 | 0.933 | 0.34 | 0.67 |
| `petal` | 13 | 0.944 | 0.29 | 0.71 |
| `keen` | 13 | 0.901 | 0.33 | 0.89 |
| `wedge` | 13 | 0.920 | 0.30 | 0.69 |
| `sidelong` | 13 | 0.930 | 0.31 | 0.67 |
| `fringe` | 13 | 0.944 | 0.35 | 0.70 |
| `glamour` | 13 | 0.934 | 0.36 | 0.71 |
| `velvet` | 13 | 0.937 | 0.32 | 0.74 |
| `calm` | 13 | 0.921 | 0.32 | 0.69 |
| `bright` | 13 | 0.945 | 0.32 | 1.20 |

- **Relevé** : `references/eyes/shape-contours.json` (points et iris **posés à la main**) puis `scripts/eye-refs/extract_envelopes.py` : ouverture recalée sur le bord intérieur de l'encre, contours nettoyés et lissés, épaisseur du ruban de paupière.
- **Données générées** : `geometry/eye/opening-families.ts`, `geometry/eye/envelope-ink.data.ts`.
- **Mesure** : `scripts/eye-refs/compare_envelopes.py`. Elle compare le moteur **au masque d'encre extrait**, pas à l'image brute (le masque est contrôlé à l'œil), et **exclut le filet inférieur** ajouté exprès là où la référence n'a pas d'encre.
- Seuils du test : IoU ≥ 0,85 ; écart moyen ≤ 0,75 px (bords de pinceau des références peintes).

## 3. Rendu (`geometry/eye/envelope-ink.ts`)
- L'encre est attachée aux bords : hauteur, inclinaison, canthi, creux bas, rotation sphérique la déforment ; réglages neutres = relevé.
- Rubans continus d'un canthus à l'autre (aucun jour entre sclère et paupière) ; filet inférieur plafonné à 1,4 % de la largeur.
- Courbes quadratiques, pointes de cils gardées vives ; pas de caroncule, d'arc de compression ni de pli inférieur procédural par-dessus.
- Les cils, liner et plis procéduraux sont **sans effet** sur un œil tracé.

## 4. Composition
`shape.ink { upper, lower, crease }` : chaque composant vient d'une famille au choix et se pose sur n'importe quelle ouverture (styles procéduraux compris).
Un contour relié (haut + bas) reste entier avec sa paupière haute : le couper laissait des lames en travers de l'iris. Un jour voyage avec son porteur.

## 5. Visages (mode `eyeFeatureVariation: 'rich'`, soit aussi `eyePreset: 'full'`)
- 45 % des visages tirent une famille ; 60 % de ceux-là recombinent les composants (proportions voisines, écart ≤ 0,2).
- Pas de regard latéral imposé par la référence (strabisme en miroir).
- `keepIrisReadable` : après expression, regard puis rayon d'iris corrigés, **identiques pour les deux yeux**, jusqu'à satisfaire `iris-visible-fraction` et `highlights-clipped-share`.
- Pommette (`periocular`) bornée au côté externe, pour **tous** les yeux (ne change que les cas où elle passait côté nez).

## 6. Iris
`motifs[].shade`, `flower.shade`, `flower.striae` (neutres à 0) ; l'ombre de paupière retombe sur fleur et motifs (change aussi les iris-fleurs antérieurs) ; 13 familles « photo 4 » réécrites.

## 7. Vérification
- `verify/eye-shape51.ts` (géométrie : ni boucle ni encre aberrante ; anatomie : iris visible et centré ; style : silhouette proche de son relevé).
- `scripts/lib/verify-eye-shape-render.ts` (pixels : iris dans l'ouverture, visible, trait contrasté, contour sans interruption).
- Audit « 0 paramètre orphelin » remis au vert (`flower.whorl`, rouge avant cette passe).

## 8. Couverture jusqu'au pixel (`scripts/eye-coverage.ts`, spec universelle §9 / §11)
404 feuilles : 252 visibles, 16 faibles, 76 SVG seul, 57 sans effet, 3 exemptées. Détail : `EYES-COVERAGE-PIXELS.md`.

## 9. Preuves (`artefacts/eyes-pass51/`)
`correspondance-pixels-{1,2}`, `planche-formes`, `planche-compositions`, `planche-iris`, `planche-tetes`, `regards-sur-tetes`, `tete-*`.
Régénération : `tsx scripts/artefacts-eyes-pass51{,-heads,-iris}.ts`.

## 10. Tests
Suite yeux, moteur, contrats, variété de visages et régression visuelle rejouée par lots. Seul échec connu : empreinte `first-eye` de `engine.test.ts`, identique sur la base.
Adapté : passe 47 (les yeux tracés n'ont pas de cils procéduraux : plus de graines, même seuil de 100 cils) ; passe 50 (retraits). Non lancés : tests cheveux, corps, nez, bouche.

Reste à faire : `EYES-REMAINING.md`, section « Passe 51 ».

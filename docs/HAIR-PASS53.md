# Passe 53 — le dessin 2D de la coiffure tourne sur les trois axes (`gen:sweep`, réf. 05)

Rotation et inertie : `HAIR-PASS53-ROTATION.md`. Couleur, reflets, valeurs : `HAIR-PASS53-LUMIERE.md`.
Reste à faire, par composant : `HAIR-PASS53-REMAINING.md`. Preuves : `artefacts/hair-pass53/`.

## La règle de méthode
Il n'y a **qu'un seul modèle : le dessin 2D**, celui qui sera animé. Le tourner, c'est déplacer SES pièces
(mêmes formes, mêmes paliers, mêmes dégradés), pas reconstruire une coque 3D à côté. Une première tentative en
coque ombrée a été retirée pour cette raison : de face elle remplaçait le dessin par une apparence moins bonne.

Conséquences :
- chaque point dessiné reçoit une **profondeur cachée**, jamais peinte, qui dit seulement où il va ;
- sans rotation, les anneaux d'origine sont rendus **tels quels** (test d'identité) ;
- ce que la vue de face ne contient pas (dos, flancs, sommet) est **dessiné** dans la même grammaire, comme sur une
  planche de personnage, et non déduit d'un rendu 3D.

## Portée : ce qui a été jugé pertinent
- Famille `sweep` seulement (la coiffure de la réf. 05). Les autres familles et moteurs ne sont pas touchés.
- La rotation se rend sur un **mannequin de construction** : le moteur de visage ne sait tourner qu'en lacet
  (±75°). La chaîne `face` garde donc son ancien comportement sous rotation (voir le reste à faire).
- « 360° au pas de 10° » s'applique à chaque axe, à chaque PAIRE d'axes (grille complète) et à 300 triplets
  tirés au sort ; la grille complète à trois axes (46 656 poses) n'est pas balayée.

## La demande, phrase par phrase
| Demande | État | Où |
|---|---|---|
| Ne pas tourner seulement la tête : tous les cheveux suivent | fait (`sweep`) | `sweep/turn/turn.ts` |
| Garder l'identité du dessin 2D pour l'animer ensuite | fait | pièces déplacées, repos identique |
| Axe X, Y, Z sur −180° à +180°, pas de 10° | fait, balayé | `scripts/…/verify-turn-pass53.ts` |
| Vue de dessus, de dessous, plongée, contre-plongée | fait ; dessus et dessous dessinés à part | `top.ts`, `under.ts`, `elevation`, `azimuth`, `persp` |
| Combinaisons des axes, pas de 10° | paires complètes ; triplets échantillonnés | idem |
| Rotation horaire avec gravité, inertie, pivot | fait | `roll`, `hang.ts`, `motion.ts`, `pivot` |
| La lumière suit la rotation | fait : reflets (3 axes, caméra) et ombre de rotation | `sheenShift`, `turn-shade` |
| Anisotropie des ombres pendant la rotation | **partiel** : reflet en anneau qui glisse ; ombre selon la normale, pas selon la tangente du fil | `turn.ts` |
| La forme épouse le crâne, même dense | **partiel** : enveloppe du dessin + cuir chevelu + crâne non traversé ; pas de collision mèche à mèche | `space.ts`, `hang.ts`, `scalp.ts` |
| Couleur indépendante par groupe et sous-groupe | fait | `repr/palette-tint.ts` |
| Continuité des gradients sur la surface déformée | fait : paliers reprojetés, pli géré | `movedGrad` |
| Gradients attachés à la géométrie locale des mèches | fait pour les mèches courbes de la face | `finish.ts` (`bentGrad`) |
| Variation selon torsion et courbure | fait, même périmètre ; réglable | `finish.curvature`, `finish.torsion` |
| Reflets selon profondeur et orientation locale | **partiel** : découpe des faces cachées et glissement ; pas d'occlusion entre mèches par profondeur | `turn.ts` |
| Intensité, largeur, dureté, distribution des reflets | fait, réglables un à un | `finish.sheet`, `finish.lock` |
| Nappe et mèche : deux lois de reflet, grammaire commune | fait | `sheetSheen`, `lockSheen` |
| Trop sombre : grandes surfaces lumineuses placées sur les volumes | amélioré, **pas au niveau de la référence** | `HAIR-PASS53-LUMIERE.md` |
| Vérification géométrie, anatomie, style | géométrie et anatomie mesurées à toute pose ; style jugé à l'œil | `sweep/turn/verify.ts` |

## Défauts trouvés au rendu pendant la passe, et correction
| Défaut vu | Cause | Correction |
|---|---|---|
| Vue de profil : bande vide au milieu | chaque moitié s'arrêtait près du profil | pièces de flanc tracées à travers la ligne de profil |
| Jointure en dents de scie au profil | découpe en cellules très non linéaire au bord | projection appliquée après découpe |
| Tête renversée : cheveux noués autour du visage | attache restée à la nuque | l'attache remonte vers la calotte |
| Boucle et saut entre 120° et 150° de roulis | deux axes de rotation qui s'annulaient | trajectoire continue sur la sphère |
| Arrière du crâne en peau nue, tête renversée | les longueurs partent, rien ne reste sur le crâne | cuir chevelu avec ses mèches racines |
| Masse déchirée, renversée et penchée | section des mèches pivotée : avant et arrière intervertis | section cisaillée au lieu de pivotée |
| Coupes droites dans les ombres, renversée | dégradé replié sur lui-même | l'axe du dégradé part du pli |
| Jour clair au milieu de la masse vue de dessous | aucun intérieur dessiné | fond sombre des deux moitiés |
| Vue de dessus en pièces empilées, sans structure | aucune vue du sommet n'était dessinée | épi, raie, mèches rayonnantes, anneau de reflet |
| Contre-plongée : épaules cachant la tête | mannequin | le mannequin s'arrête au cou quand la caméra est très basse |
| Reflets immobiles en roulis | glissement calculé sur lacet et tangage seuls | demi-vecteur lumière et regard |
| Tête couchée : la retombée devient un fil | largeur avalée par l'axe de chute | épaisseur rouverte à l'horizontale, vrille au-delà |
| Menton levé : le dos s'allume d'un coup | normales passées à plat à 90° | normales de rideau sur la chute |
| Plongée : vue du dessus en fantôme puis en disque posé | fondu long, bord lisse | fondu court, bord en pointes, mèches débordantes |
| Point noir au sommet | jour minuscule entre face et dos, rempli par le trait | bouchon de calotte sous les pièces |
| Miettes flottant sous la tête | pointes découpées à la limite du visible | retrait des petits îlots |
| Contre-plongée à la verticale : enchevêtrement troué | aucune vue du dessous n'était dessinée | couronne de pointes, cadre autour du visage |
| Menton levé et roulis : grand disque, puis plaque orange sur le visage | chevelure arrière peinte sur la tête ; fils repoussés de part et d'autre | moitié arrière et flanc arrière derrière la tête ; sortie par son côté |
| Bande rosée sur le front dès 10° | reflet du cuir chevelu sous la lisière | reflet borné à la lisière |
| Cou peint sur le menton à peine levé | tri par profondeur des centres | cou sous la tête tant que le visage est vers nous |
| Traits en travers des pointes | trait tracé sur une limite de découpe | trait sous l'envers hors de la tête, envers élargi |
| Menton levé : « collier » rouge sur le vêtement | cuir chevelu de la nuque peint devant les épaules | nuque retirée dans la silhouette des épaules |
| Menton levé : épaules peintes sur la bouche et le menton | épaules triées sur leur seul centre | derrière la tête dès qu'elle est vue de dessous |
| Caméra sous le menton : un disque vide | aucun détail anatomique vu de dessous | base du cou, mâchoire, dessous du nez, narines |
| Profil pur sans nez | mannequin sans relief | nez peint sous la tête, qui dépasse de profil |
| Profil : bas de la coiffure coupé en marches, petit trou | pointes de face et de dos vues par la tranche | ourlet de mèches effilées, dessiné sur le flanc |
| Mèches fantômes dans le vide, trois-quarts dos | cet ourlet se fondait en transparence | il grandit avec le flanc découvert, toujours plein |
| Dentelle noire le long de la joue au trois-quarts | contours de l'envers croisés un à un | tous les traits sous tous les aplats |
| Petits jours cernés d'encre au cœur de la masse | contours découpés | trous fermés de petite taille rebouchés |
| Fenêtre en amande sur le côté, lacet 45° à 75° | « jamais sur le visage » appliqué à tout le crâne | tête tournée : seul le visage est protégé |

## Utiliser
```ts
turnSvg(2, { yaw: 40, pitch: -20, roll: 70 });            // une pose
turnSvg(2, { elevation: 60, azimuth: 135, persp: 5 });     // caméra en plongée
turnSvg(2, pose, { lag, tints, finish });                  // inertie, teintes, reflets
swing((t) => ({ roll: 120 * ease(t, 0.6) }), 36, 24);      // images d'un coup de tête avec inertie
```
Planches : `npx tsx scripts/hair-grammar/artefacts-pass53.ts artefacts/hair-pass53`.
Balayage : `npx tsx scripts/hair-grammar/verify-turn-pass53.ts 0 1 sortie.json`.

## Résultats du balayage
Voir `HAIR-PASS53-ROTATION.md`, section « Vérification ».

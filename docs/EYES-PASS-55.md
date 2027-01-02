# Yeux — passe 55 : iris éloignés, rotation, relations, vérification sur pixels

## Iris (`eye-iris-recipes54a/b.ts`, `eye-iris-families-photo2.ts`)
Écart de couleur moyen à la référence (ΔE, `eye-iris-fidelity.ts` + `iris_polar.py compare`) :

| Famille (réf.) | avant | après | Changement |
|---|---|---|---|
| `koi-flame` (11) | 19,0 | 18,9 | ombre haute, flammes basses, fenêtre reflétée à deux carreaux |
| `kaleido-star` (18) | 19,1 | 16,6 | grande étoile au premier plan, éclats anguleux |
| `gold-gem` (24) | 20,5 | 15,6 | fente étroite, mosaïque dense, éclats |
| `rain-ring` (42b) | 19,9 | 17,4 | calotte jaune, anneau olive, éclairs sombres |
| `ice-star` (10b) | 21,2 | 20,9 | halo cyan, limbe bleu mauve, éclat central |

Planches : `artefacts/eyes-pass55/iris-avant.png`, `iris-apres.png`.

## Têtes en rotation
Aucune géométrie recopiée : les fonctions de face écrivent leur SVG, `render/svg-paint.ts` le relit en formes peintes par pixel.
- `render/head-3d-eye-paint.ts` : périoculaire, microrelief, microdétail, ligne humide.
- `render/head-3d-eye-look.ts` : calques d'iris (`iris.layers`) et constellation (`ice-star` n'affichait qu'un disque sombre).
- La lumière de scène est transmise aux yeux hôtes.
- Caroncule au profil strict : absente car masquée par la racine du nez. Entre 50° et 80°, la cause n'est pas vérifiée.

## Relations (spec universelle § 9) — `verify/eye-relations.ts`
7 arêtes : paupières→iris visible, iris→pupille, bord palpébral→cils, canthus→caroncule, pli→sourcil, ouverture→orbite, paupière inférieure→joue.
Chacune porte un invariant (dans `verifyEye`) et une propagation (`eyeRelations`). 60 visages : aucune rupture, aucune arête muette.

## Vérification sur pixels — `verify/eye-pixels.ts`
Rasteriseur injecté ; script `scripts/eye-verify-pixels.ts`. Elle n'est pas appelée par `verifyEye` et ignore les yeux fermés ou tournés.
- Géométrie et anatomie : 70 yeux sur 70 (46 familles, 24 visages).
- Avertissements de style : 10 iris peu détachés de la sclère, 4 pupilles pas plus sombres que l'iris, 1 iris sans point de lumière (`spiral-sun`).
- Une règle anti-vacuité échoue si la sonde de couleur ne change aucun pixel.

## Tests
`tests/eye-pass55.test.ts`. Échecs **reproduits sans les changements de la passe** (à traiter à part) : passes 22, 24, 25, 25 périoculaire, 30, 31, 39, 46, 47,
`head-turntable-host` (graine 11), `-jaw`, `-perspective`, et 2 tests de la passe 38. Sur une machine à un cœur, la galerie de 100 yeux, la passe 38 et
`head-turntable-neck-bell` dépassent leur délai et passent avec un délai élargi.
Les 102 fichiers yeux et tête ont chacun été lancés au moins une fois pendant la passe, pas tous sur l'état final du code. La suite complète n'a pas été rejouée.

## Preuves
`tetes-completes.png` (têtes entières, face et 0° / 35° / 70° / 90°), `yeux-gros-plan.png`, `verification-pixels.json`
(`scripts/artefacts-eyes-pass55.ts`).

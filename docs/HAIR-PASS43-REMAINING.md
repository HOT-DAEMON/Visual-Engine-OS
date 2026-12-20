# Passe 43 — ce qui reste, par composant

## Calotte / dôme (fait cette passe, limites)
- Le dôme est maintenant un arc très régulier : à l'œil, un peu « casque ». La variation de lisière (asymétrie, touffes, fils) n'est pas réintroduite ; les fils volants de la passe 35 existent seuls. Aucune mesure de référence de cette variation : tout serait DÉDUIT.
- Couverture du liseré encore 0,81-0,88 en médiane, pire côté 0,33 : 12 à 19 % du liseré reste d'encre sans mèche (pas de calage des mèches internes).
- Ellipse du crâne = modèle de la famille, jamais comparée à une référence (INCONNU).
- Seule la mèche externe est calée vers l'extérieur ; deux mèches externes sur un côté très large n'ont pas été testées hors des 60 graines.

## Raie
- À ×8, petites marches de ton rectangulaires aux racines de part et d'autre de la raie (`artefacts/hair-pass43/05-…png`).
- La contenance rouvre un jour à la raie (couverture 0,88 → 0,39 sur ±10° du sommet), anatomiquement normal mais non validé sur une référence ; exclu de la métrique.

## Rideaux, frange, dalles (non touchés)
- Rideaux = 3-4 mèches très larges aux bords parallèles : lecture en colonnes / dalles. Piste : sous-mèches intérieures effilées, avec contraste en LUMINANCE (sur cheveux sombres, ±8 gris = 3 niveaux de luminance : invisible).
- Bande `rim` : toutes les mèches ont la même largeur et le même gris côté ombre, elles fusionnent en un triangle plat ; largeur / profondeur par mèche non variées.
- Dents de scie de la frange sur le front des longs ondulés (graines 1 et 7).
- Reflets de calotte en « autocollants » (chapelet de lentilles) : non touchés.

## Autres familles
- Hime, chignons, puff, tresses : n'utilisent pas `SleekSpec`, donc pas de contenance ; leur dôme n'a pas été mesuré.
- Pixie, ébouriffé : non faits, références insuffisantes ou incohérentes (voir `HAIR-PASS43.md`).
- Rotation de tête : la contenance est calculée à lacet 0 ; effet aux autres lacets non testé.

## Vérification
- Le vérificateur de reflets de la passe 32 refuse 9 têtes « lentilles par mèche » sur 40 avec la contenance (10 avant) : la calotte a bougé de quelques mm. `tests/hair-pass32.test.ts` garde ≥ 10 sur la géométrie d'avant (rejeu) et ≥ 8 avec la nouvelle ; aucun faux positif sur 60 graines.
- « Beau » : relu par moi seul. Revue artistique indépendante non faite.
- Sous-ensemble de tests cheveux complet (> 10 min) non relancé en entier : passes 35-43 et les tests sleek / bob / wavy / cast exécutés.
- Dette : erreurs `tsc` préexistantes hors cheveux ; `tests/engine.test.ts` « empreinte de référence de first-eye » échoue déjà sur HEAD.

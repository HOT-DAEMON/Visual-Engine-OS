# Itération 12 — ce qui reste

Part de `BODY-JUNCTIONS-12.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-12/`.

## Cou
- **Cou d'enfant trop long (anatomie) : NON traité, et hors du corps.** La longueur du cou est celle de l'hôte ; le banc de test pose le même hôte adulte sur tous les archétypes. Il faut un hôte/cou qui porte l'âge (raccourcissement de `chinY → baseY` pour baby/toddler/child dans le moteur de cou ; `neck.system.modifiers.age` ne touche aujourd'hui que des détails d'anatomie). Preuve que cela agit : planche `04` (hôte −60 % : baby 0,47 → 0,36). Aucune valeur cible n'est fixée : pas de référence mesurée de cou d'enfant dans le dépôt.
- **Constat de l'itération 11 retiré** : « enfants plus longs que adultes » était un effet de mesure (voir `BODY-JUNCTIONS-12.md` §1). `scripts/body-11/neck-len.ts` (seuil +50 %) reste dans le dépôt tel quel et mesure la raideur d'épaule : ne pas l'utiliser comme mesure de longueur.
- **Début d'élargissement plus bas chez les enfants** (+5 % : 0,11–0,14 contre 0,09–0,14 ; +10 % : 0,21–0,22 contre 0,11–0,22) : cohérent avec l'absence de trapèze mais non comparé à une référence.
- **Raccord du col** : mesuré seulement de dos, à lacet 180°, sur UN hôte (graine 11). Pas de vue de face, de profil ni de trois quarts arrière du nouveau profil de coque. Aucun négatif sur la vraie géométrie (seulement des silhouettes synthétiques).
- **`veryMuscular`** : marche à 7,2 % dans l'ancienne et la nouvelle géométrie, donc non discriminé ; marges des seuils : 1,3 point (neuf) et 0,9 point (ancien).
- **Clé `yt` à 1,05 × la demi-largeur du cou** : réglée à l'œil (planche `01`) puis vérifiée par la mesure ; les valeurs 1,15 (marche carrée) et 1,0 n'ont pas été balayées systématiquement.
- **Points clairs à l'acromion chez `child`** (planche `02`, déjà là avant l'itération) : non investigués.

## Dette de tests
- `legs3d.sty.no-translucent-hole` mesuré sans bras : si un trou apparaissait à l'intérieur d'une main, c'est `junction.sty.no-translucent-hole` (corps entier) qui doit le voir ; aucun négatif automatique ne le prouve pour les mains.
- `tests/fixtures/figure-golden.json` régénéré (commit séparé, annulable) : seules les empreintes `svg` et `body` ont changé, `lit` et `cast` sont identiques ; l'identité « couches ≡ monolithique » n'est plus vérifiée contre un état antérieur à l'itération.

## Non touché (inchangé depuis l'itération 11)
- Deltoïde `veryMuscular` : deux fentes dures à la jonction avec le bras (planche `01-deltoide-profil-apres-veryMuscular` de `artefacts/body-11/`). Cause non trouvée ; elle n'est pas dans les enveloppes.
- Bande ±12° de `baby` avant 4 ans : aucune référence mesurée.
- Tête de dos : style cel de `head_3d` contre corps ombré (rupture à la nuque plafonnée), un seul hôte et une seule coiffure, cou du corps remonté de 0,12 h pour la vue de dos seulement, pas de trois quarts arrière.
- Mains : voir `BODY-JUNCTIONS-10-REMAINING.md`.
- Relief du dos : gain modéré, pas de mesure d'amplitude, pas de comparaison à une photo de dos.

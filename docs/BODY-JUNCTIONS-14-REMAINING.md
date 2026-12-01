# Itération 14 — ce qui reste

Part de `BODY-JUNCTIONS-14.md`. Rien ci-dessous n'est présenté comme fait. Planches : `artefacts/body-14/`.

## Col
- **Encore en échec sur l'hôte 7** : teenMale 9,8 % et obese ≈ 8,5 % (la correction les améliore sans les amener sous 8,5 %), baby 10,0 %, child 13,8 %, teenFemale 8,6 % (hors de la porte `baseHalf / x.acr`, correction sans effet). Le mécanisme de baby et child n'est pas investigué (ratio 0,32 et 0,25 : le cou n'est pas fin par rapport aux épaules, le saut vient d'ailleurs). Clés `yt0`/`yt` du tronc seulement ; la clé `base` et la pente `yk`/`acr` calibrées sur ref-02/04 ne sont pas touchées.
- **Marge de l'hôte 7 `adultMale` : 0,2 point (< 1 px)**. Le critère de marche a une résolution de ≈ 1,2 point sur un cou fin. Un rendu du corps plus fin (`heightPx` 2800 au lieu de 1400 dans `figure-back.ts`) est nécessaire pour une mesure sous-pixel ; non fait (rendu ×4).
- **Aucun critère indépendant de la largeur du cou n'est validé** : angle minimal absolu et creux relatif essayés et rejetés (voir `BODY-JUNCTIONS-14.md` §3). Il faut une référence mesurée de contour cou → épaule (photo de dos) pour fixer ce qu'est une tablette visible.
- **Seuils de la porte `thin` (0,205 / 0,215) empiriques**, posés sur 3 hôtes normaux (3, 11, 42) et l'hôte 7 ; aucun hôte entre 0,2 et 0,22 n'a été mesuré. Les hôtes à cou encore plus fin ou plus épais, et les hôtes de visages féminins ou âgés, ne sont pas balayés.
- **Cou-crayon × 0,6** échoue encore la marche (9,1 %) avec la correction : la normalisation du critère, pas la géométrie (angle 21,4°). Le négatif réel du col est maintenant `neckFlare = 0`.
- Rien n'est re-vérifié contre ref-02/ref-04 au-delà des tests existants (`body-back`, `body-legs-ref02`, `body-pixel`, `body-profile`, `body-shoulder` verts) : sur les hôtes de référence la géométrie est identique par construction.

## Vues de face, profil, trois quarts arrière
- **Itération 15** : bloc de cou de la tête supprimé par `head_3d.neck: false` (couture de teinte mesurée 22,6–38,8 → 0,4–1,0 sur 2 hôtes) ; restes dans `BODY-JUNCTIONS-15-REMAINING.md`. Les lignes ci-dessous sont l'état de l'itération 14.
- **Non résolu** : le bloc de cou plat de la tête 3D recouvre le trapèze ; coupé sous le menton, couture de teinte (cou de la tête plus sombre que celui du corps) et décalage tête/corps en profil. Aucune mesure du col dans ces vues, aucun critère. Pistes non essayées : donner à la tête et au corps la même teinte de peau rendue, supprimer le bloc de cou de la tête 3D plutôt que le couper, aligner l'axe du corps sur celui de la tête en profil.
- `noClip` et `viewClip` de `backFigure` sont des outils d'essai, pas un rendu de production.

## Cou d'enfant
- **Facteurs non mesurés** (0,55 / 0,7 / 0,85 / 0,95) : aucune référence de cou d'enfant dans le dépôt. L'effet visible de dos est modeste (−19 / −13 / −6 % de distance cou → élargissement) ; le cou de `baby` reste un cylindre large : sa largeur (`baseHalf`) est celle de l'hôte adulte, non réduite avec l'âge.
- **Non appliqué par défaut** : aucun chemin du dépôt ne passe l'âge à `bodyHost`/`backFigure`. Le profil n'est pas une preuve (planche `05`).
- `neck.system.modifiers.age` (détails d'anatomie du moteur de cou) n'est pas relié à `ageNeckScale`.

## Jambes
- **Fissure de 1 px non détectée** ; `baby` détecté seulement à 4 px (marge ≈ 0,01 point) ; cause (muscles qui recouvrent la fissure) non vérifiée. La fissure injectée est dans la peau `leg.env.L` seulement ; fissures dans les muscles, les pieds ou entre les doigts non testées.
- **Portée sans bras** du contrôle de trous (les trous de main sont ignorés par le contrôle des jambes) : toujours pas de négatif automatique sur une main.
- Les 13 archétypes n'ont qu'une pose et une caméra de face.

## Empreintes
- `figure-golden.json` non touché. Comparaison avant/après sur 7 cas et un hôte ; l'écart faible (jusqu'à 7 % des pixels) n'est pas attribué ligne à ligne. Aucun test ne verrouille « écarts forts ≤ 0,1 % » ; c'est une mesure ponctuelle.

## Non touché (inchangé depuis l'itération 13)
- **Bande ±12° de `baby` avant 4 ans** : aucune référence mesurée.
- **Mains** : voir `BODY-JUNCTIONS-10-REMAINING.md`.
- **Style cel de la tête de dos** (rupture de teinte et de style à la nuque entre la tête 3D cel et le corps ombré) : seulement constatée ici de face et de profil ; un hôte, une coiffure.
- Deltoïde de `veryMuscular` (fentes) : voir `BODY-JUNCTIONS-13-REMAINING.md`. Relief du dos : pas de mesure d'amplitude.
- Le reste de la suite du dépôt (≈ 240 fichiers) n'a pas été exécuté.

# Nez volumétrique : lumière et matière (passe du 18 déc.)

Suite de `NOSE-VOLUME.md`. Vérification de cette passe : `NOSE-VOLUME-LIGHT-VERIFY.md`. Restes : `NOSE-VOLUME-REMAINING.md`.
Preuves : `artefacts/nez-volume-lumiere/` (liste en fin de fichier). Tout est **opt-in** : sans `volume`, rien ne change.

## Pourquoi
Les rendus de départ (`artefacts/nez-volume-lumiere/avant-apres/avant-*.png`) avaient trois défauts visibles :
une ombre portée crénelée avec une pointe parasite à la racine ; une sous-face du nez d'une seule teinte plate ; des narines roses qui se lisaient comme des lèvres.

## Ce qui a changé
| Module | Rôle |
|---|---|
| `nose-volume/light.ts` | normale lissée de toon, couture de la normale au pied, ombre propre, **ombre portée marchée dans le champ** |
| `nose-volume/matter.ts` | rebond dans l'ombre, reflets par région |
| `nose-volume/paint.ts` | intérieur des narines, traits (inchangé en rôle, allégé) ; appelle `matter.ts` |
| `head-turntable/paint.ts` | le nez volumétrique n'est plus un occulteur de l'ombre écran ; son ombre est ajoutée par le champ |

### Ombre portée dans le volume (`noseFaceShadow`)
Pour chaque point de peau, un rayon est marché vers la lumière dans le **champ plein** du nez (`body`, sans cavités ni dalle de peau). La hauteur du nez au-dessus de la peau est ramenée à `volume.shadow` (0 = aucune, 1 = ombre physique) ; le défaut passe de 0,35 à **0,24** (l'ancienne ombre était trop grosse, choix de style).
Gain : forme nette, correcte sous fort tangage, plus de pointe à la racine. Limite : la tête entière reste éclairée par le modèle partagé (`relief/`), non modifié.

### Normale lissée et couture
La frontière lumière / ombre suit la **forme** : le gradient du champ à pas 0,0055 U (`SMOOTH_R`) remplace la normale du maillage pour décider des tons (la géométrie et la silhouette gardent celle du maillage). À la racine et au pied la normale rejoint celle de la peau (rampe 0,004 → 0,02 U de saillie) : c'est ce qui supprime les échardes d'ombre sur le nasion vu de dessous.

### Matière
- **Rebond** (`volume.material.bounce`, défaut 0,5) : dans l'ombre, sous le centre de la pointe, les bombés tournés vers le bas (courbure du champ exact à pas 0,0095 U `CURV_H`, seuil 55 → 80 1/U) reçoivent la lumière renvoyée d'en dessous. **Un seul ton à bord net** en style cel : la première version, continue, doublait le nombre d'éclats de ton (voir `-VERIFY`).
- **Reflets** (`volume.gloss` × `volume.material.roughness.tip` et `.alae`, défauts 0,35 et 0,7) : la rugosité élargit la tache, adoucit son bord et l'éteint. La **forme** du reflet de pointe suit `morph.tip.point` (losange étroit et haut si pointue, rectangle large si carrée) ; une pointe fendue donne **un reflet par dôme**. Le reflet d'aile ne couvre que le bombé externe de l'aile.
- **Narines** : paroi à 45 % vers l'encre, fond quasi encre : l'ouverture est la valeur la plus sombre du nez.
- **Style** : en style `soft`, les bords du rebond et des reflets sont élargis ; non évalué visuellement (seul le style cel a été regardé).

## Nouveaux leviers d'anatomie
| Levier | Effet | Mesure en gros plan |
|---|---|---|
| `volume.vault.bone` (−1…1) | largeur des os propres (tiers haut) | **0,34 %** : faible, se lit au flanc d'ombre |
| `volume.vault.cartilage` | largeur des cartilages latéraux supérieurs (tiers moyen) | 1,19 % |
| `volume.alarRim` | rétraction d'un seul rebord alaire, indépendante de `morph.alae.asymmetry` | 2,13 % |
| `volume.material.bounce` | voir ci-dessus | 3,23 % |
| `volume.material.roughness.tip` | taille et netteté du reflet de pointe | 0,06 % (petite surface ; lisible en gros plan) |
| `volume.material.roughness.alae` | reflet d'aile | 0,10 % (idem, **à peine** perceptible) |
Mesures : `artefacts/nez-volume-lumiere/leviers/mesures.txt`, images `parametres-4.png`. Aucun levier ne change la silhouette (0,00 %). À l'échelle de la tête entière, tous sont sous 0,15 %.

### Retirés faute de preuve visuelle (aucun code orphelin conservé)
- **Translucidité** des parois minces : l'épaisseur de chair mesurée sous la surface (sonde plafonnée à 0,016 U, 3 familles) a son 5e centile entre 0,0125 et 0,016 U : presque rien n'est assez mince pour changer de ton, effet nul.
- **Reflet d'arête** et `roughness.bridge` : 0,00 % de pixels changés (le trait clair visible sur l'arête existait déjà avant cette passe ; sa source n'a pas été identifiée).
- **Pieds de columelle inégaux** (`columella.footSkew`) : 2 % de pixels mais indiscernable à l'œil.

## Corrections de géométrie
Les neuf cas qui échouaient aux règles 3D passent. Constantes dans `sdf.ts` :
| Cause | Correction |
|---|---|
| dôme au-delà de la pronasale (extreme/15 charnu, bifide) | dôme ≤ pronasale + `DOME_PROUD` 0,0065 U |
| lobule au-dessus du profil, pointe tombante (extreme/18 tombant) | le front du lobule suit le profil réel (`SUPRA_PROUD` 0,005 U) |
| pied de la pyramide plus large que les ailes (wide/9 epate 1,1757 ; devie/5 1,162) | chaque flanc s'arrête au bord externe de l'aile **de son côté** |
| ailes hors du contour de la joue à 30° (extreme/19) | plafond de la crête (`CONTOUR_SLACK` 0,0192 U, profondeur de référence 0,86 × saillie) |
| cloison trop large (extreme/19 aquilin 0,0813) | écart interne ≤ `SEPTUM_HALF` 0,037 U |
| fragment détaché sous la peau (extreme/16 ensellure) | `dropBuried` : retire un fragment dont le sommet est à moins de 0,0005 U de la peau ; un fragment qui dépasse reste et la règle `parts` le signale |
Réglage final **serré** : extreme/19 charnu est à 0,0192 de débord (borne 0,02). La règle `vol.nose.contour` ne mesure plus le lobule (au-delà de l'avant de l'aile) : sa saillie hors de la joue à 30° est voulue.

## Défaut découvert, non corrigé : peaux foncées
Sur les carnations foncées (graines 2 et 4), le nez est presque noir : le ton d'ombre du modèle de lumière **partagé** est quasi noir (c'était déjà le cas avant cette passe : `artefacts/nez-volume-lumiere/peaux-foncees/`). Non traité : le corriger change aussi les ombres du visage entier. À arbitrer.

## Preuves
`avant-apres/` (têtes et gros plans, avant et après, mêmes vues) · `leviers/` · `rotations/` (lacet −90…90 × 3 tangages, roulis) · `familles/` (14 familles, tête de face et trois quarts, dessous éclairé et sans lumière) · `peaux-foncees/`.
Régénérer : `npx tsx scripts/nose-volume/planches.ts <familles-1|familles-2|rotations> <dossier>` et `diff.ts <dossier> 4 10`.

# Moteur de bouche : couche de vérification de rendu, 2e passe

Code : `src/verify/mouth-ext2.ts` (balisage et géométrie), `scripts/lib/mouth-pixels.ts` (pixels), `scripts/lib/mouth-proof-overlay.ts` (surcouche de preuve). Tests : `tests/mouth-ext2.test.ts` (26), `tests/mouth-ext2-pixels.test.ts` (5). Preuve : planche 22. Complète [MOUTH-ENGINE-VERIFY.md](MOUTH-ENGINE-VERIFY.md).

Les trois couches demandées (cohérence **géométrique**, **anatomique**, **style artistique**) sont chiffrées, reproductibles, avec sévérité `error` (invalide) ou `warn` (esthétique).

## Géométrie (`mouthPlusGeometryChecks`)

Coordonnées finies ; racine de la langue sortie **dans la cavité** ; pointe au-dessus du bas du menton ; aire non nulle (valeur absolue : `polyArea` est signée) ; contact de la langue **dans l'ouverture** (entre bord supérieur et inférieur, tolérance 5 % de la fente) ; régions de transition non dégénérées.

## Anatomie (`mouthPlusAnatomyChecks`)

Langue sortie demandée mais bouche fermée (avertissement) ; langue près de la ligne médiane ; corps plus étroit que 62 % de la bouche ; longueur < 30 % de la hauteur du visage ; transition sur les commissures seulement (≥ 50 % de la demi-largeur).

## Style (`mouthPlusStyleChecks`, sur le balisage)

Budget d'`<ellipse>` (≤ 2 600) ; lumière de cavité émise quand un étage est visible (hors modes à trait) et **silencieuse** quand elle est coupée ; surface silencieuse quand neutre ; palette discernable de la peau (avertissement). Les contrôles historiques de style s'appliquent aussi : un trait ne dépasse pas 5 u ni ne descend sous 0,25 u.

## Pixels (`mouthPixelChecks`) : le rendu réellement rasterisé

La rastérisation (resvg) est une dépendance de dev : cette couche vit donc dans `scripts/lib`. Elle mesure ce qui s'est **peint** dans la cavité et sur les dents. Les contrôles de cohérence lumière ↔ ombres sont **différentiels** (même scène, couche activée − couche coupée) : le premier essai mesurait la cavité brute, polluée par les dents et la langue (le critère haut/bas était faux). Contrôles : cavité et dents occupent des pixels ; dents ≥ 1,5× plus claires que la cavité ; cavité non plate (σ ≥ 0,02) ; non écrasée dans le noir ; couche perceptible ; **ombre plus forte du côté opposé à la lumière** ; **voûte plus ombrée si la lumière vient du haut**. Un **contrôle négatif** (lumière à droite jugée « à gauche ») doit échouer : sinon le test ne discrimine rien.

## Ce que la vérification a trouvé (et corrigé)

Le balayage 3 niveaux × 40 graines a révélé : (1) mon contrôle d'aire ignorait le signe de `polyArea` ; (2) mes bandes d'ombre étaient des traits de 12 u, refusés par le style (redessinées en polygones remplis) ; (3) des traits de la représentation graphique atteignaient 8 u (plafonnés à 4,8 u) ; (4) « langue sur le plancher » comparait au point le plus bas de toute la cavité (rendu local) ; (5) mon contrôle d'émission ignorait que les modes à trait ne peignent pas la cavité. Sur le code d'origine, ce même balayage échouait déjà sur (3) et (4) et sur un cas de dentition.

## Défaut connu, toléré avec son identifiant

`mouth-ext-arches-do-not-cross` au niveau `experimental` (~1 tirage sur 40). Il est listé dans `KNOWN` du test, jamais masqué ailleurs.

## Surcouche de preuve (planche 22)

Cyan = géométrie (cavité, ouverture) ; jaune = anatomie (ligne médiane, dents supérieures) ; magenta = langue et contact ; vert/rouge = bilan « ok/total » par couche, avec les avertissements.

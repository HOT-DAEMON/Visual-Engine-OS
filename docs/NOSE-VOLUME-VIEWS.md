# Nez volumétrique : vérification des vues

Code : `nose-volume/verify-views.ts`, branché dans `noseVolumeStyle` (`verify.ts`). Suite de `NOSE-VOLUME-LIGHT-VERIFY.md`. Mécanisme vérifié : `NOSE-VOLUME-SHADOW.md`.
Le nez est un seul volume : il doit se lire comme tel de face, de trois quarts et de profil, y compris dans l'ombre. Les bornes sont des **choix de style calibrés sur ce moteur** (14 familles, graine 102, éclairage `three-quarter-right`), pas des mesures sur des sujets réels.

## Mesure
`viewFacts(s, yaw, pitch)` : rendu éclairé à 720 px, intérieur du nez à plus de 6 px du contour (le trait d'encre fait ≈ 4,5 px), cavités exclues. Relève : arêtes de ton (écart > 12) par racine de l'aire ; pixels d'ombre (sous le milieu peau / ombre de peau), tons distincts (≥ 4 % de l'ombre) ; plis (occlusion ≥ `CREASE_HI` 0,24) dans l'ombre et part plus sombre de 6 niveaux que l'ombre voisine.

## Règles (4 rendus : 0°, 30°, 60°, 90°)
| Couche | Règle | Mesure | Borne | Avant `core` → après (14 familles) |
|---|---|---|---|---|
| anatomie | `vol.nose.creases-in-shadow` | plis lus dans l'ombre, pire de 0° et 90° (vue sans 20 plis ignorée) | 0,6 à 1 | 0,00 sur 10 familles → 0,72 à 1,00 |
| style | `vol.nose.shadow-tones` | tons distincts de l'ombre, pire de 0° et 90° | 3 à 10 | 2 à 4 → 3 à 5 |
| style | `vol.nose.view-coherence` | arêtes de la pire vue ÷ médiane des 4 vues | 0,7 à 1 | 0,30 à 0,88 (13 sur 14 sous 0,7) → 0,73 à 0,98 |
Tableau complet : `artefacts/nez-volume-ombre/mesures-resume.txt` ; données : `mesures-core0.txt`, `mesures-core0.6.txt`.

## Calibrage et limites
- Un essai de règle « ton dominant de l'ombre ≤ x » a été **abandonné** : elle ne séparait que `epate` (0,83 → 0,74).
- À 30° et 60° l'ombre du nez est trop petite (≈ 90 à 160 px) pour juger les plis : la règle des plis ne lit que 0° et 90°. À 60° la première version prenait le trait d'encre pour de l'ombre (erreur de mesure corrigée par l'érosion de 6 px).
- Les règles sont faites pour échouer sans cœur : test `tests/nose-volume-views.test.ts` (`core: 0` sur le droit : plis et cohérence en échec).
- Les plis sont mesurés sur la même occlusion que celle qui pose le cœur : la règle garantit le **contrat de rendu** (régression d'éclairage ou de style), pas un jugement anatomique indépendant.
- Coût : 4 rendus de plus par tête dans `noseVolumeStyle` (≈ 10 s).
- Faibles : `epate` (3 tons, ton dominant 0,74), `tombant` (cohérence 0,88 → 0,80, au-dessus de la borne).
- Éclairages gauche, `soft` et `cel3`, graines autres que 102 : règles non calibrées.

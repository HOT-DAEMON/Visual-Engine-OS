# Nez volumétrique : preuve visuelle de l'asymétrie sur plusieurs familles (18 déc.)

Suite de `NOSE-VOLUME-REMAINING.md` §2.4 (« preuve visuelle sur plusieurs familles : non faite »). Aucun code du moteur n'a changé : cette passe **mesure et regarde**.
Preuves : `artefacts/nez-volume-asymetrie/` (planches, `mesures.txt`). Scripts : `scripts/nose-volume/asymetrie.ts` (gros plans) et `asymetrie-tete.ts` (tête entière).

## Protocole
Par famille, même graine (102), même vue : le nez au réglage −1 puis +1 (colonne gauche / droite des planches), éclairé (`three-quarter-right`), tangage 25°, cadre du nez 300 × 260 px.
« Pixels changés » = part des pixels dont la luminance diffère de plus de 14 (`visibleDiff`) ; « silhouette » = part de pixels dont l'appartenance au nez change (`silhouetteDiff`).
Leviers : `volume.alarRim` (rétraction d'un seul rebord) et `morph.alae.asymmetry` (hauteur, projection et largeur des ailes par côté).

## Résultats
| Levier | Familles rendues dans cette passe | Pixels changés | Silhouette |
|---|---|---|---|
| `volume.alarRim` | grec, aquilin, busque, retrousse, ensellure, bouton, tombant, bifide, devie, cabosse (10) | 2,36 à 3,49 % | 0,00 % |
| `morph.alae.asymmetry` | les mêmes 10 | 8,97 à 10,71 % | 0,00 % |
| les deux, plus `depthSkew`, **tête entière** (droit, retrousse, bouton, aquilin) | 4 | 0,21 à 0,26 % | 0,00 % |

Avec les preuves antérieures (`alarRim` : charnu, droit, epate, fin), `alarRim` est maintenant rendu sur les **14 familles**.
`morph.alae.asymmetry` l'est sur **11** : les 10 ci-dessus et `droit` (`artefacts/nose-volume/`) ; charnu, epate et fin n'ont pas été rendus dans cette passe.
`depthSkew` n'a pas été relancé ici (prouvé sur epate le 16 déc.).

## Lecture visuelle (planches `alarRim-*.png`, `asymmetry-*.png`)
- **`morph.alae.asymmetry`** : net et cohérent sur les 10 familles. Une aile monte, l'autre descend, les deux narines s'inclinent en sens inverse, le côté le plus haut montre plus d'ouverture. Le sens du réglage est le même partout.
- **`volume.alarRim`** : présent partout (aucune famille à 0), mais **discret** : une narine se découvre davantage et un reflet de lèvre apparaît de ce côté, c'est tout. Sur `bifide` (gros plan zoomé, 3,6×) le rebord rétracté laisse aussi une encoche en dents de scie au sommet de l'aile : la lecture « rebord rétracté » est correcte, la propreté du contour ne l'est pas.
- **Aucune des deux ne modifie la silhouette** (0,00 %) : elles ne se lisent que dans l'intérieur du nez.

## Jugement critique
- À l'échelle de la **tête entière** les deux leviers combinés changent 0,21 à 0,26 % des pixels : **invisible** à l'œil sur `tete-entiere.png`. Ils ne servent qu'en gros plan, comme le disait déjà `NOSE-VOLUME-REMAINING.md` ; cette passe le chiffre sur 4 familles, elle ne le corrige pas.
- Le rendu du nez en gros plan à 25° reste une masse en ton d'ombre à bandes irrégulières : l'asymétrie s'y lit, mais ce n'est pas un nez convaincant en soi. Non corrigé ici.
- Le jugement esthétique reste le tien.

## Peaux foncées : mesure, pas correction
Hypothèse testée : le nez noir viendrait du banc de preuve, qui ne passe pas `shadowTint` alors que `head_3d` le passe. **Réfutée** : pour les graines 2, 4 et 102 `shadowTint` vaut `null` et les rendus avec et sans sont identiques.
Cause chiffrée (`tonesOf` du modèle de lumière partagé, lumière `three-quarter-right`) : luminance du ton d'ombre ÷ luminance de la peau.
| Peau | Peau | Ombre | Rapport | Ton de cœur |
|---|---|---|---|---|
| `#ceb692` (graine 102) | 185 | 96 | 0,52 | 63 |
| `#7c694e` (graine 2) | 108 | 29 | 0,27 | 5 |
| `#704e46` (graine 4) | 87 | 13 | 0,15 | 1 |
| `#6e4429` | 77 | 8 | 0,10 | 0 |
Sur ces peaux la joue dans l'ombre est elle aussi presque noire (`sonde-shadowtint.png`, 3 graines × avec / sans `shadowTint` ; produite par un script jetable non conservé) : ce n'est donc pas un défaut propre au nez, c'est la baisse de clarté constante du modèle partagé qui s'écrase sur le noir. Non corrigé : toucher `tonesOf` change toutes les têtes et les références de régression ; à arbitrer.

## Restes (par composant)
- Asymétrie : `morph.alae.asymmetry` sur charnu, epate, fin ; `depthSkew` sur les 13 autres familles ; forme du contour alaire par côté hors rebord ; contour en dents de scie de `alarRim` à +1 (bifide) à nettoyer ou à justifier.
- Tête entière : aucun levier d'asymétrie lisible (0,2 %) ; seule une refonte d'échelle ou de style (contour, ombre) pourrait y changer quelque chose.
- Peaux foncées : correction du modèle de lumière partagé (`src/relief/model.ts`, `tonesOf`) à arbitrer.
- Tests : la suite complète et les fichiers `nose-volume*.test.ts` n'ont **pas** été relancés dans cette passe (plus de 5 min par fichier sur la machine utilisée) ; aucun code de `src/` n'a changé.

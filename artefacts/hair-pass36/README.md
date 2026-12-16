# Artefacts passe 36 — preuves visuelles

Têtes entières rendues à 1800 px, graines et couleur identiques avant (code de la passe 35, commit 8f13396) et après (passe 36). Rendu : `scripts/hair-grammar/render-pass34.ts`, cheveux `#2a1d18`.

| Fichier | Ce qu'il montre |
|---|---|
| `01-wavybob-avant-apres.png` | carré ondulé, graines 3 et 7 : reflets en rubans qui suivent la mèche (avant : blobs ovales sur les côtés) |
| `02-wavylong-avant-apres.png` | longs ondulés, graines 3 et 7 |
| `03-fils-volants-graines-68-89-165.png` | les 3 têtes qui avaient 1–2 fils volants : elles en portent maintenant |
| `04-racine-sleek-bob-avant-apres.png` | `sleek` et `bob` graine 3 : le coin carré des rideaux aux tempes est arrondi du côté gauche ; **un petit cran subsiste à droite sur `bob`** (dépassement résiduel mesuré 0,045 / 0,049 H) |

Défauts visibles sur la planche 04, déjà présents avant (non traités) : reflet en **pointe horizontale à hauteur d'oreille** sur `sleek` et `bob`, bande noire rectangulaire le long du visage sur `bob`, retombée de `sleek` en rectangle à pointes. Autres limites : modelé encore en paliers dans les zones sombres, ourlet de nuque en dents de scie, reflets encore en lentille sur `sleek` et `bob`. Voir `docs/HAIR-PASS36-REMAINING.md`.

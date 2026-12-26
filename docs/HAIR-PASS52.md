# Passe 52 — `gen:sweep` (réf. 05) : une chevelure d'un seul tenant, asymétrique, qui suit la tête

Confrontation ligne par ligne à la fiche : `HAIR-PASS52-ATLAS.md`, `-ATLAS-2.md`, `-ATLAS-3.md`.
Tête tournée : `HAIR-PASS52-POSE.md`. Reste à faire, par composant : `HAIR-PASS52-REMAINING.md`.
Preuves : `artefacts/hair-pass52/` (planches en têtes entières).

## Portée : ce qui a été jugé pertinent
- La référence est un trois-quarts en pied, le moteur rend une tête : un recalage pixel sur pixel n'a pas de
  sens. On compare des DENSITÉS (paliers de ton, palette OKLab, bords internes) et on juge à l'œil.
- Aucune nouvelle primitive de matière : les nappes, plis et reflets existants sont réutilisés.
- Module visage : seuls les favoris sont corrigés (ils coupaient l'oreille en bande à bouts carrés).

## Défauts vus au rendu (passe 51), et correction
| Défaut | Correction | Fichier (`src/hair-grammar/`) |
|---|---|---|
| Dos en cinq lames posées côte à côte | UNE nappe continue, ourlet de 4 ou 5 mèches | `sweep/back.ts`, `sheet/hem.ts` |
| Ourlet en rangée de crocs égaux | rythme : une mèche dominante, des moyennes, des petites | `sweep/back.ts` |
| Coiffure en miroir (deux rideaux jumeaux) | côté balayé évasé en S ; côté raie étroit et court | `sweep/guides.ts`, `spec.ts` |
| Coin à la tempe, encoche sur la joue | lisière en un arc, raccord tangent | `sweep/guides.ts` |
| Deux éclats : dôme aplati | un seul éclat ; lumière douce côté raie | `sweep/paint.ts` |
| Dos rouge moyen uniforme | deux valeurs franches : bordeaux et rubans cuivre | `sweep/back.ts` |
| Éclats anguleux sous le cou | les plans clairs du dos naissent en fondu sous la nuque | `sweep/back.ts` |
| Trait perdu sous une mèche | chaque détail du dos découpé à la silhouette | `sweep/profile.ts`, `repr/restitute.ts` |
| Crâne nu dès 1° de lacet | le dessin suit la tête jusqu'à 30° | `repr/pose-profile.ts` |
| Favoris en bande carrée sur l'oreille | effilés, en retrait devant le pavillon | `src/face/beard-geometry.ts` |

`sweep/back-locks.ts` est supprimé (remplacé par la nappe et son ourlet).

Les plages de `spec.ts` ont changé (tempe, ampleur, longueur, côté raie, évasement, oreille dégagée plus souvent) :
une même graine ne rend pas la même coiffure qu'en passe 51.

## Mesures (`scripts/hair-grammar/compare-ref05.py`, `measure-flatness.py`)
| Grandeur | Référence | Passe 51 | Passe 52 |
|---|---|---|---|
| bords nets internes (moins = plus lisse) | 3,8 % | 8,2 % | 7,5 % |
| palette OKLab, distance médiane / p90 | — | 0,030 / 0,063 | 0,029 / 0,065 |
| lumière | 54,7 % | 44,1 % | 38,5 % |
| ombre | 9,1 % | 32,0 % | 23,3 % |
| ombre profonde | 23,7 % | 16,9 % | 31,5 % |
| reflet | 7,0 % | 3,7 % | 3,4 % |
| encre | 5,5 % | 3,2 % | 3,3 % |

Lecture honnête : les tons moyens en trop diminuent et la palette médiane se rapproche, mais la part de lumière
RECULE (la nappe arrière est plus grande et plus sombre) et l'ombre profonde dépasse la référence.

## Couche de vérification (géométrie, anatomie, style)
Ajouts dans `sweep/verify.ts` et `verify-form.ts` : lisière anguleuse (> 36°), bord du visage découvert côté
raie, côtés jumeaux, plusieurs éclats, dos en morceaux cernés, nappe arrière qui se recoupe.
`scripts/hair-grammar/lib-render-verify.ts` : lacet imposé (`yawDeg`) et part d'œil couverte (`eyeCover`).

Seuils pixels de `sweep` RELEVÉS parce que l'asymétrie est désormais voulue : asymétrie 0,33 → 0,48 (mesuré
0,43 au plus), emprise 1,85 → 2,0 (mesuré 1,91). Ils sont plus lâches qu'avant pour un côté manquant.

## Résultats
- `verifySweep` : 0 défaut sur 1 000 graines.
- Pixels de face : 0 défaut sur 48 rendus (24 graines × visages 321 et 900).
- Pixels tête tournée : 0 alerte et aucun œil couvert sur 224 rendus (16 graines × 2 visages × 7 lacets).
- `tests/hair-pass47` à `52` et `face-variety` : 87 tests au vert.
- `face-variety` : 4 empreintes réenregistrées à cause des favoris ; différence de structure contrôlée, tout
  ce qui est hors du sous-arbre `sideburn` est identique.

## Reproduire
```
d=artefacts/hair-pass52
npx tsx scripts/hair-grammar/artefacts-pass48.ts $d
npx tsx scripts/hair-grammar/artefacts-pass51.ts $d
npx tsx scripts/hair-grammar/artefacts-pass52.ts $d            # têtes tournées
npx tsx scripts/hair-grammar/artefacts-pass52.ts $d --favoris apres
python3 scripts/hair-grammar/sheet-pass52.py                   # la planche favoris demande aussi favoris-avant.png
npx vitest run tests/hair-pass47 tests/hair-pass48 tests/hair-pass49 tests/hair-pass50 tests/hair-pass51 tests/hair-pass52
```
`favoris-avant.png` se rend avec l'ancien `beard-geometry.ts` (commit `2de97157`) et `--favoris avant`.
Les rendus intermédiaires (`lacet-*`, `favoris-*`, `comparaison-rendu/chauve`) ne sont pas versionnés.

# Passe 51 — `gen:sweep` (réf. 05) : des nappes et des mèches, plus de blocs plaqués

Confrontation ligne par ligne à la fiche : `HAIR-PASS51-ATLAS.md`, `-ATLAS-2.md`, `-ATLAS-3.md`.
Reste à faire, par composant : `HAIR-PASS51-REMAINING.md`. Preuves : `artefacts/hair-pass51/`.

## Portée : ce qui a été jugé pertinent
- La référence est un trois-quarts en pied, le moteur rend une tête de face : un recalage pixel sur pixel n'a pas
  de sens. On compare des DENSITÉS (paliers de ton, palette OKLab, bords internes) et on juge à l'œil.
- Visage, nez, bouche, oreille : hors moteur de cheveux, non touchés.
- Pas de nouvelle primitive de matière : la mèche fuselée existante (`strand/geometry.ts`, `makeLock`) est réutilisée.

## Défauts vus au rendu (passe 50), et correction
| Défaut | Correction | Fichier (`src/hair-grammar/`) |
|---|---|---|
| Nappes avant rayées de bandes parallèles | peu de plans larges, trois lignes de force | `sweep/paint.ts` |
| Dos en plaque pleine (« bavette ») | fond court + cinq mèches fuselées, vrais vides | `sweep/back.ts`, `back-locks.ts` |
| Reflet terminé par un rectangle | dents au milieu, deux longues pointes | `sheet/surface.ts` |
| Raie en coin planté sur le front | longue ligne qui suit le dôme, ombre douce | `sweep/paint.ts` |
| Croissant de lumière détaché côté raie | second éclat déchiré, même couronne | `sweep/paint.ts` |
| Ombre portée en deux bandes dures | trois couches légères | `sweep/paint.ts` |
| Mèches libres en aiguilles | un corps et un filet, largeur +25 % | `sweep/paint.ts`, `guides.ts` |
| Toutes les graines coupées pareil | paramètre `cut` : U, V, diagonale | `sweep/spec.ts`, `back-locks.ts` |
| Bouts sans température | palier `PLUM` (pointes vers le prune) | `repr/palette-lacquer.ts`, `sweep/profile.ts` |

## Second temps : richesse et angles discrets
| Ajout ou correction | Détail | Fichier |
|---|---|---|
| Lisse OU ondulé | paramètre `flow` (≈ 40 % ondulé) ; reflets de vague sur les crêtes | `sweep/shape.ts`, `wave-light.ts` |
| Mèche de visage | paramètre `tendril` (≈ 55 %), ombre portée, hors bouche et yeux | `sweep/tendril.ts` |
| Deux flancs jumeaux | flanc raie plus clair, halo tiré par graine (profondeur, 2 à 4 dents) | `sweep/paint.ts` |
| Pointes de mèches fourchues | corps à demi-largeur bornée à zéro | `sweep/guides.ts` |
| Noir en aplat, reflet crème | reflet froid repris de `appearance/hair-light.ts`, ton moyen relevé | `repr/palette-lacquer.ts` |

`cut`, `flow` et `tendril` sont tirés APRÈS les anciens paramètres ; le reste du tirage est inchangé.

## Mesures (`scripts/hair-grammar/compare-ref05.py`, `measure-flatness.py`)
| Grandeur | Référence | Passe 50 | Passe 51 |
|---|---|---|---|
| bords nets internes (moins = plus lisse) | 3,8 % | 13,8 % | 8,2 % |
| palette OKLab, distance médiane / p90 | — | 0,040 / 0,070 | 0,030 / 0,063 |
| lumière | 54,7 % | 43,9 % | 44,1 % |
| ombre | 9,1 % | 29,7 % | 32,0 % |
| ombre profonde | 23,7 % | 18,6 % | 16,9 % |
| reflet | 7,0 % | 3,8 % | 3,7 % |
| encre | 5,5 % | 3,9 % | 3,2 % |

Lecture honnête : la palette et la lisibilité se rapprochent ; la lumière revient au niveau de la passe 50 mais
reste sous la référence, et l'ombre profonde s'en éloigne un peu. Voir le reste à faire.

## Couche de vérification (géométrie, anatomie, style)
Ajouts dans `sweep/verify.ts`, mesures dans `sweep/verify-form.ts` :
- moins de quatre mèches au dos, pointes alignées, ou aucun vide entre elles : refusé ;
- reflet à bout coupé (angle au bout > 128°, halo, cœur et reflets de vague) : refusé ;
- mèche de visage absente ou posée sur un trait du visage, ondulation sans reflet de vague : refusées ;
- raie absente, courte ou en coin (élancement < 14) : refusée.

Résultat : 0 défaut sur 300 graines ; 0 défaut sur pixels pour 48 rendus (24 graines × visages 321 et 900).
Contrôle de forme seul, poussé à 1 500 graines : 0 défaut. Marge étroite : asymétrie 0,322 pour 0,33 permis. Ces contrôles refusent une coiffure cassée,
ils ne jugent pas sa beauté.

## Reproduire
```
npx tsx scripts/hair-grammar/artefacts-pass48.ts artefacts/hair-pass51
python3 -I scripts/hair-grammar/compare-ref05.py references/hair/05.jpg artefacts/hair-pass51/comparaison-rendu.png \
  artefacts/hair-pass51/comparaison-chauve.png artefacts/hair-pass51/comparaison-ref05.json artefacts/hair-pass51/comparaison-ref05.png
npx tsx scripts/hair-grammar/artefacts-pass51.ts artefacts/hair-pass51
python3 scripts/hair-grammar/sheet-pass51.py
python3 -I scripts/hair-grammar/measure-flatness.py references/hair/05.jpg artefacts/hair-pass51/comparaison-rendu.png \
  artefacts/hair-pass51/comparaison-chauve.png scripts/hair-grammar
npx vitest run tests/hair-pass47 tests/hair-pass48 tests/hair-pass49 tests/hair-pass50 tests/hair-pass51
```

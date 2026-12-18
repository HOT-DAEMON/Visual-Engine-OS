# Passe 40 — mesures (réf. 60) et comparaison au moteur

Script : `scripts/hair-grammar/measure-pass40.py` → `src/hair-grammar/sleek/measures-pass40.json` (relire ce fichier pour les 9 fentes une à une). Sortie moteur : `scripts/hair-grammar/measure-pass40-bounds.ts 60 [nocut]`, méthode identique (`verify40.slitShape` : médiane glissante 0,144 H, seuil 0,0047 H = 2 px de la 60, lissage [1,2,1]).

## État de chaque valeur
| Grandeur | État | Valeur |
|---|---|---|
| profondeur des fentes | observé (n = 9, une image) | méd 0,016 H, max 0,049, IC90 méd [0,004 ; 0,02] |
| cv de la profondeur | observé | 0,87, IC90 [0,54 ; 1,17] |
| largeur à 10 % de la profondeur | observé, MAJORANT (JPEG, σ = 1 px) | méd 0,014 H [0,009 ; 0,033], IC90 [0,012 ; 0,021] ; fentes ≥ 0,01 H (6 sur 9) : 0,015 |
| forme w50/w10 | observé | 0,556 (V : 0,5 ; U : 1), IC90 [0,43 ; 0,64] |
| part du bord en fente | observé | 0,179 ; 16,2 fentes / H |
| ondulation lente du bord | observé | 0,007 H |
| grain haute fréquence du bord | BORNE haute (JPEG inclus) | 0,005 H |
| longueur d'onde de l'ondulation (0,35 H) | déduit | — |
| 3 fentes de 0,002-0,004 H | bruit | largeur à 10 % sans sens ; exclues de la comparaison de largeur |

## Moteur, 60 graines (sleek et carré, mêmes valeurs : même frange)
| Grandeur | Passe 39 | Passe 40 | Observé |
|---|---|---|---|
| n fentes (compte passe 39) | 12 | 9 | 9 |
| profondeur médiane | 0,013 | 0,014 | 0,016 |
| cv de profondeur | 0,42 | 0,53 | 0,87 (IC [0,54 ; 1,17]) |
| forme w50/w10 | 0,667 | 0,50 | 0,556 |
| part du bord en fente | 0,32 | 0,19 | 0,179 |
| **largeur à 10 %, fentes ≥ 0,01 H** | 0,032 | **0,028** | **0,015 (IC [0,012 ; 0,021])** |
| rapport de bouts francs (médiane) | — | ≥ 2× passe 39 | bout coupé |

## Écart NON résolu : largeur au bord
Le moteur reste ~1,8× trop large (0,028 contre 0,015) ; dans la plage observée [0,009 ; 0,033] mais médiane hors IC. Ablations faites (60 graines) : jour entre paquets ÷ 2 → largeur inchangée (0,028) ; ondulation lente à 0 → 0,024 ; grain à 0 → 0,028. Ce n'est donc ni le jour tiré, ni l'onde, ni le grain : cause non isolée, soupçon sur le profil des flancs de chaque bout (arrondi de la queue). À l'œil (`artefacts/hair-pass40/03`), le bord garde de petites encoches arrondies, pas des fentes verticales.
## Limites
n = 9, une image, un mannequin blanc : les intervalles sont larges et la 60 ne prouve pas que d'autres coupes (pointue, dégradée) sont hors famille. Vérifié à l'œil, non chiffré : 02, 21, 28, 47 (bord bas franc, quasi horizontal, paquets séparés par des fentes fines, aucune rangée de dents) ; 50 (gros plan sans échelle) et 21 (trait d'encre épais) non mesurables.

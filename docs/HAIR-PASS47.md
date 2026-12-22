# Passe 47 — Famille « nappe balayée » (`gen:sweep:<graine>`, référence 05)

## Demande et jugement critique
Demande : des cheveux qui ne ressemblent plus à des blocs plaqués, nourris par les références et leur atlas, polis, avec une vérification géométrie / anatomie / style.

Retoucher encore les bandes existantes aurait gardé leur cause (largeur presque constante, bouts coupés, pose en dalle). L'atlas 05 décrit une autre grammaire : **quelques grandes nappes courbes**, pas des milliers de mèches. Elle est ajoutée comme famille NOUVELLE ; aucune famille existante n'est modifiée. Vérifié avant de coder : aucune famille générée ne porte de grande nappe à raie latérale sans frange (`sleek` = frange + rideaux ; `wavy` = frange rideau ondulée).

## Construction (`src/hair-grammar/sweep/`)
| Module | Rôle |
|---|---|
| `spec.ts` | paramètres tirés par graine : côté du balayage, raie, lisière, tempe, volume, largeurs, longueur, oreille dégagée, pointes, ondulation, séparations, dents du reflet |
| `curves.ts` | Béziers, **lentilles** (nulles aux deux bouts), bande de reflet déchirée, retrait pour le liseré |
| `shape.ts` | silhouette, pointes courbes inégales, sous-couche, panneaux, séparations, reflets, ombre sur le front, fond de nuque ; miroir et ondulation communs à toutes les pièces |
| `profile.ts` | profil `RibbonProfile` : toutes les pièces sont découpées par la silhouette (sauf l'ombre du front) |
| `verify.ts` | couche G/A/S sur la géométrie |

Couleur : les pièces passent par la palette des cheveux (toute teinte, dégradé compris) ; seul le reflet est un crème en transparence.

## Vérification
- Géométrie (200 graines) : silhouette et fond sans recoupement, coordonnées finies, masse présente à toutes les hauteurs.
- Anatomie : dôme du crâne couvert, yeux / nez / bouche / menton dégagés.
- Style : flancs non filiformes, dents du reflet irrégulières, pointes à hauteurs différentes.
- Pixels : entrée `sweep` dans la couche commune `scripts/hair-grammar/lib-render-verify.ts` (graines 1-24 × 2 visages).
- Défauts trouvés et corrigés pendant la passe : silhouette recoupée (graines 98, 142, 151, 184), marche à la tempe avec l'oreille dégagée, fond de nuque en dents de scie, mèche folle lue comme une antenne.

## Preuves
`artefacts/hair-pass47/` : têtes entières (8 graines, 4 teintes, 2 visages), planche avec la référence 05, rapport JSON.
Reproduire : `npx tsx scripts/hair-grammar/artefacts-pass47.ts` puis `python3 scripts/hair-grammar/sheet-pass47.py`.

Restes : `HAIR-PASS47-REMAINING.md`.

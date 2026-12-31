# Nez — Priorité 3 : courbures du dos et lecture de face

## Loi partagée (`src/face/nose/morph.ts`)
Face 2D, profil et 3D lisent `dorsumRelief(t, bridge)`.

| Réglage (`nose.morph.bridge`) | Effet |
|---|---|
| `hump`, `humpAt` | relief osseux et sa position (existants) |
| `humpSpan` (−1 … 1) | bosse courte et anguleuse ↔ longue convexité |
| `cartilage` (−1 … 1) | tiers inférieur creux (tremplin, S) ↔ bombé (« bec ») |

La bosse est fermée au repère osseux (t = 0,22) et s'ouvre jusqu'à t = 0,58. Son amplitude de profil est passée de
0,04 à 0,027 × hauteur de tête : à 0,04, `aquilin` et `busqué` dessinaient une marche à angle droit.

## Lecture de face (`nose-volume/dorsum-read.ts`, `cel.ts`, `matter.ts`)
- Relief mesuré sur le champ, écart à la corde racine → supra-pointe ; dessiné à partir de 0,011 U, plein à 0,024 U.
- Bosse : l'ombre naît au-dessus d'elle, s'élargit à son sommet, et un reflet en amande marque la crête.
- Creux : l'ombre naît sous lui, jamais plus bas que `DIP_MAX` (0,66).
- Arête continue (racine peu creusée, `grec`) : longue ligne claire, exclue si le dos se creuse.
- Les deux bords de l'ombre ne se croisent pas (`OUTER_GAP`).

## Signatures de familles modifiées
`aquilin`, `busqué`, `retroussé`, `tombant`, `cabossé` (et `domes` sur `fin`, `retroussé`, `charnu`, `tombant`).

## Mesure de face (14 familles, 91 paires, part des pixels du cadrage qui diffèrent)
| | avant | après |
|---|---|---|
| moyenne | 8,49 % | 9,57 % |
| médiane | 8,03 % | 9,57 % |
| droit / busqué | 0,94 % | 3,09 % |
| droit / cabossé | 0,80 % | 2,63 % |
| busqué / cabossé | 0,80 % | 1,95 % |
| droit / ensellure | 1,75 % | 1,85 % |
| droit / bifide | 2,26 % | 2,20 % |

La mesure compte des pixels : elle ne remplace pas le jugement à l'œil.

## Preuves (`artefacts/nez-p3/`)
`01-face-avant`, `02-face-apres`, `03-tete-entiere`, `04-dos-profil`.
Scripts : `scripts/nose-volume/artefacts-p3-face.ts` et `artefacts-p3.ts <section>`.

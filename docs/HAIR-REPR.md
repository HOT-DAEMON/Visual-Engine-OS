# Moteur capillaire — contrat de représentation commun (fusion à trois niveaux)

Code : `src/hair-grammar/repr/` · branchement : `src/render/face/hair-reference.ts` (+ 3 lignes dans `hair.ts`) · tests : `tests/hair-repr-*.test.ts` · preuves : `artefacts/hair-repr/`.
Suite : `HAIR-REPR-CELL04.md` (extraction de la cellule 04) · reste à faire : `HAIR-REPR-REMAINING.md`.

## Problème
`grammarToHairLocks()` reçoit des `PaintedLock` (mèches 3D). Il ne reçoit pas de `RibbonProfile`. Et `HairLock` ne sait pas porter : bandes iso-ton, masses pleines indépendantes, niveaux de gris, rubans avec leurs rôles (hair/face/eye), contours à trous, repères anatomiques de la référence.
Aucune des deux méthodes n'est supprimée (`HAIR-GEOM-BRIDGE.md`). On ne force pas un ruban 2D en `LockSpec` : il n'a ni racine 3D, ni profondeur, ni trajectoire.

## Les trois niveaux (`HairRepresentation`, `repr/types.ts`)
| Niveau | Contenu | Constructeur | Perte |
|---|---|---|---|
| `faithful` | le `RibbonProfile` tel qu'extrait (rubans, masses, tons, bandes, repères) | `faithfulRepresentation` | aucune (IoU 1,0000, écart de gris 0) |
| `procedural` | un `LockSpec`/`PaintedLock` générés | `proceduralRepresentation` | n'a pas de référence |
| `hybrid` | `faithful` INTACT + mèches `HairLock` dérivées + `links` | `hybridRepresentation` | la couche fidèle reste la source |

Chaque `RibbonLink` relie une mèche à son ruban d'origine : `relation`, `provenance`, et SURTOUT `rootKnown: false`, `depthKnown: false`. Le contrat refuse un lien qui prétend connaître la racine 3D ou la profondeur, un lien orphelin, un hybride sans lien (tests négatifs dans `hair-repr-hybrid.test.ts`).
`ReprAnchor { eye, pose, contourTolU }` dit sur quelle vue la référence est valable (œil proche à droite de l'image, 3/4, tolérance 0,05 u).

## Essai essentiel : restituer sans rien perdre
`restituteGroup` pose le groupe SVG du profil par une similitude (échelle `k` + translation) calée sur les repères du visage ; gris → teinte des cheveux par `hairPalette` (monotone : le plus clair reste le plus clair ; bornes `TONE_HI 0,35`, `TONE_LO −0,8`, encre −1, gris 30…240).
`verifyRepresentation` mesure, par niveau : géométrie, anatomie, style, FIDÉLITÉ (IoU de silhouette, écart de gris, histogrammes, nombre de chemins, empreinte `fingerprint`). Les 4 références (`builtin.ts` : ref-01 tousled, ref-02 side_sweep, ref-03 swept_back, ref-04 undercut_bun) : OK, IoU 1,0000.
`checkHairLockContract` valide aussi `rank` (règle ajoutée) ; `rankOfWidth` est partagé avec les mèches dérivées.

## Branchement dans `renderHair` (FAIT)
- Schéma : `hair.reference: { id, layers: 'auto'|'bands'|'ribbons' } | null` (défaut `null`).
- `referenceHair()` : champ absent, id non enregistré, ou pose hors lacet → renvoie `null` et le rendu historique tourne, OCTET POUR OCTET (test).
- Garde de pose MESURÉE, pas supposée : `contourGap` = distance œil proche → contour lointain sur la tête posée − celle de la référence ; il faut `|écart| ≤ contourTolU`. `fitYaw` balaie 0–75° par 0,5° (signe négatif pour un œil proche à droite). Hors lacet (+15°, de face) : repli procédural (artefact 06).
- Ancrage sur le nœud `eyeR` de la tête POSÉE (pas sur les repères de face), sinon les cheveux flottent.
- `toneExclusion` : masque SVG (solides visage/œil + boîtes `protect`) appliqué aux seules bandes de ton, jamais à l'encre (artefact 04 : taches de ton sur le visage supprimées).

## Couche hybride (`repr/hybrid.ts`)
`ribbonsToLocks(P, map, headW)` → `{locks, links, dropped}` : une `HairLock` 2D par ruban cheveux (calque `front`, `profile: 'ribbon'`, ton d'après le gris), rang d'après la largeur. Sur ref-04 : 103 mèches ← 103 liens, rangs fine 45 / hairline 58 (aucune `mass`/`main` avec les rubans seuls : les masses pleines restent des solides, pas des mèches). Artefact 05.

## Ce qui n'est PAS ce contrat
Pas de rotation 3D des cheveux restitués (2D plat), pas de racine ni de profondeur : voir `HAIR-REPR-REMAINING.md`.

## Passe 15
Cellules 05-12 : `HAIR-BOARD-ROWS.md` ; vérification du rendu dans la tête du moteur : `HAIR-RENDER-VERIFY.md` ; masses → mèches : `solidsToLocks` (`repr/hybrid.ts`, `SolidLink`).

# Moteur capillaire — passe 18 : références de FACE (08 puff bouclé haut, 14 couronne afro bouclée)

Suite de `HAIR-REFS-IMAGES.md` (passe 16, h09) et `HAIR-PASS17-REMAINING.md`. Reste à faire : `HAIR-PASS18-REMAINING.md`. Vitesse : `HAIR-PERF-PASS18.md`. Vérification : `HAIR-RENDER-VERIFY.md`. Preuves : `artefacts/hair-pass18/` (régénérables : `scripts/hair-grammar/artefacts-pass18.sh`).

## Ce qui est nouveau
1. Deux coiffures extraites d'IMAGES de face : `ref-h08-curly_high_puff` (`references/hair/08.jpg` : chignon haut + boucles latérales, crayon clair) et `ref-h14-curly_afro_crown` (`14.jpg` : couronne afro bouclée fleurie, crayon sombre). Profils `profiles/curly_high_puff.ribbons.json`, `curly_afro_crown.ribbons.json`, enregistrées par `repr/builtin-refs-front.ts` (`HAIR_REFS_FRONT`, ajoutée à `ALL_BUILTIN`). Rendu par la couche `bands` (`hair.reference = { id, layers: 'bands' }`).
2. Premier support des références de FACE (`anchor.pose: 'frontal'`) : elles n'ont pas de contour lointain pour `fitYaw`.
3. Fond sombre sous le visage (`jawBacking`) et vérification du rendu étendue à ces références.

## Vérifié avant d'implémenter (rien n'est recodé)
- Chaîne `make-ref-cfg.py` → `make-cell-cfg.py` → `analyze-cell.py` → `trace-bands.py` : réutilisée. Ajouts : `ref-table-frontal.py` (table des repères de face, mesurés à la grille sur l'image d'origine), options de cellule `no_ear_box`, `clip_boxes_to_face`, `count_limits`.
- `refMapFromFace`, `fitYaw`, `contourGap`, `posedContourU`, `restituteGroup`, `referenceHair`, `verifyRestitution` : étendus, pas dupliqués.
- Le masque de visage du moteur (`outlinePath(lm.outline)`) existait : réutilisé pour le fond sous le menton.

## Restitution d'une référence de face (`restitute.ts`, `hair-reference.ts`)
| Point | Choix |
|---|---|
| Lacet | `fitYaw` rend 0° pour `frontal` ; restituée seulement si le lacet de la tête < 1° ET `|contourGap| ≤ contourTolU` (0,08) ; sinon repli procédural (jamais de déformation) |
| Échelle | `refScale` : hauteur (menton − œil) comme les références 3/4, puis largeur (œil proche → bord lointain du crâne posé) bornée à ±12 % (`FRONTAL_WIDTH_FIT`) |
| Œil | l'orbite DESSINÉE du moteur (centre de l'orbite) sert d'origine de la similitude |
| Fond sous le menton (`jawBacking`) | anneau explicite dans la représentation (`JAW_RING_14`), peint dans le ton le plus sombre des bandes (`jawBackingFill`) et MASQUÉ par la silhouette de la tête du moteur : seul l'écart entre le menton du moteur et la masse extraite est comblé. Première version = encre pure : deux ailes noires à bord dur ; remplacée |

## Extraction (pixel par pixel, `scripts/hair-grammar/`)
- 08 : œil proche (image droite), repères mesurés à la grille, polygone de visage, coupe du cou courbe (`neck_cut`), `count_limits [10, 400]`.
- 14 : dôme fermé par une ellipse (`dome_cut`), coupe du cou courbe, polygone de visage FESTONNÉ (`scallop` : bord « mangé » par les boucles, déterministe), boîtes de traits bornées à l'étendue du polygone sur TOUTE leur hauteur (`make-cell-cfg.py`, `_clip`), `count_limits [40, 600]` (462 rubans).
- Défaut trouvé par la couche de style : « plus long bord rectiligne » (au-dessus du seuil de 0,22 H) sur 14 — les deux côtés du trou de visage étaient des verticales de ≈ 120 px (polygone + boîtes d'yeux). Corrigé à la source (arcs de joue convexes, festons, boîtes bornées) : aucun seuil assoupli ; bord le plus long mesuré 95–109 px de grille (graines 321, 42, 1000) contre 184 avant.

## Plage de rubans propre au profil
`ribbon-verify.ts` bornait le nombre de rubans de cheveux à 40–400 pour tous les profils. Un dessin clair en compte peu (08 : 20), un afro bouclé beaucoup (14 : 462). Champ optionnel `RibbonProfile.countLimits` (défaut inchangé 40–400, 12 profils existants intacts), porté par `analyze-cell.py` (`count_limits`).

## Résultats de la couche de vérification (4 graines : 321, 7, 42, 1000 ; `artefacts/hair-pass18/09-verification-08-14.json`)
- 08 : restituée 4/4, 19 contrôles verts × 4 (écarts de contour −0,010 ; 0,043 ; 0,005 ; −0,006).
- 14 : restituée 3/4, 19 contrôles verts × 3 (écarts 0,032 ; 0,045 ; 0,035). Graine 7 : écart 0,104 > 0,08 (visage trop large) → repli procédural ; c'est le comportement voulu.

## Essai NON retenu
- Référence 12 (croquis d'enfant, chignon en désordre) : extraite, rendue, puis RETIRÉE du code, de la table, du profil et de la cellule : bords de coupe plats, taches brun-rouge, masse informe, écart de contour −0,098 (hors tolérance). Repères mesurés conservés dans `HAIR-PASS18-REMAINING.md`.

## Tests
`tests/hair-refs-front.test.ts` (enregistrement, inventaire, `countLimits`, lacet 0°, 4 graines × 2 réfs, repli nommé, rendu principal à lacet 0° et `null` à 20°) ; `tests/hair-render-verify.test.ts` exclut les réfs de face (12 réfs 3/4 inchangées) ; `tests/hair-repr-hybrid-masses.test.ts` couvre maintenant 08 et 14.

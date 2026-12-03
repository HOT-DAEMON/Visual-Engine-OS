# Moteur capillaire — passe 16 : références tirées d'IMAGES (`references/hair/`)

Passe 15 : `HAIR-BOARD-ROWS.md`. Reste à faire de cette passe : `HAIR-PASS16-REMAINING.md`. Vérification : `HAIR-RENDER-VERIFY.md`. Preuves visuelles : `artefacts/hair-refs-h09/`.

## Ce qui est nouveau
1. Une coiffure extraite d'une IMAGE entière (et non d'une cellule de planche) : `ref-h09-braided_updo`, d'après `references/hair/09.jpg` (chignon haut de tresses collées + grosse tresse latérale, dessin au crayon, trois-quarts, lacet ajusté ≈ −38°, écart de contour −0,0013 u).
2. Le pipeline d'extraction accepte maintenant des images à grande échelle et au crayon (options ci-dessous, toutes DÉSACTIVÉES par défaut : les 11 profils existants se régénèrent à l'identique, sauf les tons corrigés au §3).
3. Deux défauts de ton listés dans `HAIR-REPR-REMAINING.md` sont traités (§3).
4. La couche de vérification du rendu couvre 12 références × 4 graines.

## Vérifié avant d'implémenter (rien n'est recodé)
- `HairRepresentation` / `faithfulRepresentation` / `registerRepresentation` : réutilisés tels quels (`repr/build.ts`, `registry.ts`).
- `build()` de `make-cell-cfg.py` : réutilisé par `make-ref-cfg.py` (mêmes polygones, mêmes bornes) ; seules les surcharges qu'il acceptait déjà (`poly`, `skin`, `face_extra_boxes`, `ink_t_face`…) servent.
- Couche `bands` de `trace-bands.py` et sa peinture (`hair.reference.layers`) : existantes ; seul un mode « cheveux seuls » est ajouté.
- `fitYaw`, `verifyRestitution`, `inventory` : inchangés.

## Options d'extraction ajoutées (`analyze-cell.py`, `trace-bands.py`, `make-cell-cfg.py`)
| Option | Rôle |
|---|---|
| `image_scale` | rééchantillonne l'image (INTER_AREA) à ≈ 110 px par unité de tête : tous les seuils de l'extracteur sont réglés pour cette échelle (sinon tout devient « plein ») |
| `hair_mask_paper_t` | masque cheveux = silhouette de ce qui n'est pas du papier (fermée, trous remplis) : adapté au crayon, où l'encre ne ferme pas les contours |
| `trace_hair_only` + `hair_cut_polys` + `cut_y` | bandes de ton tracées sur les cheveux seuls (visage, boîtes et polygones de visage retirés). `hair_cut_polys` = zones exclues (passe 17 : t-shirt, tresses avant, pendants de h09), appliquées aux bandes ET aux rubans (`analyze-cell.py`) ; une pointe hors cadre n'est plus taillée : le cadre va au bord de l'image |
| `face_soft_from` + `soft_dark_t` | polygones de visage « mous » : seul le clair est retiré, la masse sombre reliée aux cheveux reste (bord naturel) |
| `tone_skin_taper_px` | rayon de proximité du ton aux cheveux qui décroît en continu avec la distance signée à la peau (au lieu d'un bord dur) |
| `tone_prune_far_px` | supprime les composantes de bande qui ne touchent pas les cheveux (dilatés) |
| `cfg_override` | surcharge de réglages par cellule (h09 : `ink_t` 85, `tone_sigma` 1,3, 8 niveaux 240…126) |

## §3 Corrections de ton
- Traînée de gris sur la mâchoire de ref-03 : FAIT (`tone_prune_far_px: 5`). Preuve : `artefacts/hair-refs-h09/06-avant-apres-swept_back.png`.
- Taches de ton à bord plat sur le front (09, aussi 05-07, 08, 10, 12) : PARTIEL. Le rayon de proximité décroît maintenant en continu vers la peau (`tone_skin_taper_px: 8`) : le bord dur est atténué, mais un liseré gris très clair subsiste sur 09 (visible sur `06-avant-apres-tousled_top_knot.png`, 3e colonne). Réduire encore le rayon enlevait aussi des gris intérieurs : non retenu. Les 214 tests historiques passent, les échecs connus sont inchangés.

## §4 h09 : chaîne de reconstruction
1. Repères mesurés à la grille en px de l'image d'origine (`make-ref-cfg.py`, table `REFS`) : œil proche (327, 418), œil lointain (212, 430), nez, bouche, menton 607, contour lointain 197.
2. Polygones à la main : visage à FRONT DÉGAGÉ (la formule par défaut suppose une frange), peau, oreille, boucle d'oreille, cou.
3. `make-ref-cfg.py` → `cells/h09-braided_updo.json` ; `analyze-cell.py` + `trace-bands.py` → `profiles/braided_updo.ribbons.json` (8 tons, 8 bandes, 9 pleins de cheveux, ≈ 145 rubans de cheveux).
4. Enregistrée par `repr/builtin-refs.ts` (`HAIR_REFS`, ajoutée à `ALL_BUILTIN`). Elle se rend par la couche `bands` (`hair.reference.layers: 'bands'`) : la couche `ribbons` (défaut du schéma) rend mal l'ombrage au crayon (chignon perdu, zones dépendantes de la fermeture de l'encre).
5. Défaut trouvé et corrigé : un long « bord rectiligne » (0,254-0,275 H > 0,22) venait de la boîte d'oreille PAR DÉFAUT de `build()` (rectangle dur dans la masse sombre). `make-ref-cfg.py` la remplace par le polygone d'oreille. Résultat : 19/19 contrôles verts sur 4 graines (`artefacts/hair-refs-h09/07-verification-h09.json`).

## Outils ajoutés
`make-ref-cfg.py` (config depuis image), `render-head.ts` (une représentation sur une tête complète du moteur, cadrage serré ou large), `render-profile.ts` (profil seul), `compare-ref.py` (référence | rendus), `artefacts-h09-verify.ts`.

## Preuves (`artefacts/hair-refs-h09/`)
- `01-reference-vs-bandes-vs-rubans.png` : référence | couche bandes | couche rubans.
- `02…05-tete-complete-seed*.png` : tête COMPLÈTE du moteur, 4 graines, 4 couleurs (blond, brun sombre, roux, gris).
- `06-avant-apres-*.png` : correction des tons (09 front, 03 mâchoire, 07).
- `07-verification-h09.json` : résultats des 19 contrôles × 4 graines.

## Tests
`tests/hair-refs-h09.test.ts` (4) ; `tests/hair-render-verify.test.ts` passe à 12 références (h09 vérifiée en `layers: 'bands'`).

## Passe 18
Références de face 08 et 14 extraites (`ref-table-frontal.py`, `builtin-refs-front.ts`) : `HAIR-PASS18.md` ; restes : `HAIR-PASS18-REMAINING.md`.

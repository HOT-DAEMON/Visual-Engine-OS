# Longue tresse — mesure sur les références (passe 25)

Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md` (chaque phrase disséquée ; chaque valeur = **observed / deduced / unknown**). Famille et générateur : `HAIR-BRAID-FAMILY.md`. Reste à faire : `HAIR-PASS25-REMAINING.md`.

## Références utilisées
| Réf | Vue | H (px) | État de H | Tresses lues |
|---|---|---|---|---|
| 09 | 3/4, fond clair | 378 | observed (`cells/*.json`) | R1, A, B (3 tresses pendantes ; coupées par le bas du cadre) |
| 33 | 3/4, fond sombre | 649 | **deduced** (± 15 %) | Rr, Lc (nattes/tresses sombres sur fond sombre) |
| 41 | face, fond sombre | 254 | observed | L, R (mèches tressées, finissent à ~35 px du bord) |
(42 « planche de coiffures » repérée, non mesurée : vignettes trop petites.)

## Outil
`scripts/hair-grammar/measure-braid.py` (entrée `braid-picks.json` = lignes centrales posées à l'œil, sortie `artefacts/hair-pass25/data/braid-measure.json`, bandes redressées et axes dans `artefacts/hair-pass25/braid-measure/`).
Pour chaque tresse : rééchantillonnage de l'axe par abscisse curviligne → **bande redressée** → recentrage sur l'énergie de texture (sauf `recentre:false`) → largeur (bords par seuil), **période fondamentale** (autocorrélation), **inclinaison des lentilles** (histogramme d'angle des bords, replié), courbure, gris p10 / p50 / p90.

## Ce que la mesure a corrigé (erreurs de ma première lecture)
- Axes A et B dérivaient sur le fond chargé → re-pointés, `recentre:false`.
- Le maximum de l'autocorrélation tombe sur le **double** de la période → règle : premier pic ≥ 0,6 × max.
- Le tenseur d'orientation annulait les V (+a / −a) → histogramme **replié** avant de moyenner.
- 33 et 41 : seuils de luminance inopérants (sombre sur sombre ; largeur « mesurée » 60 px contre ~30 lus) → **non mesurées au pixel**, marquées `reliable:false` : lecture visuelle = `deduced` (confiance 0,5), le reste `unknown` avec raison.
- B exclue : qualité de période 0,18 (axe mal centré).

## Valeurs (H = hauteur de tête)
| Descripteur | R1 (09) | A (09) | 41 | 33 | État |
|---|---|---|---|---|---|
| largeur | 0,146 | 0,114 | 0,118 | 0,085 | 09 observed ; 41, 33 deduced |
| pas / largeur | 0,71 | 0,86 | 0,80 | 0,64 | 09 observed ; autres deduced |
| inclinaison des lentilles | 29,6° | 28,6° | — | — | observed |
| resserrement queue/corps | 0,97 | 0,77 | — | — | observed |
| ombre de racine (lum.) | −0,20 | +0,02 | — | — | observed (c'est de l'**occlusion**, pas un dégradé de matière) |
| gris contour / remplissage / reflet | 0,14 / 0,45 / 0,83 | 0,33 / 0,61 / 0,80 | — | — | observed |
| rangées de lentilles | 3 | 2 | 2 | 2 | deduced (comptées sur la bande) |
| abscisse de l'axe (depuis l'axe du visage) | — | — | 0,41 | — | observed (41 seule est de face) |

## Inconnu (jamais inventé ; `refs.ts → UNKNOWN`)
- **Longueur** : 09 et 33 sont coupées par le cadre ; seule une **borne basse** (≥ 1,0 H). La plage haute 1,6 H du générateur est une **déduction** (genou), pas une mesure.
- **Abscisse latérale en 3/4** (09, 33) : dépend du lacet, non corrigée.
- **Point de racine** : caché sous la masse (chignon, nattes collées, mèches libres).
- **Teinte** : 09 et 33 sont en gris ; le gris d'extraction ne porte que la luminance.
- **Fibres** (niveau 5) : les lignes de mèche sont posées par le générateur, pas relevées.
- **Dégradé racine → pointe et reflets de matière** : non extraits (voir `HAIR-PASS25-REMAINING.md`).

## Échelle des gris
Le gris moteur n'est **pas** la luminance papier : g ∈ [30, 240], le haut est éclairci vers le blanc sur cheveux sombres (`darkLift`). Un reflet papier 0,82 devenait un blanc crème. Conversion : `g = 30 + 210 × 0,85 × luminance` (gain 0,85, `braid.ts → GAIN`).

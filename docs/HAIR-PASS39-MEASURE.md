# Passe 39 — mesure pixel par pixel (références 60 et 06)

Script : `scripts/hair-grammar/measure-pass39.py` (`python3 -I …`), résultat : `src/hair-grammar/sleek/measures-pass39.json`. Étiquettes : **observé / déduit / inconnu**.
Repère : réf. 60 : W = 280 px, H = 424 px, axe x ≈ 341, sommet y = 206, bord de frange y ≈ 460 ; réf. 06 : H ≈ 326,6 px, axe 318, yeux 290, menton 452.

## Méthodes ÉCARTÉES (vérifiées par superposition, mauvaises)
1. Reflets = `R > 190 & G > 55` : capture le HALO blanc de la frange. Remplacé par excès de luminance locale (L − médiane 31×31 > 22), dominante rouge, R > 120, > 38 px du blanc, composantes ≥ 10 px.
2. Bord de frange = « dernier pixel rouge par colonne » : suit les cheveux latéraux et le halo. Remplacé par détection de FENTES (composante claire reliée au mannequin blanc, G > 120 & L > 150, ± 0,42 W de l'axe, bord plat = médiane 61 px, profondeur = bord plat − apex, proéminence 2 px).

## Observé
| Quantité | Valeur | n / limite |
|---|---|---|
| Reflet de calotte, fragments ≥ 10 px | 41 ; longueur médiane 0,025 H ; cv de largeur 0,688 ; cv de gain de gris 0,395 ; écart à l'arc (σ) 0,128 H ; orientation σ ≈ 45° ; cv des intervalles 0,97 ; couverture projetée sur x 0,92 | 1 image (60) |
| Fentes de frange | 9 ; profondeur max 0,049 H, médiane ~0,016 H, cv ~0,87-0,92 ; part de fentes profondes (≥ 0,8 max) 0,222, minuscules (≤ 0,2) 0,333 ; espacement médian ~0,042 H ; autocorrélation lag-1 0,455 (**non significative**, n = 9) | 1 image |
| Bord extérieur de 06 | σ résiduelle 0,038 (g) / 0,025 (d) H ; p90 0,052 / 0,033 ; part verticale 0,10 / 0,042 | 06 est ONDULÉE : borne haute d'un carré lisse |

## Déduit (déclaré dans `ROUGH_RANGES`)
Nombre de paquets de reflet 3-6 (cv des intervalles 0,97) ; couverture 0,5-0,78 ; `wobble` 0,01-0,032 H ; amplitude de balancement du bord 0,35-0,7 × A06 (A06 = σ moyenne × √2) ; cycles 0,8-1,5 ; départ 0,04-0,14 ; plages d'ombre entre mèches = celles des ondulés ; ombre sur la peau : profil observé sur 35/06 (×0,66 au bord, ×0,89 à 0,009 H, ×0,98 à 0,018 H) transcrit en 2 couches.

## Inconnu (non mesuré)
Reflet de calotte vu d'autres angles ; ombre portée de la frange sur la peau en 60 ; ordre de recouvrement des mèches ; fentes sur d'autres références (56, 02, 25 : non segmentables ; mannequin blanc requis).

## Limites
- n = 9 fentes, une image : les plages restent larges et déclarées ; une 2e référence de frange franche élargirait la famille.
- Étalonnage `SLIT_CAL`/`GAP39` ajusté sur la sortie du moteur (mêmes méthode et unités que la mesure) : la profondeur MAX est alignée (0,041 vs 0,049), le cv est plus bas (0,4 vs ~0,9) : la queue lourde est écrêtée par la géométrie des mèches voisines.

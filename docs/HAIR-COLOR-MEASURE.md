# Couleur des références — mesure pixel par pixel (passe 26)

Chaîne : `scripts/hair-grammar/color-refs.json` (repères + germes par référence) → `measure-color.py` → `artefacts/hair-pass26/data/color-measure.json` (+ planches de contrôle `color/qa-*.png`) → `src/hair-grammar/descriptors/color-data.ts` (**généré, ne pas éditer**) → `descriptors/color.ts` (accès typé, familles, plans).
Lancer : `python3 scripts/hair-grammar/measure-color.py [--cfg f --out f --qa dir] [ids]`. Fait pour **5 références colorées** (04, 16, 07, 18, 38) ; les 55 autres : **inconnu** (non mesuré, jamais deviné).

## Ce qui est mesuré (et comment)
- **Repère de tête** (le même que les descripteurs) : unité H, `crown = œil − 0,98 × (menton − œil)`, axe = milieu des iris. Aucune mesure en pixels bruts : tout est ramené à H.
- **Segmentation** : GMM sur des rectangles-germes (réutilise `segment-hair.py`) ; masque alpha existant pour 04 et 16. Garde anti-accessoire (chroma : élastiques de 04, 15 685 px retirés). Masque érodé à l'intérieur (un halo de bord fabriquait de faux reflets sur 07).
- **Racine → pointe** : position le long de la mèche = ρ = (r − 1) × 0,455 / d98, r = rayon normalisé de l'ellipse de crâne du moteur (`SKULL`, `descriptors/mask.ts`). **Hypothèse écrite dans les données** (champ `hypothesis`) : la mèche part du crâne en s'en éloignant radialement. 5 tranches égales ; couleur de chaque tranche = percentile de clarté 35-70 en OKLab (ombres et reflets exclus) ; pixels dans la silhouette du crâne exclus.
- **Reflets** : écart à la médiane locale en clarté ; part de surface, longueur, largeur, élongation, dureté de bord (0 = fondu, 1 = net), ΔL, part dans le tiers haut.
- **États** : `observed` (lu), `derived` (calculé sous l'hypothèse ci-dessus), `unknown` (hypothèse fausse : coiffure attachée, tête renversée, trop peu de cheveux visibles, basse résolution, cheveux clairs).

## Résultats (extraits de `color-measure.json`)
| Réf. | Style | Topologie | Racine → pointe | Reflets |
|---|---|---|---|---|
| 16 | 3D | libre | **dérivé**, uniforme : ΔL 0,003 ; ΔC 0,002 ; Δteinte −3° (bi-ton brun/crème = par région, pas par position) | 4,6 % ; dureté 0,72 ; ΔL 0,35 |
| 07 | 3D | libre | **dérivé** : ΔL **+0,226** ; ΔC −0,032 ; Δteinte +15° (mêlé d'occlusion en racine) | 1,4 % ; dureté 0,96 |
| 18 | cel | libre | **dérivé** : ΔL **+0,228** ; ΔC +0,017 ; Δteinte **−24°** | **absence observée** (aplat cel) |
| 04 | cel | **attachée** | **inconnu** : la distance au crâne ne suit pas la mèche d'un chignon | 3,5 % ; dureté 0,74 ; 93 % en haut |
| 38 | crayon | libre, tête renversée | **inconnu** : aucun repère de crâne | 2,6 % ; dureté 0,88 |

## Critique
- n = 3 dégradés dérivés : la plage de famille est étroite et **provisoire** (`colorFamily`, plancher d'erreur ΔL 0,05 / ΔC 0,02 / Δteinte 8°).
- 07 et 18 gagnent ≈ +0,23 de clarté vers la pointe : en partie **éclairage** (la pointe dépasse du volume, la racine est dans l'ombre du crâne) et pas seulement teinture. Les données le disent (`note`) ; ne pas les lire comme une matière.
- Reflets : un reflet de **style cel** n'est pas un reflet 3D (aplat vs bande douce) ; les statistiques ne sont pas poolées entre styles.
- d98 du profil (0,434) vs mesuré (0,456) : écart de 5 % — l'ellipse de crâne est une approximation de la tête réelle.
Suite : `HAIR-COLOR-RENDER.md` (rendu, boucle fermée) ; reste à faire : `HAIR-PASS26-REMAINING.md`.

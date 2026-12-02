# Artefacts — itération 16 (teinte visage / corps, haut du cou de profil, axe du cou)

Reproduction : `scripts/artefacts-body-16.sh` (≈ 40 rendus de ≈ 15 s). Doc : `docs/BODY-JUNCTIONS-16.md`. Reste à faire : `docs/BODY-JUNCTIONS-16-REMAINING.md`.
AVANT = `raise` 0,12, sans `skinAnchor`, `neckLean` 0. APRÈS = `skinAnchor` + `torso.neckLean` 1 + `raise` automatique (`neckRaiseFor`). Tête sans bloc de cou dans les deux cas (`neck: false`, itération 15).

| Planche | Preuve |
|---|---|
| `01-hote3-avant-apres.png` | hôte 3, `adultMale`, 0° / 45° / 90° / 135° : teinte (ΔE76 20,7 → 0,4) et bord plat (20 / 22 / 11 px → 2 / 5 / 1 px) |
| `02-hote11-avant-apres.png` | hôte 11, mêmes vues : ΔE76 12,3 → 0,4 ; bord plat 27 / 19 / 26 px → 2 / 3 / 2 px |
| `03-nuancier-teinte.png` | six hôtes : couleur du visage, du corps avant, du corps après (ΔE76 3,97–21,28 → ≤ 0,76) |
| `04-axe-cou-13-archetypes.png` | écart du haut du cou au pivot de la tête, 13 archétypes, hôte 11 (0,084–0,141 h → 0) |
| `05-six-archetypes-profil-apres.png` | `baby`, `child`, `teenFemale`, `adultFemale`, `obese`, `elderMale` de profil, après |
| `06-baby-limite-marche-du-col.png` | `baby` : ancien / sans `neckLean` / avec : la marche arrière à la base du cou subsiste dans les trois (limite connue, non causée par l'itération) |
| `07-diagnostic-haut-du-cou-profil-avant.png` | hôte 3, profil, avant : corps seul / tête seule / composition (le haut plat dépasse derrière la nuque) |

Les étiquettes de bord plat sont les sorties de `scripts/body-16/neck-top-numbers.ts` ; les ΔE, celles de `tint-numbers.ts`.

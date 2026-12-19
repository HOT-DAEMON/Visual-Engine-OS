# Passe 41 — mesure de l'ourlet

Outils : `scripts/hair-grammar/hem_stats.py` (UN estimateur pour la réf. et le moteur), `hem-engine.ts` (export du contour du moteur dans le repère H), `measure-pass41.py` (comparaison). Repère : H = 2 × (menton − œil) ; NECK 0,25 (zone de cou exclue), BASE_WIN 0,30, PROM 0,006, MIN_SEP 0,02, HF_SIG 0,02.
Une pointe = minimum local du contour du bas avec proéminence ≥ 0,006 H. q = largeur à mi-proéminence / proéminence : aiguë q < 0,7, ronde q > 1,4.

## Réf. 06 (seule mesurée) — étiquettes
| Param. | Valeur | Statut |
|---|---|---|
| pointes/H | 3,47 (n = 5) | OBSERVÉ, IC90 très large |
| part aiguë / ronde | 0 % / 80 % | OBSERVÉ (n = 5) |
| marches entre paquets | 0,012–0,030 H | OBSERVÉ |
| espacement médian | 0,183 H (cv 0,31) | OBSERVÉ |
| hf_rms | 0,0206 | OBSERVÉ (ne discrimine pas) |
| regroupement en 2–3 paquets | — | DÉDUIT |
| forme du bout hors du bas visible, nuque | — | INCONNU |

## Moteur, 60 graines, rideaux seuls (médiane [p10 ; p90])
| Famille | pointes/H avant → après | part aiguë avant → après | part ronde après |
|---|---|---|---|
| carré | 12,4 → 4,0 [3,4 ; 5,5] | 59 % → 0 % | 67 % |
| carré ondulé | 6,8 → 4,2 [3,5 ; 5,9] | 16 % → 0 % | 100 % |
| long droit `sleek` | 12,5 → 12,5 | 100 % → 100 % | 0 % |
Le nombre de pointes par rideau est faible (n = 2–3) : on compare des densités sur de petits échantillons, des deux côtés. `hf_rms` moteur 0,028 contre 0,0206 : non discriminant (avant ≈ après).

## Ablation (ce qui causait le peigne)
Retirer l'ondulation de bord ou l'amplitude de bord n'a pas fait baisser le nombre de pointes. Ce qui l'a fait : bout pointu des rideaux (queue) et `forkLocks`. D'où un descripteur de bout + l'arrêt des fourches sur un carré.

## Limites
Un seul échantillon (n = 5) : on a visé la bande basse de l'IC, pas la valeur ponctuelle. La graine 3 du carré garde des micro-éperons aux coins (panneau 03, 88 % aiguës sur ce contour) : non corrigés. Le détail des mesures brutes est dans `artefacts/hair-pass41/mesures/`.

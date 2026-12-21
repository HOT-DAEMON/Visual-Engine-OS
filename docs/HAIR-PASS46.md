# Passe 46 — Ourlet de nuque en lobes irréguliers (carré, carré ondulé, long ondulé)

## Diagnostic (critique de la consigne « blocs géométriques plaqués »)
La consigne est large ; cette passe en traite UN défaut concret, mesuré, et non l'ensemble.
- Le bord inférieur de la nuque (dos) de `bob`, `wavybob` et `wavylong` était une rangée de dents de largeur égale : `napeHemOffset` découpe K cellules égales avec une pointe presque centrée dans chacune. Le lissage de la passe 38 (`napeHemSmooth`) ne s'active qu'avec `finish.smooth`, que `wavyToSleek` retire.
- **Aucune des 60 références ne montre une nuque.** Tout est DÉDUIT : atlas 05 (« quelques grandes extrémités »), atlas 19 (« pointes pas toutes identiques »). Rien n'est mesuré sur une image.

## Ce qui est fait
- `src/hair-grammar/sleek/nape46.ts` — `sampleNape46(seed)` : 4 à 7 lobes, largeurs log-normales (cv 0,35–0,7), pointe décalée (skew 0,28–0,72), vallées log-uniformes 0,02–0,07 (20 % de vallées peu profondes), inclinaison ±0,025, 0 aux deux bords. Échantillonnage par rejet sur la SORTIE : on exige ≥ 3 pointes lisibles (`MAX_REDRAW` 40). `napeHem46(spec)` renvoie le décalage `(a) => ≤ 0`. `napeStyle(f)` est l'estimateur (pointes, cv des écarts, périodicité de Pearson) ; le même sert à l'avant et à l'après.
- Branchement : `SleekSpec.nape46` (optionnel), posé par `bobToSleek` (donc les 3 familles) ; `napeHemSmooth` le renvoie en priorité ; `napeRing` échantillonne à 200 points (au lieu de 96) quand il est présent.
- **Rejeu octet pour octet** : sans `nape46` rien ne change (flux PRNG propre `seed*4663+811`) ; `tests/pass44-regime.ts#legacy44` le retire.
- **Couche de vérification (rendu)** `verify46.ts`, appliquée sur la sortie construite (`napeRing`), pas sur le spec :
  - géométrie : valeurs finies, pas de falaise (pas max 0,06), raccord avec les panneaux (0,006) ;
  - anatomie : la nuque ne descend jamais sous l'ourlet lisse (0,003) ;
  - style : ≥ 2 pointes lisibles, pas une scie (périodicité ≤ 0,97), pas de dent étroite (écart min 0,045), part de pointes aiguës ≤ 0,5.

## Mesures (400 graines, même estimateur)
| | ancien ourlet | nouvel ourlet |
|---|---|---|
| périodicité médiane | 0,64 | 0,46 (p90 0,74, max 0,94) |
| pointes, médiane | 5 | 4 |
| écart min entre pointes | — | 0,057 |
| graines à 2 pointes | — | 4 / 400 (0 à moins de 2) |
`verifyPass46` : 0 message sur 400 graines (carré et long ondulé partagent la même nuque par graine).

## Tests — `tests/hair-pass46.test.ts` (7)
Rejeu (3 familles, `legacy44` le retire) ; invariants de `napeHem46` sur 200 graines ; déterminisme ; lecture sur 400 graines ; vérificateur silencieux sur 3 familles × 24 graines ; **tests négatifs** : il détecte une scie synthétique (6 pointes égales) et un ourlet plat ; aucune exigence sans `nape46`.

## Preuves visuelles
`artefacts/hair-pass46/` : `tete-*.png` (tête entière, avant | après), `nuque-*.png` (gros plan, avant au-dessus), `planche-tetes.png`, `planche-nuques.png`, `avant/`, `apres/` (têtes recadrées). Générées par `scripts/hair-grammar/artefacts-pass46.ts` + `compare-pass46.py` ; « avant » = code de la passe 45 (commit 69b91b6).
Lecture honnête : la scie de dents est remplacée par de grands lobes arrondis irréguliers, bien visible sur `wavylong` ; sur `bob` / `wavybob` la nuque est en grande partie masquée par le cou et les rideaux, l'effet est faible. Quelques graines (ex. `wavylong-3`) donnent deux grands lobes lisses, presque une « cloche » : moins mécanique, mais pauvre.

## Vérification d'ensemble
Suite hair complète : 104 fichiers, 1856 tests passés (1 `expected fail`). Reste à faire : `HAIR-PASS46-REMAINING.md`.

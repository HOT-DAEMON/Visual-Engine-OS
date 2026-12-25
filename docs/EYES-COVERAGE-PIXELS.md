# Yeux — couverture des paramètres jusqu'au pixel

Relevé : `references/eyes/coverage.json` (`scripts/eye-coverage.ts`). Une feuille à la fois, valeur d'essai → compilation → pixels changés.

## Correction de la mesure (passe 52)

Les « 57 sans effet » et « 76 sans pixel » de la passe 51 venaient **de l'outil**, pas du moteur :

1. **Œil hors champ.** La spec parsée porte `transform {x:0,y:0}`, qui écrasait le centrage : l'œil était rastérisé dans le coin, aux trois quarts coupé.
   La pose s'ajoute désormais au centrage.
2. **Sourcil hors champ.** Canevas de 280 px trop bas pour un œil de 130 px de haut ; il est porté à 400 px.
3. **Blocs jamais allumés.** `facets`, `bubbles`, `rainbow`, `accent`, `lids.liner`, `lashes.upper.flick` n'étaient déclarés par aucun contexte.
4. **Conditions non posées.** `shard`/`dust`/`lit` exigent `facets.cut` ou `depth` > 0 ; les effets d'apparence sont neutralisés par le fini `cel` ; `imperfections` dépend de la graine.

Résultat sur la base de la passe 51 (avant les changements de la passe 52) : voir `EYES-PASS-52.md`.

## Ce que ce relevé ne prouve pas

- Un paramètre visible dans UN contexte peut rester inerte dans un autre (fini `flat`/`cel`, œil tracé, niveau de détail réduit).
- Le seuil (≥ 20 pixels modifiés) prouve un effet, pas sa qualité artistique.

Reprise : `SUSPECTS=1 npx tsx scripts/eye-coverage.ts` ne remesure que les feuilles non `visible`.

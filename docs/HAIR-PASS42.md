# Passe 42 — mèches continues : coins vifs des tranches et glissement de ton

## Constat (regard critique sur « rendu mécanique, sans profondeur »)
Un zoom ×8 sur la frange du carré (graine 3, `#6b4630`) montre que le défaut « mécanique » n'est pas un manque de paramètres mais deux défauts de **rendu**, présents depuis la passe 30 :
1. **Perles.** Une mèche est empilée de 20 à 40 tranches (`strand/cel.ts#bands`, polygones à coupes droites). Le SVG de chaque tranche passe par `smoothPath` (Catmull-Rom) : les deux coins de la coupe transversale (≈ 90°) sont arrondis ET dépassés. Résultat : une chenille de perles, bords festonnés, silhouette en dents de scie.
2. **Carreaux.** La calotte et la frange (chemin « bande commune ») n'avaient jamais reçu le `glide` de la passe 38 (« le ton glisse partout » : en fait seulement hors bande). Marches de 4 à 8 gris le long de la mèche, alignées d'une mèche à l'autre.

## Ce qui est fait
- `blade.ts#crispPath` : Catmull-Rom partout sauf aux sommets dont le virage dépasse 50° (tangentes nulles : le coin reste un coin). `smoothPath` est INCHANGÉ (rejeu fidèle).
- `Accessory.crisp` (optionnel) + `ribbon.ts#ringPathCrisp` + `ribbon-scene.ts#accessoryMarkup` : tracé à coins vifs si `crisp`.
- `SleekSpec.crisp` (posé par `sampleSleek`, donc hérité par carré et ondulés) → `PaintCtx.crisp` → `strand/material.ts#acc`. Absent : octets de la passe 41.
- `sleek/look.ts` : `glide` aussi sur la bande commune (calotte, frange) quand `crisp` ; les ondulés (sans `finish`) reçoivent `WAVY_GLIDE = 1,7` (DÉDUIT : milieu de 1,2-2,2).
- Couche de vérification `sleek/verify42.ts` (branchée par `verifySleek`) : géométrie (écart de tracé p99), style (marche de ton), famille (toute pièce `celLayers` porte `crisp`). Voir `HAIR-PASS42-MEASURE.md`.
- Rejeux : `tests/hair-pass36/37/38/40` retirent `crisp` (même convention que `hem`) ; leurs empreintes d'origine sont intactes.

## Preuves
`artefacts/hair-pass42/` : 01 détail frange ×8, 02 carré (brun, blond), 03 longs (brun, bleu nuit), 04 ondulés. Tests : `tests/hair-pass42.test.ts` (8). Restes : `HAIR-PASS42-REMAINING.md`.

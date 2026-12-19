# Passe 42 — ce qui reste, par composant

## Tranches / ton (fait cette passe, limites)
- À ×8, la marche de 2 gris se lit encore comme des ARCS de ton qui traversent la frange d'une mèche à l'autre (mêmes u, mêmes teintes). Invisible à 1×. Piste : décalage de phase du ton par mèche (`tint` existe mais reste faible) ou vrai dégradé SVG par mèche (`linearGradient`) : non fait, demande un chemin de peinture dépendant de la mèche.
- `WAVY_GLIDE` = 1,7 DÉDUIT (milieu de la plage des autres familles) ; non mesuré sur 06.
- Seuil de coin 50° posé, non calibré : sur quelques pointes fines (max 0,005-0,008 H) un coin lissé résiste.
- Le max d'écart n'est pas borné (p99 seulement).
- Le p90 de marche de ton ne discrimine pas (lissé min 4, coins vifs max 8) : plafond de sanité à 9,5 seulement ; la médiane (vifs ≤ 2, lissé ≥ 3, borne 2,6) est le vrai séparateur et sa marge est faible.
- Coins vifs seulement pour les pièces de `celLayers` (sleek / carré / ondulés). Hime, chignons, puff, tresses gardent `smoothPath` : leurs tranches n'ont pas été examinées à ×8.
- Test de boîte englobante tolérance 0,003 H (le glissement déplace les coupes d'un nœud).

## Plus grand que cette passe (non touché)
- « Beau » : relu par moi seul. Revue artistique indépendante non faite.
- Profondeur : toujours un aplat à 1 plan par mèche (pas de sous-couche sombre ni de translucidité). L'ombre entre mèches existe (`cast`) mais reste faible sur sombre.
- Matière / couleur racine → pointe : non touché cette passe.
- Pixie, ébouriffé, migration hime / chignons / puff vers `SleekSpec` : non faits. Rotation de tête (3/4, coupées, sans visage) : non faite.
- Dette : erreurs `tsc` préexistantes hors cheveux (scripts, `hair-pass37.test.ts` l.62) ; sous-ensemble de tests cheveux long (> 2 min).

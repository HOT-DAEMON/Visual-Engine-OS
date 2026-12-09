# Couleur — du plan au rendu, boucle fermée (passe 26)

**Principe** : ne rien recoder. Le moteur principal sait déjà un dégradé (`appearance.gradient`, `look.tipColor/midColor/tipReach`, `ResolvedAppearance.ramp(t)`, `hairPalette`, `darkLift`, `observedPalette`). Ce qui manquait : (1) l'**extraction** (`HAIR-COLOR-MEASURE.md`), (2) le **pont** vers la couche de rubans (`restitute.ts`), qui peignait en gris → une couleur unique.

## Ce qui est ajouté
- `ribbon-scene.ts` : `RibbonPalette` gagne des crochets **optionnels** `paint / at / inkPaint / defs`. Absents → **octets identiques** à avant (tests `hair-repr*`, `hair-grammar-ribbons` inchangés).
- `restitute.ts#gradientPalette` : un dégradé **radial centré sur le crâne**, un par ton de gris + un pour l'encre ; arrêts = `hairPalette(ramp(ρ))` pour 6 positions. `skullFieldOf(P)` donne ρ et d98 depuis la géométrie du profil. `hair-reference.ts` l'active si `ra.spec.gradient` est non vide et couleurs non « observées ».
- **Encre teintée** (`tintInk`, dégradé seulement) : l'encre historique = l'ombre la plus profonde, dont la teinte glisse au rouge ; sur une pointe dorée la masse devenait **cuivre rouge**. On garde la clarté de l'encre et on lui donne la teinte de la rampe. La palette plate reste « au bit près ».
- `descriptors/color.ts` : `colorOf`, `colorFamily` (`widenBounds`), `samplePlan` (tirage dans la famille, marge intérieure 10 %), `planLook` (→ champs **existants** du schéma), `checkColor` (vérification en espace de descripteurs).
- `render-gen.ts` : `[pointe] [portée]` → `hair.look`.

## Bug trouvé par la vérification de rendu
`ribbonInner` évaluait `defs` **avant** `body` : l'encre à dégradé (`url(#…rgfink)`) était référencée mais **jamais définie** → encre invisible, les tons clairs apparaissaient à nu (calotte de tresse bleu-gris, « fentes » claires). Corrigé (ordre), test de régression : chaque `url(#id)` du corps a sa définition (puff + braid).
Conséquence : le premier succès de la boucle fermée était **un artefact du bug** ; refait après correction.

## Boucle fermée (`color-roundtrip.ts`)
plan de couleur → rendu moteur → **même mesure que sur les références** → trajectoire racine → pointe. Le masque = différence avec le même visage chauve (aucune segmentation devinée).
`npx tsx scripts/hair-grammar/color-roundtrip.ts <dossier> <famille> <graine> <racine> <pointe> [portée]`.
Critères : tranches monotones ; course de clarté mesurée / planifiée ∈ [0,5 ; 1,4] ; teinte dans le même sens (≥ 40 %) quand les deux extrémités sont chromatiques ; racine à ≤ 0,12 en L.
Résultats (puff 4, twin 3, braid 2, puff 9) : **4/4 passent**, ratio de clarté 0,56 / 0,58 / 0,74 / 0,70.

## Limites assumées
- La **pointe est mesurée 0,11-0,26 plus sombre** que la rampe : la surface ombrée mesurée au percentile 35-70 est dominée par l'encre. Rapporté (`endpoints`), pas jugé.
- Essai d'un témoin **à plat** par tranche : écarté (faux : à plat, un or `#d49e52` rend une masse `#92392a`, rouge ; le moteur plat n'a pas de teinte d'encre pour les clairs).
- Teinte non lue quand la racine est quasi neutre (chroma < 0,05, `darkLift` la bleuit) : le rapport le dit (`hueChecked: false`).
- Les reflets mesurés ne sont **pas** encore rejoués par les générateurs (`HAIR-PASS26-REMAINING.md`).
Artefacts : `artefacts/hair-pass26/gradient/familles-x-degrades.png`, `roundtrip/`.

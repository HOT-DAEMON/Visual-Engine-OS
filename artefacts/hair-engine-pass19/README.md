# Artefacts — passe 19 (structure extraite des références)

Régénération : `npx tsx scripts/hair-grammar/artefacts-pass19.ts` (≈ 6 s). Méthode : `docs/HAIR-EXTRACTION-METHOD.md`.

## `structure/` — une feuille par référence (14) : `ref-*-structure.png`
Trois panneaux dans le repère de tête de la référence (origine = iris proche, rond noir) :
1. **régions** : couleur par région (crown rouge, fringe orange, temple bleu, ear-nape vert, halo violet, fall gris) ; pointillé = silhouette du crâne **déduite** (tête par défaut, lacet ajusté) ;
2. **certitude** : vert + flèche = sens racine → pointe déduit ; bleu plein = profondeur 3D déduite ; gris pointillé = inconnu ;
3. **relations** : gris = voisines, orange = continuité (déduite), rouge = croisement (ordre d'occlusion **inconnu**), bleu = parent direct.

## Rotation de la tête entière
`ref-01-tousled-tete-rotation-360.png`, `ref-09-…`, `ref-h14-…` : tête (anneaux, repères du visage) et mèches à profondeur déduite à réf. + 0, 45, 90, 135, 180° (vue de 18° au-dessus).
`ref-01-tousled-tete-rotation-multi-tours.png` : réf. −360, −180, +360, +540, +720° — 360° redonne la même vue, l'angle demandé et le nombre de tours sont conservés.
Pâle = côté caché. Les mèches sans profondeur déduite ne sont **pas** dessinées (aucune profondeur inventée).

## `inventaire.json`
Par référence : nombre de mèches, écartés, régions, groupes, arêtes par type, états (observé / déduit / inconnu), incidents du vérificateur (0 partout), couches G/A/S, lacet déduit.

## `mesures/`
Mesure de la référence 19 (redressement du roulis −22,59°, hauteur de tête 389,5 px).

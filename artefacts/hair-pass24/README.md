# Preuves visuelles — passe 24 (têtes complètes)

Générées par `npx tsx scripts/hair-grammar/artefacts-pass24.ts` (chaîne principale `compileScene` → Resvg ; visage + cou + cheveux ; couleurs et visages différents par tuile).

| Fichier | Ce qu'il prouve |
|---|---|
| `crown-sheet.png` | couronne bouclée : 8 graines, 8 visages, 8 couleurs |
| `twin-sheet.png` | touffes jumelles (provisoire, n = 1) : 8 graines |
| `faces-x-seed-crown7.png` | graine 7 (celle de la cale) sur 8 visages : pas de cale, pas de tête chauve (ancrage `GEN_CONTOUR_TOL`) |
| `faces-x-seed-twin3.png` | graine 3 des jumelles sur 8 visages : jonction propre sur toutes |
| `ref-vs-gen.png` | rejeu fidèle (h43, h14) à gauche de chaque paire, génération à droite — le rejeu est bruité (trous, gribouillis sur le cou) |

Défauts connus visibles : pas de reflets ni de dégradé racine → pointe ; fond sous le visage en aplat ; visages hôtes à barbe/menton noir = traits de visage générés, pas des cheveux.
Relevé des 67 références : `../hair-survey-pass24/`.

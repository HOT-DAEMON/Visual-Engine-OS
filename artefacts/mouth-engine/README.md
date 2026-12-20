# Artefacts du moteur de bouche étendu

Rendus réels du moteur (PNG, jamais retouchés). Doc : `docs/MOUTH-ENGINE.md`. Graines et paramètres sont dans les scripts ; tout se régénère.

| Fichier | Contenu |
|---|---|
| `01-levres-epaisseurs.png` | épaisseur supérieure × inférieure, 25 morphologies |
| `02-levres-anatomie.png` | roulement, vermillon, affaissement, fente, projection, reliefs sous-labiaux, sillons |
| `03-commissures-et-fente.png` | relief des commissures ; fente labiale indépendante de la largeur |
| `04-dentition-familles.png` | 9 familles de dents |
| `05-dentition-details.png` | manquantes, cassées, espacement, diastème, chevauchement, teinte, densité |
| `06-cavite-langue.png` | langue décomposée (pointe, corps, courbure, torsion) et palais |
| `07-materiaux.png` | 8 finis, 8 pigments, 5 éclairages |
| `08-representations.png` | 8 modes graphiques × lèvres fines / charnues |
| `09-tetes-entieres.png` | 8 têtes entières, tirages `controlled` |
| `10-verification-surcouche.png` | géométrie calculée exposée (régions, cavité, dents, langue, palais) + verdict des contrôles |
| `11-variete-{controlled,combinatorial,experimental}.png` | 24 tirages par niveau (sur 40 mesurés) |
| `12-expressions-integration.png` | intégration avec les 7 axes d'expression existants |
| `13-dentition-100.png` | 100 configurations de dentition |
| `variete-mesures.json` | mesures de variété et erreurs de vérification |

Régénérer : voir « Commandes » dans `docs/MOUTH-ENGINE.md`. Le cadrage `focus: 'mouth'` a été ajouté à `scripts/lib/board.ts`.

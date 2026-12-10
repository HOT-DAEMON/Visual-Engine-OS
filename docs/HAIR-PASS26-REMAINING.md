# Ce qui n'est pas fait — passe 26 (par composant)

Suite de `HAIR-PASS25-REMAINING.md` (mis à jour : couleur, vérification). Faits : `HAIR-COLOR-MEASURE.md`, `HAIR-COLOR-RENDER.md`, `HAIR-RENDER-VERIFY-GEN.md`, `HAIR-BRAID-FAMILY.md` (§ passe 26).

**Critique de la demande, avant tout.** La consigne demande « de nouvelles familles » **et** toute l'extraction de mèches, masses et matière sur 60 références. Dans cette passe, le **plus gros trou mesuré** n'était pas le nombre de familles mais la **couleur** (aucune extraction, couche de rubans en gris) et la **vérification de rendu** (tresse seulement) : traités. Une nouvelle famille livrée sans couleur ni contrôle de rendu aurait été un calque de plus ; elle n'est donc **pas** ajoutée.

| Composant | État réel | Reste |
|---|---|---|
| **Couleur racine → pointe** | 5 réfs mesurées, 3 dérivées (16, 07, 18), 2 inconnues justifiées (04 attachée, 38 renversée) ; rendu à dégradé dans toutes les familles ; boucle fermée 4/4 | 55 références non mesurées ; n = 3 → plage provisoire ; pointe rendue plus sombre que la rampe (0,11-0,26 L) ; séparer éclairage et teinture (07/18) ; palette plate des cheveux **clairs** : encre rouge (trait historique, non touché pour garder les octets) |
| **Reflets** | mesurés (part, longueur, largeur, dureté, ΔL, position) sur 04/16/07/38 ; absence **observée** sur 18 | **non rejoués** par les générateurs ; pas de carte de position ; cel ≠ 3D non poolé |
| **Descripteurs** | `color.ts` (famille, plan, vérification) ; `material.ts` garde `rootTip`/`highlights` à `unknown` (test h41) | brancher `colorOf` dans `describeMaterial` ; brancher `samplePlan` dans les `sample*` des familles (aujourd'hui l'hôte choisit la couleur) |
| **Vérification de rendu** | puff / twin / braid : géométrie, anatomie (centre, sommet, symétrie, menton), style (blanc, niveaux, σ, accord de teinte) ; 288/288 | 3/4 (symétrie attendue différente) ; épaisseur de trait vs visage ; hors famille générée (références figées) ; pas dans la CI (script) |
| **Tresse** | bol corrigé (nattes jusqu'au contour) | 3/4 non testé ; tresses rectilignes ; 33/41 non mesurées au pixel ; lobes lisses sous l'oreille |
| **Nouvelles familles** | **aucune** | candidates par l'état des lieux : chignons jumeaux (04, 15, 47), bouclé long (03 — **« plaquée en arrière » est mal étiquetée**, voir passe 25 —, 07, 10, 11, 19 à vérifier). Chacune : mesure mèches + masses **avant** le générateur, couleur et contrôle de rendu **dès** le départ |
| **Statistiques de mèches / textures / masses** (largeur le long de la mèche, nombre par groupe, sous-groupes, tête-corps-queue) | **non repris** cette passe (existent pour 09 et la couronne) | à faire famille par famille, méthode `TODO-HAIR-REFERENCE-EXTRACTION.md` |
| Tests | `hair-color` (13), `hair-braid-cornrows` (6), 81 fichiers hair-* (1 629 tests) verts avant les derniers ajustements de palette ; 9 fichiers repr/ruban/couleur/tresse relancés après (203 verts) | suite complète non relancée (> 10 min) ; erreurs `tsc` préexistantes dans `scripts/` |

## Hygiène
- **Jeton GitHub collé en clair dans la demande : à révoquer / régénérer.** Jamais écrit dans un fichier, un commit ou un artefact.

> **Suite : passe 27** — famille « chignons jumeaux » faite (`HAIR-BUNS-FAMILY.md`), reste dans `HAIR-PASS27-REMAINING.md`.

# Ce qui n'est pas fait — passe 24 (par composant)

Méthode : `TODO-HAIR-REFERENCE-EXTRACTION.md`. Faits de la passe : `HAIR-FAMILY-VALIDATION.md`, `HAIR-PUFF-REALISM.md`, `HAIR-TWIN-PUFFS.md`, `HAIR-SURVEY-PASS24.md`. Chaque ligne : état réel.

## Défauts et limites de la passe 23 : où ça en est
| Point | État | Reste |
|---|---|---|
| Cale sous la mâchoire (graine 7) | cause racine corrigée (`jawBacking` + ouverture) ; **couche de vérification de jonction** (3 invariants, 60 graines × 60 visages) | face seulement ; pas de test 3/4 ; le contrôle visuel reste nécessaire (planches) |
| Famille sur 3 références, leave-one-out | circularité mesurée et corrigée (enveloppe des références seules, marge non biaisée) | LOO **non validable** sans ≥ 6 références frontales ; 4e/5e non extraites |
| Face seulement, luminance seule | `describeMaterial` : teinte/saturation/bi-tonalité **lues** dans la palette observée (3 profils : h16, h04, h41) | générées = `unknown` (couleur de l'hôte) ; **racine → pointe et reflets non extraits** (la palette est un gris → couleur, pas une carte) ; pas de profil 3/4 |
| Non branchée au registre | résolveur explicite `gen:<famille>:<graine>` (`puff/generated.ts`), idempotent, jamais par effet de bord | pas dans `ALL_BUILTIN` ni dans `src/index.ts` (choix assumé, `HAIR-REPR-INIT.md`) ; `hair.style` ne les propose pas encore |
| Tolérances = planchers | **ne pas** les ajuster ; marge de famille = dispersion des références | σ = 0 sur `below`, `lobes`, `holes`, `infl` (non discriminants) ; calibration par famille à faire quand n ≥ 3 |
| ≈ 35 images jamais vues | **67 lignes relevées** sur 6 planches (`survey.json`) | lecture à l'œil, **aucune mesure pixel** ; 28 « C » non extraites |
| Touffes jumelles (h43) | générateur provisoire (n = 1), 12 tests | 2e référence ; `outline`, `cover`, `below` non tenus ; accessoires hors cheveux ; collier de h43 capté comme cheveu (**à vérifier sur la source**) |
| Plaquée en arrière (03) | **non fait** (relevé : « bouclé-long », retombée sous le menton) | aucun générateur ; la couronne ne descend pas |
| Longue tresse (h09) | **non fait** ; 4 références « tresses » repérées (09, 33, 41, 42) | candidate la plus riche pour la passe 25 |

## Descripteurs (inchangé depuis la passe 23, `HAIR-DESCRIPTORS-REMAINING.md`)
Pas de profil de largeur échantillonné, pas de sous-groupes de mèches, pas de texture/frisottis, pas de **raie** mesurée, pas de rotation de la coiffure pour un 3/4 (axes latéraux inconnus, non corrigés), « déduit » rare, aucune provenance par pixel.

## Rendu
- Les rejeux fidèles (h43, h14) sont **bruités** à côté des générations (`ref-vs-gen.png`) : trous, bords déchiquetés, gribouillis sur le cou. Le rejeu reste une trace de la référence, pas un rendu soigné.
- Bandes de ton générées peu visibles en couche `ribbons` ; pas de reflets ni de dégradé racine → pointe ; fond sous le visage en aplat sombre.
- **Beauté** : aucune métrique ; seuls G/A/S, jonction et descripteurs. Les planches font foi.

## Vérification
- Non-régression : empreintes **géométriques** (3 graines par famille), pas de hash de rendu (Resvg dépend de la police/plateforme).
- Suite complète non relancée (> 10 min) : lancés `hair-descriptors` (21), `hair-puff-joint` (7), `hair-twin-puffs` (12), `hair-material` (3) et `tsc` sur les fichiers touchés.
- `FACE_LOW` : 12 visages ; `GEN_CONTOUR_TOL` : 60 visages — petits échantillons.

## Hygiène
- **Jeton GitHub collé en clair dans la demande initiale : à révoquer.** Non écrit dans un fichier ni un commit ; le push passe par la connexion de la session.

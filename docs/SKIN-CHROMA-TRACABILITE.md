# Complexion — traçabilité de `TODO-SKIN-CHROMATIQUE.md`

✅ fait · ◐ partiel · ❌ non fait. « Preuve » renvoie aux planches de `artefacts/skin-chroma/`.

## A. Pigmentation

| exigence | état | détail et preuve |
|---|:-:|---|
| Phénomènes distincts (éphélides, lentigos, hyper/hypo, naissance…) | ✅ | 12 familles, planche 03 |
| Continuum des carnations sans palettes d'origine | ✅ | couleur libre, planche 01 |
| §1 Mélanine multidimensionnelle | ◐ | spectre, variations locales et multi-échelles, derme pour les marques ; pas de réglage global de quantité ni de répartition épiderme/derme |
| §2.3 Topologie, densité locale, bords, relief, persistance, déterminisme | ✅ | `marks.ts` |
| §2.3 Orientation selon les plis et lignes de tension | ❌ | angle tiré au hasard |
| §2.3 Corrélation spatiale (grappes) | ❌ | semis uniforme dans chaque région |
| §2.3 Occlusion | ◐ | yeux, bouche, cheveux par-dessus ; paupières non couvertes |
| §2.3 Déformation | ◐ | suit repères, pose et rotation ; pas les joues qui gonflent |

## B. Sous-tons

| exigence | état | détail |
|---|:-:|---|
| B.1 Cinq dimensions séparées | ✅ | dominantes, axes, pigments, sang, spectre |
| B.2 Grammaire de sous-tons composable | ✅ | planche 02 |
| B.3 OKLCH et gamut | ✅ | OKLab, réduction de chroma à teinte constante |

## C. Vascularisation

| exigence | état | détail |
|---|:-:|---|
| Rougeurs régionales, cernes, cyanose, pâleur, télangiectasies, marbrures | ✅ | planches 04 et 07 |
| Veines visibles | ❌ | aucun réseau veineux |
| C.2 Sang non réduit à une couleur rouge | ✅ | volume, oxygénation, profondeur |
| C.3 Diffusion sous-cutanée | ◐ | transmission oreilles et nez ; aucune diffusion spatiale du champ |

## D. Anatomie

| exigence | état | détail |
|---|:-:|---|
| D.1 Régions continues entre tête et cou | ✅ | carte unique, contrôle `seam.head-neck` |
| D.2 Topologie anatomique avec relations | ❌ | seulement des régions qui se chevauchent |
| D.3 Inventaire du corps entier | ❌ | tête et cou seulement ; le corps ne reçoit que sous-ton et luminosité (planche 14) |
| Géométrie déformable | ◐ | voir A, déformation |

## E. Texture et surface

| exigence | état | détail |
|---|:-:|---|
| E.1 Microstructure décomposée | ◐ | pores, microrelief, écailles ; pas de duvet |
| E.2 Rides : relief, expression, âge | ◐ | 8 ensembles ; pas de rides de déshydratation ni de compression |
| E.3 Grammaire des cicatrices | ✅ | 7 types, planche 06 |
| E.4 Niveau de détail selon la distance | ✅ | filtrage, planche 11 |

## F. États temporaires

| exigence | état | détail |
|---|:-:|---|
| F.1 Architecture causale | ◐ | événement → réponses ; pas de chaînes entre réponses |
| F.2 États supplémentaires | ◐ | 20 événements, planches 07 et 08 |
| F.3 Temporalité atomique | ✅ | latence, montée, seuil, décroissance |
| F.4 Continuité entre images | ✅ | fonction pure ; gouttes à identité fixe |

## Couches, relations, démonstration, priorités

| exigence | état | détail |
|---|:-:|---|
| Couches 01 – 06 et composition | ✅ | graphe ordonné, table des nœuds dans `verification.md` |
| Pigment intrinsèque ≠ physiologie ≠ lumière | ✅ | canaux séparés, référence d'identité |
| Cinq à sept types de relations déclarées | ❌ | les interactions sont implicites dans l'ordre des nœuds |
| Relations testées dans les deux sens | ❌ | seuls quelques nœuds sont testés par désactivation |
| Phase 1 et 2 : inventaires | ✅ | ce document et [paramètres](SKIN-CHROMA-PARAMETRES.md) |
| Phase 3 : traçabilité du rendu | ✅ | `mesures.md` |
| Phase 4 : matrice combinatoire | ❌ | |
| Phase 5 : validation par les rendus | ◐ | lumière, rotation, styles, carnations ; **une seule morphologie**, aucune planche d'expression |
| P0 – P3 | ✅ | avec les réserves ci-dessus |
| P4 Tête, cou et corps unifiés | ◐ | corps limité à l'identité |
| P5 Traduction artistique, P6 Moteur temporel | ✅ | |

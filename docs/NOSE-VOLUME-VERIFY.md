# Nez volumétrique : vérification et preuves

Suite (18 déc.) : règles du rendu éclairé (ombre portée, tons) dans `NOSE-VOLUME-LIGHT-VERIFY.md`.
Les bornes sont des **choix de canon et de style** calibrés sur les rendus de ce moteur, pas des mesures sur des sujets réels.

## Règles (`nose-volume/verify.ts`, branchées dans les vérifications du moteur)

Plages mesurées sur 56 têtes (14 familles × graines 102, 31, 7, 2024) : aucune règle bloquante en échec.

| Règle `vol.nose.*` | Couche | Borne | Mesuré |
|---|---|---|---|
| `holes` (trous visibles) | géométrie | 0 | 0 |
| `manifold` | géométrie | 0 | 0 |
| `parts` (morceaux) | géométrie | 1 | 1 |
| `profile` (écart au profil, U) | géométrie | ≤ 0,009 | 0 … 0,0069 |
| `tip` (U) | géométrie | ≤ 0,008 | 0 … 0,0043 |
| `cavity-inside` (U) | géométrie | ≥ 0,001 | 0,008 … 0,059 |
| `nostril-wall` (U) | géométrie | ≥ 0,0012 | 0,0018 … 0,0143 |
| `contour` (débordement à 30°) | géométrie | ≤ 0,02 | 0 |
| `two-nostrils` | anatomie | 2 | 2 |
| `septum` (U) | anatomie | 0,004 … 0,08 | 0,028 … 0,073 |
| `nostril-in-alae` | anatomie | ≤ 0,95 | 0,56 … 0,77 |
| `columella-between` | anatomie | 1 | 1 |
| `tip-inside-alae` | anatomie | ≤ 0,95 | 0,25 … 0,69 |
| `front-width` (3D ÷ 2D) | anatomie | 0,88 … 1,15 | 0,98 … 1,12 |
| `under-left` / `under-right` | style | 0,009 … 0,3 | 0,011 … 0,070 |
| `front-nostrils` (pas de groin) | style | ≤ 0,12 | 0 … 0,062 |
| `front-read` | style | 0,02 … 0,55 | 0,08 … 0,34 |
| `crumbs` (miettes) | style | ≤ 4 | 0 |

Les règles des ailes-ellipsoïdes (`eng.nose.alar-*`, `front-width`, terminateur) sont retirées quand `volume` est actif : elles mesurent des pièces non rendues.
Les règles de style portent sur la rastérisation et le rendu **sans lumière** : elles ne jugent pas l'éclairage.

## Tests (`tests/nose-volume.test.ts`, 20)

Opt-in et schéma ; géométrie et anatomie sur 4 têtes ; défauts injectés (face retirée, morceau détaché, arête à trois faces, cavité trop large) ;
effet visible de 5 paramètres ; absence de miettes sur 5 lacets × 3 tangages ; déterminisme.

Anciens tests du nez au dernier passage complet : 227 réussis, 1 échec **antérieur** à ce travail (« garde-fou du pivot »).
La suite complète du dépôt n'a **pas** été lancée.

## Rotations

`artefacts/nose-volume/campagne.md` (graine 102, 812 vues) : aucune vue sans nez, aucune miette, saut de surface maximal ×1,26,
aucune narine manquante sur 140 vues de dessous. Pas de 15° : ce n'est pas un balayage continu.

## Planches (`artefacts/nose-volume/`, têtes entières sauf mention)

| Fichier | Contenu |
|---|---|
| `tete-avant-apres.png` | droit, aquilin, bouton, charnu : ancien puis nouveau, à 0°, 35°, 90° |
| `familles-1.png`, `familles-2.png` | 14 familles : face, trois quarts, gros plan de dessous avec et sans lumière |
| `rotations.png` | lacet −90…+90 sous trois tangages |
| `roulis.png` | roulis ±25° |
| `parametres-0.png`, `parametres-11.png` | gros plans bas / haut, dans l'ordre de `scripts/nose-volume/params.ts` |

## Effet visible par paramètre (part de pixels changés dans le gros plan)

| Paramètre | % | Paramètre | % |
|---|---|---|---|
| `volume.shadow` | 17,4 | `volume.gloss` | 2,4 |
| `morph.alae.asymmetry` | 6,5 | `volume.septum` | 2,0 |
| `sidewall.slope` | 4,7 | `volume.skin` | 1,9 |
| `morph.alae.arch` | 3,0 | `nostrils.rim` | 1,5 |
| `domes.separation` | 3,0 | `alae.volume` | 1,4 |
| `nostrils.visibility` | 2,7 | `nostrils.shape` | 1,4 |
| `morph.columella.drop` | 2,4 | `nostrils.opening` | 1,1 |
| `groove.depth` | 1,1 | `junction.cheek` | 1,1 |
| `domes.prominence` | 1,0 | `sidewall.concavity` | 0,9 |
| `volume.depth` | 0,8 | `morph.tip.point` | 0,7 |
| `morph.tip.cleft` | 0,6 | `groove.length` | 0,4 |

Sous 1 %, l'effet se voit en gros plan mais **pas** à la taille d'une tête entière. Un pourcentage ne dit rien de la qualité artistique.

## Reproduire

`npx vitest run tests/nose-volume.test.ts`, puis avec `npx tsx` : `scripts/nose-volume/planches.ts <avant-apres|familles-1|familles-2|rotations>`,
`diff.ts <dossier> <début> <fin>`, `campagne.ts <début> <fin> <sortie.md>`. Chaque passe dure jusqu'à cinq minutes.

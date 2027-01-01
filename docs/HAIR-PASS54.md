# Passe 54 — Contrat d'exécution commun : géométrie → simulation → projection → rendu

Preuves : `artefacts/hair-pass54/` · tests : `tests/hair-pass54-runtime.test.ts` · restes : `HAIR-PASS54-REMAINING.md`.

## Constats de départ, vérifiés dans le code

| Constat | Vérification (avant la passe) |
|---|---|
| Pas de contrat commun | Vrai : Verlet (`face/hair/sim`), volume (`hair-grammar/structure`), dessin tourné (`sweep/turn`) et quaternions (`structure/quat.ts`) ne se parlaient pas |
| Vent sur X seul | Vrai pour le Verlet (`nx += …`) ; `hair/wind.ts` agit en X et Y écran ; rien en profondeur |
| Gravité sur Y local | Vrai pour le Verlet (`ny + g`), aucune rotation de tête |
| Aucun état entre images | Vrai : chaque appel repartait d'une mèche droite |
| XYZ + forces non validés | Vrai |

## Le choix
Le **dessin 2D reste la forme de référence**. La retombée tête tournée (gravité du monde, passe 53) est la
*cible* ; la dynamique ne redessine rien, elle donne à chaque point du dessin un **écart** à cette cible. Écart
nul : le dessin, au caractère près. Une physique brute appliquée au dessin l'aurait déformé dès le repos.

## La chaîne (`src/hair-grammar/runtime/`)

| Étape | Module | Contenu |
|---|---|---|
| Géométrie | `source.ts`, `sweep-source.ts`, `other-sources.ts` | `HairSource` : fils en `hair_local` + cible et gravité « contenue » par pose. Sources : dessin 2D, chaînes Verlet 3D, volume reconstruit |
| Simulation | `solver.ts`, `wind.ts`, `aero.ts` | état persistant, vent 3D, traînée |
| Projection | `render.ts` (`projectChains`) | même caméra pour toutes les sources |
| Rendu | `render.ts` (`renderSweep`) → `sweep/turn` | le dessin tourné, déformé par l'écart |

## Repères (`spaces.ts`)
`hair_local` (le dessin), `head` (origine au pivot), `world` (tête tournée par quaternion et déplacée), `camera`.
Les types portent le repère : les mélanger ne compile pas. Gravité et vent n'existent que dans `world` ; la
caméra n'entre qu'à la projection. Le quaternion de `structure/quat.ts` et la matrice du dessin tourné donnent
la même rotation (testé jusqu'à ±360°).

## Gravité
`force = g_monde − g_contenue`. La cible dit quelle gravité sa forme contient déjà :
- dessin : la cible est la retombée calculée pour la pose, g_contenue = g_monde ;
- Verlet / volume : forme attachée à la tête, g_contenue = g tournée avec la tête. Tête droite : rien ne bouge
  (initialisation sans affaissement, cf. [Hsu et al., sag-free](https://graphics.cs.utah.edu/research/projects/sag-free-hair/)).
  Tête à 180° : 2 g vers le bas du monde.

## Vent 3D (`wind.ts`, m/s)
Latéral (`left`, `right`), frontal, arrière, vertical (`below`, `above`), oblique (`windToward`), rafales
localisées (sphère, montée et chute, déplacement), turbulence spatiale : 24 modes de Fourier à divergence nulle
(Kraichnan), spectre en k^-5/3, emportés par le vent moyen.

## Vitesse du vent ≠ accélération (`aero.ts`)
`a = c⊥·|r⊥|·r⊥ + c∥·|r∥|·r∥`, `r` = vitesse de l'air − vitesse du cheveu ; c⊥ = 0,12 /m, c∥ = 0,02 /m,
intégration implicite. L'air contourne la tête (écoulement potentiel autour d'une sphère), ce qui permet au
courant vertical d'écarter les mèches. Unités : H (0,23 m), g = 42,7 H/s².

## Inertie et solveur
Pas fixes de 1/240 s : prédiction, rappel implicite vers la cible (9 Hz à la racine, 1,3 Hz aux pointes,
amortissement 0,25), cohésion entre fils voisins, flexion, longueurs (Follow-The-Leader avec correction de
vitesse), collision tête et cou. `stepSim` reçoit un état et en rend un nouveau : il se sauvegarde et se
reprend. Le dessin a 14 fils de 20 points ; l'écart est interpolé en Catmull-Rom.

## Usage
```ts
const src = sweepSource(2);
let state = initSim(src, { time: 0, pose: {} });
state = stepSim(src, state, { time: 1 / 24, pose: { yaw: 10 }, wind: { velocity: windFrom('front', 6) } });
const svg = renderSweep(src, state, { camera: { azimuth: 40 } });
```
Planches : `npx tsx scripts/hair-grammar/artefacts-pass54.ts`.

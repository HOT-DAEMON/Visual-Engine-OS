# Variété du visage — l'option `variety` (8 déc. 2026)

Réponse au même problème que `NOSE-GRAMMAR.md`, pour les **autres composants** : mâchoire, menton, bouche, joues, oreilles, proportions.
`generateRandomFace(seed, { variety: 'natural' | 'wide' | 'extreme' })`. **Opt-in** : sans l'option, graines identiques octet pour octet.

## 1. Principe : on ne tire que ce qui se voit

Une plage large sur un axe invisible serait une fonctionnalité théorique. `scripts/diversity/visibility.ts` fait passer chaque axe de sa borne basse à sa borne haute **du schéma**
(même graine, tête entière chauve, deux graines, bouche entrouverte) et compte les pixels qui changent. Constats (moteurs `classic` puis `structured`) :

- En `classic` (le défaut), les axes fins de la bouche, la fossette du menton, les joues, la mandibule, les tissus mous et les 52 axes de morphologie d'oreille valent **0 pixel** (35 d'entre eux dépassent 150 px en `structured`) : ils n'existent qu'en `structured`. Les axes de bouche visibles passent de 6 à 11 sur 18 (seuil 150 px).
- `variety` active donc `anatomyEngine: 'structured'` et `proportions: 'free'` (plancher du nez 0,17 → 0,115 ; arc de Cupidon dessiné à 0,85 au lieu de 0,3, soit ≈ 3 px avant).
- Axes mesurés **invisibles** et donc volontairement non tirés : `mouth.gums`, `mouth.tongue`, `mandible.depth`, `mandible.preauricular`, `cheek.masseterBlend`, `cheek.elasticity`, `cheek.perioralFold`, `softTissue.masseter.relief`, `softTissue.perioral`.
- Visibles mais non tirés (voir restes) : `mouth.fit`, `chin.form`, `chin.symphysis*`.

## 2. Ce qui est composé (`src/generation/face-variety.ts`)

Quatre facteurs corrèlent les composants : W largeur du visage, A angularité, C chair, M taille des traits.

| Composant | Axes tirés (corrélés) |
|---|---|
| proportions | `jawWidth` (W), `chinWidth` (≈ 0,34 × `jawWidth`), `templeY`, `jawY` (A), `eyeLine`, `eyeGap` (W, et borné par la largeur du nez) |
| nez | `composeNose` (voir `NOSE-GRAMMAR.md`) |
| menton | `height`, `projection` (A), `pad` (C), `dimple`, `groove`, raccords `upper/lateral/lowerBlend`, `symphysis` |
| mâchoire | `angle` (A), `taper` (A, W), `submental` (C), `tissue` (C), `mobility` ; borne d'angle 0,04–0,93 (au-delà, `gonial-matches-front`) |
| bouche | `width` (W, M ; bornée par le nez), lèvres (C), `cupid`, `cornerAsym`, `lineWave`, `cornerFolds`, `teeth`, `cavity`, `y` (suit le nez) |
| joues, mandibule, tissus mous | `volume`, `hollow`, `boneProjection`, `lateralWidth`, `bodyCurve`, `lowerBorder`, `masseter.volume`, `fat` |
| oreilles | `size` (0,07–0,14), `aspect`, `tiltDeg`, `attach.openingDeg` 8–55° (plaquées ↔ décollées), `insertion`, et `ears.morph` via `composeEar` (`natural` ou `caricature` en `extreme`) |
| cou | `neckVariety` 0,35 / 0,65 / 1 selon l'amplitude (réglage explicite de l'appelant prioritaire) |

**Réconciliation** (`reconcile`) : le compositeur mesure le visage qu'il vient de composer avec `faceLandmarks`, `faceZones`, `facePerimeters` (les mêmes fonctions que les règles de vérification)
et déplace la bouche (philtrum 0,066–0,108, menton ≤ 0,228) ou la ligne yeux-nez, ou allonge le nez. Quatre passes au plus ; ce qui reste hors borne est signalé par `verifyFace`, jamais corrigé en silence.
**Priorités** : grammaire < persona < surcharges de l'appelant (`anatomy.nose|chin|jaw`).

## 3. Couverture des plages (`scripts/diversity/coverage-report.ts`, 300 graines ; couverture = largeur P1–P99 / plage du schéma)

| Composant | Historique | `wide` | `extreme` |
|---|---|---|---|
| proportions | 0/6 figés, médiane 0,67 | 0/6, 0,76 | 0/6, 0,90 |
| nez | **33/61 figés** | **3/61**, 0,75 | 3/61, 0,95 |
| menton | 8/13 figés | 3/13, 0,77 | 3/13, 0,95 |
| mâchoire | 0/6, 0,53 | 0/6, 0,73 | 0/6, 0,89 |
| bouche | 12/18 figés | 3/18, 0,65 | 3/18, 0,80 |
| oreilles | **75/78 figés** | 21/78, 0,32 | 21/78, 0,54 |
| joues | 7/7 figés | 3/7, 0,73 | 3/7, 1,00 |
| mandibule | 4/4 figés | 2/4, 0,70 | 2/4, 0,98 |
| tissus mous | 4/4 figés | 2/4, 0,58 | 2/4, 0,75 |
| asymétrie de bouche | 0/1, 0,61 | 0/1, 0,76 | 0/1, 1,00 |
| **cou** | 46/50 figés | **37/50 figés** | 37/50 figés |
| **`deform`**, `headPose` | figés | figés | figés |

Le cou et `deform` n'ont **pas** été traités (voir restes). Chiffre honnête : la couverture médiane des oreilles reste faible (0,32), car la plupart des axes d'ancrage et de style n'ont pas de plage tirée.

## 4. Validité (`scripts/diversity/campaign.ts`, `tests/face-variety.test.ts`)

Zones (philtrum, menton) sur 300 visages : 0 débordement en `natural` et `wide`, 2 en `extreme` (menton 0,254 et 0,249 pour une borne de 0,24).
Profil du crâne : 0 échec sur 300 par amplitude (900 vérifiés pendant la mise au point). Vérification complète : voir le tableau de `NOSE-GRAMMAR.md` § 6.
Trois défauts de règles existantes trouvés et traités : `no-filters` du profil (filtre d'oreille orphelin écarté dans `skull/render-ear.ts` seulement, pour ne pas déplacer les octets du rendu de face), `nose-lit-cavity-deeper` (le relief du dessous se référait à la pointe abaissée : il se réfère désormais à `alarY`, identique quand la pointe ne tombe pas), `structure-domes-above-nostrils` (compare à la pointe sans sa chute).

## 5. Reproduire

```
npx tsx scripts/diversity/coverage-report.ts 300 out.json     # couverture avant / après
npx tsx scripts/diversity/visibility.ts structured out.json   # visibilité des axes hors nez
npx tsx scripts/diversity/campaign.ts wide 1000 300 100       # validité
npx tsx scripts/diversity/artefacts.ts lower                  # planches 07 (bas du visage)
```

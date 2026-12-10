# Grammaire des nez — axes de forme, fini sculpté, familles (8 déc. 2026)

Réponse au problème A de `docs/TODO-RENFORCEMENT.md` (plages de variation infimes) pour le nez, et aux sections 5.2 à 5.5 (grammaire, familles, corrélations).
Suites : `FACE-VARIETY.md` (autres composants), `NOSE-GRAMMAR-REMAINING.md` (restes, limites, défauts trouvés).
**Tout est opt-in** : sans option, un visage généré est identique octet pour octet à celui d'avant (120 empreintes + 9 dans `tests/face-variety.test.ts`).

## 1. Pourquoi les nez se ressemblaient (mesures, 1 000 graines)

| Cause | Mesure |
|---|---|
| Tirage étroit | 15 des 43 axes numériques du nez ne variaient jamais ; les autres couvraient ≈ 49 % de leur plage |
| Géométrie qui écrase | pointe = 12 à 22 % de la largeur des ailes ; paroi fixe à 30 % ; columelle ±1,2 % de H |
| Rendu qui uniformise | deux « plaques » d'aile au liseré clair (`rim`), un cercle de pointe, deux points de narine |
| Plancher caché | en `structured`, `nose.length` planché à 0,17 : toute la plage 0,10–0,17 s'effondrait |

Élargir le tirage seul n'aurait donc rien changé à l'image : il fallait aussi des axes plus amples, un rendu qui les montre, et des corrélations.

## 2. Axes de forme `nose.morph` (`src/schema/face-nose-morph.ts`)

Tous valent 0 par défaut et sont alors **exactement neutres** (facteur 1, décalage 0 : `tests/nose-grammar.test.ts`, « identité »).

| Groupe | Axes (−1 … +1 sauf mention) |
|---|---|
| `bridge` | `width` étroit↔large · `hump` creux↔bosse · `humpAt` position · `irregular` 0…1 · `deviation` en C |
| `tip` | `size` menue↔grosse · `point` carrée↔pointue · `droop` retroussée↔tombante · `cleft` 0…1 · `deviation` · `supratip` 0…1 |
| `alae` | `spread` serrées↔évasées · `size` · `arch` basses↔rétractées · `asymmetry` |
| `nostril` | `size` · `splay` extérieur↔convergent |
| `columella` | `drop` rétractée↔pendante |

Lois partagées (`src/face/nose/morph.ts`) : la bosse est la **même** de face (élargissement, reflet) et de profil (`skull/face-profile.ts`, donc `head_3d`).
Elle est fermée avant t = 0,48 : le repère osseux `rhinion` est ancré sur la peau à t = 0,22 et sortait de la peau (`bone-inside-skin`) quand la bosse commençait là.
La pointe a son repère propre (`F.alarY` = pointe sans sa chute) : la chute ne déplace ni les ailes ni les narines.
Bornes arbitrées et **notées** dans `regions.constraints` : `tip-inside-alae` (la pointe reste plus étroite que l'aile la plus petite), `columella-drop-above-lip`.

## 3. Fini `sculpted` (`nose.finish`, `src/render/face/nose/sculpt/`)

`veil` (défaut) = dessin historique. `sculpted` = plans d'ombre, lobule modelé, contours à pleins et déliés, narines à cavité, philtrum, raccords.
Le style est une donnée : en `cel`, bords nets, **aucun flou ni dégradé** (règle `nose-morph-cel-hard-edges`). Le reflet suit la luminance de peau.

Visibilité par axe (`scripts/diversity/nose-axes.ts`, 61 axes, même visage et même lumière, bas→haut du schéma, seuil 0,25 % du cadre = 260 px) :

| Fini | Axes visibles | Détail |
|---|---|---|
| `veil`, moteur `classic` | **40 / 61** | invisibles : `root.depth`, `nostrils.opening`, `nostrils.rim`, `domes.*`, `groove.*`, `base.depth`, `columella.hang`, `philtrum.*`, `sidewall.concavity`, `morph.tip.supratip`, `morph.columella.drop`… (les régions fines n'existent qu'en `structured`) |
| `sculpted` | **59 / 61** | `dorsum.curvature` : profil seul (déplace le profil de 2,2 % de H) ; `nostrils.opening` : 128 px, discret |

Rapports bruts : `artefacts/nez-grammaire/rapports/{veil,sculpted}.json`.

## 4. Grammaire (`src/face/nose/grammar/`)

Ordre : famille → 4 facteurs globaux (B largeur, P projection, L longueur, S chair) → valeur centrale par axe → écart individuel → asymétrie → particularités rares → cohérence.
Chaque étage a **son flux** aléatoire, dérivé par hachage de (graine, étage) — un défaut trouvé : décaler d'un multiple du pas de `mulberry32` donne la même suite décalée (corrélation involontaire), gardé par un test.

**14 familles** (`families.ts`) : droit, grec, aquilin, busqué, retroussé, ensellé, bouton, épaté, charnu, fin, tombant, bifide, dévié (C ou S), cabossé. Chacune déplace des axes de toutes les régions.
**Amplitudes** : `natural` / `wide` / `extreme` (dispersion et poids des familles rares).
**Corrélations mesurées** (600 graines, `wide`, code final) : largeur ↔ base 0,82 · largeur ↔ narines 0,83 · largeur ↔ écartement des ailes 0,85 · largeur ↔ largeur d'arête 0,79 · projection ↔ forme de narine 0,79 · rondeur ↔ taille de pointe 0,82 · longueur ↔ rotation de pointe −0,64 · largeur ↔ projection −0,40.
**Asymétries** : `none` / `light` / `strong` (parts 58/38/4 en natural, 50/40/10 en wide, 38/42/20 en extreme), côté dominant à parts égales, partagé par l'aile, la narine et la pointe.
**Cohérences imposées** : largeur réelle des ailes (largeur × évasement × écartement) dans [0,105 ; 0,30] de la tête, et bornée par l'écart des yeux ; longueur ≥ 0,088 H + montée de la pointe (la pointe reste sous la zone interoculaire : dégagement mesuré 0,043 H au centre, 0,085 H au 99ᵉ centile) ; pointe relevée ⇒ pas de chute.

## 5. Vérification (`src/verify/nose-morphology.ts`, branchée dans `verifyFace` pour `finish: 'sculpted'`)

| Couche | Règles |
|---|---|
| géométrie | sommets finis · silhouette **simple** · narine dans son aile · nez au-dessus de la lèvre · pointe au-dessus de la base |
| anatomie | ailes / écart des yeux (0,5–2,1) · ailes / bouche (0,3–1,55, avertissement : dépend de l'expression) · longueur / tête · pointe plus étroite que les ailes · narines à l'échelle et distinctes |
| style | contraste narine/peau ≥ 1,5 (avertissement) · en cel, aucun flou · le nez sculpté n'est jamais vide |

Les bornes sont des **choix de canon artistique, non mesurés sur des sujets réels**. Les tests injectent des défauts (silhouette en nœud papillon, narine déplacée, nez démesuré) pour prouver que chaque couche sait échouer.
Silhouette : `deloop` supprime la plus petite boucle à chaque croisement ; la construction historique se croise sur 997 nez sur 1 000 (voir restes).

## 6. Résultats (reproductibles : `npx tsx scripts/diversity/campaign.ts <amplitude>`)

| Amplitude | Nez (1 000) | Profil (300) | `verifyFace` complet |
|---|---|---|---|
| historique | — | 0 échec | 2 / 100 (`ear-free-*`, préexistant) |
| natural | 0 échec | 0 échec | 0 / 80 |
| wide | 0 échec | 0 échec | 1 / 100 (`boundary-clears-ear`) |
| extreme | 0 échec | 0 échec | 7 / 100 (oreilles caricaturales, relief, voir restes) |

Distinction des silhouettes (distance entre profils de largeur 25 points, 100 graines) : 10ᵉ centile 0,037 → 0,070 ; médiane 0,0875 → 0,126 (quasi-doublons réduits de moitié).
Coûts (`scripts/diversity/perf.ts`) : grammaire 0,05 ms ; géométrie 0,66 → 0,93 ms ; scène complète 96 → 127 ms par visage (moteur `structured`).

## 7. Utiliser

```ts
generateRandomFace(seed, { noseFamily: 'aquilin' });          // nez seul, reste du visage historique
generateRandomFace(seed, { variety: 'wide' });                // grande variété (voir FACE-VARIETY.md)
composeNose(seed, { family: 'epate', amplitude: 'extreme', asymmetry: 'strong' });
```

Artefacts : `artefacts/nez-grammaire/` (01 têtes, 02 nez, 03 familles, 05 preuve par axe, 06 rotation 3D, 07 bas du visage) ; régénérer : `npx tsx scripts/diversity/artefacts.ts <heads|noses|families|axes|rotation|lower>`.

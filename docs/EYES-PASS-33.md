# Yeux — passe 33 : « tache claire » du soulèvement de joue, caroncule d'ice

Branche `feat/hair-grammar`. Reste à faire cité par la passe 32 : tache claire à bords nets (non investiguée), caroncule d'ice plafonnée, canthi des autres familles, épicanthus, silhouettes `round` / `chibi` / `angular`, ton de l'orbite éclairci par mélange avec du blanc. Les références enrichissent le moteur existant : **aucun nouveau moteur**, un profil de dégradé partagé et une borne de schéma.

## 1. La tache claire : ce que c'était (investigué)

Bissection sur la tête 7 (graine 7, `eyeLidDetail: 'auto'`) : on retire chaque élément périoculaire et on mesure la différence de pixels.

| élément retiré | effet (écart max sur 765) | zone |
|---|---|---|
| `cheek-lift-el` (soulèvement de joue, passe 29) | 15 | ≈ 26 × 14 unités sous l'œil |
| `orb-malar` (reflet de pommette, passe 30) | 19 | juxtaposée à la précédente |
| `cheek-join` (couches de raccord) | 0 | — |

Ce sont donc DEUX ellipses claires voisines, pas le raccord. Deux causes, mesurées :

- **Palier au bord.** Le dégradé radial linéaire (opacité maximale → 0 sur le rayon, palier à 0,55 pour l'orbite) a une pente non nulle au bord de l'ellipse : l'œil lit ce coude comme un contour. Mesure : pas du dernier pixel / pas maximal le long de la colonne du pic, zone isolée, 3 peaux (`artefacts/eyes-pass33/02-profil-au-bord.png`).
- **Ton blanchâtre.** `glow = lighten(peau, 0,85)` et `tone = lighten(peau, 0,6)` mélangent vers le blanc (même défaut que la crête de la passe 32) : saturation conservée au pic 0,30 à 0,68.

## 2. Correction (un seul code, deux consommateurs)

- `src/render/eye/soft-falloff.ts` (nouveau, partagé par `orbit-render.ts` ET `periocular-render.ts`) : profil en cosinus à 9 arrêts, pente nulle au centre et au bord ; `softEdgeStepRatio()` (dernier pas / pas maximal : 1 pour l'ancien dégradé, 0,2 maintenant) est lue par la vérification. Il remplace les arrêts écrits à la main des deux fichiers (pas de doublon).
- Ton : `lightenKeepHue(peau, t, chromaCap)` (`core/color.ts`, paramètre optionnel, défaut `Infinity` = comportement historique octet pour octet, la crête de la passe 32 est inchangée). `SKIN_LIGHT_CHROMA_CAP = 1` : sur peau foncée le simple facteur de luminance enrichissait la chroma de ×1,7 à ×2 (tache dorée, vue sur la planche) ; le plafond ramène vers le gris de même luminance.

| zone isolée, peau | palier au bord avant → après | saturation conservée avant → après |
|---|---|---|
| claire, soulèvement | 0,00 → 0,00 | 0,51 → 0,81 |
| claire, malar | 0,73 → 0,00 | 0,68 → 0,87 |
| mate, soulèvement | 0,64 → 0,10 | 0,40 → 0,56 |
| mate, malar | 0,67 → 0,03 | 0,59 → 0,70 |
| foncée, soulèvement | 0,91 → 0,22 | 0,30 → 0,46 |
| foncée, malar | 0,76 → 0,25 | 0,48 → 0,59 |

Preuves : `01-tache-claire-avant-apres.png` (contribution amplifiée ×6 : les anneaux de contour disparaissent), `03` (gros plans de têtes 7 et 23), `04` (têtes entières).

## 3. Caroncule d'ice

`canthi.inner.caruncle` passe de `Unit` (0–1) à `[0, CARUNCLE_MAX = 1,5]`, **prolongement linéaire du même rayon** (`caruncleRadiusX`, source unique du rendu, du recalage et de la vérification) : les yeux de 0 à 1 sont inchangés. `caruncleSizeForRx` borne à `CARUNCLE_MAX`.

- Œil à iris standard : la taille demandée par 10b (0,365 R) est ≈ 1,40, désormais posée ET dessinée à ± 3 % (test sur l'ellipse du SVG).
- Œil de galerie à très grand iris (R = 0,375 w) : la taille demandée est ≈ 2,1 (0,137 w de large), au-delà de la plage humaine retenue (≤ 0,12 w, règle `caruncle-width-human`) ; le plafond 1,5 (0,106 w) est tenu : 77 % de la mesure au lieu de 58 %. Pas de réglage artificiel pour atteindre 100 %.
- Planche : `05-caroncule-ice.png`. La référence montre un triangle, le moteur dessine une ellipse : seule la taille et la teinte sont recalées.

## 4. Couche de vérification (`src/verify/eye-orbit-tone.ts`, branchée dans `verifyEye`)

| couche | règle | seuil |
|---|---|---|
| geometry | `orbit-falloff-closed` | opacité 1 au centre, 0 au bord |
| style | `orbit-edge-soft` | dernier pas ≤ 0,3 du pas max (l'ancien : 1) |
| anatomy | `orbit-light-keeps-hue` | chroma de l'éclat ≥ 0,4 × celle de la peau (panneau de 3 peaux) |
| anatomy | `orbit-light-not-enriched` | chroma ≤ plafond (pas de tache dorée) |
| geometry | `caruncle-inside-opening` | centre de la caroncule dans l'ouverture |
| anatomy | `caruncle-width-human` | largeur ≤ 0,12 w (mesure 10b : 0,095 w) |
| geometry | `caruncle-within-schema` | ≤ `CARUNCLE_MAX` |

Les règles de ton lisent la fonction même du rendu sur un panneau de peaux, car `verifyEye` ne connaît pas la couleur de peau (limite connue). Contrôles négatifs testés (caroncule 2,0 ; centre hors ouverture).

## 5. Tests et état

`tests/eye-pass33.test.ts` (14 tests : profil, pixels sur 3 peaux, ton, schéma, caroncule dessinée, règles et contrôles négatifs). Rejoués verts : passes 20 à 32, `eye-params-consumed` (94), `eye-anatomy`, `random-face*`, `engine`, `regression-visual`, `npm run regress` (exact / close comme avant). `tsc` : aucune nouvelle erreur (celles des scripts préexistent).

## 6. Reste à faire (voir `EYES-REMAINING.md`)

- ⬜ **Amplitude** : l'éclat de la peau foncée reste fort (pic 124 niveaux avec soulèvement 1 : non retouché, seuls bord et teinte sont traités) ; aucune référence ne mesure l'amplitude d'un soulèvement de joue.
- ⬜ Canthus externe de 07 et de 10b : non mesurables, rien n'est inventé. ⬜ Canthi de prism-star, lime-cyan, fire-halo et recalage de l'épicanthus : **non mesurés dans cette passe**. ⬜ Silhouettes `round`, `chibi`, `angular` : l'angle mesuré est hors de leur portée, rien n'est posé.
- ⬜ Caroncule triangulaire de 10b (forme) : seule la taille / teinte est recalée. ⬜ Taille de caroncule rapportée à R : sur grand iris, plafonnée à la plage humaine.
- ⬜ Rendu de la tête entière : la zone claire sous l'œil dépend du LOD (œil < 70 px). ⬜ ~230 fichiers hors yeux non rejoués (1 CPU).

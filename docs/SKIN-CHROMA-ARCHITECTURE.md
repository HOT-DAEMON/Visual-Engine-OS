# Complexion — architecture du renfort chromatique de la peau

Suite : [paramètres](SKIN-CHROMA-PARAMETRES.md) · [traçabilité du TODO](SKIN-CHROMA-TRACABILITE.md) · [validation](SKIN-CHROMA-VALIDATION.md) · [reste à faire](SKIN-CHROMA-RESTE.md).

## Principe

La complexion **renforce** le moteur de peau existant : géométrie, lumière et ombrage restent les siens. Elle s'active par
`face.skinMaterial.complexion`. Sans ce champ, le SVG produit est identique à celui d'avant (comparé octet pour octet).

```ts
face: { skinMaterial: { model: 'skin', complexion: {
  identity: { dominants: [{ name: 'caramel', weight: 0.6 }] },
  pigmentation: { marks: [{ family: 'freckles', density: 0.8, intensity: 0.8 }] },
  vascular: { cheeks: 0.5 },
  surface: { pores: { density: 0.5 }, wrinkles: { depth: 0.3 } },
  states: { time: 600, events: [{ kind: 'effort', at: 0 }] },
} } }
```

## Chaîne de calcul

1. **Identité à la source** (`scene.ts`) : sous-ton global et luminosité recolorent le matériau de l'hôte, donc visage, cou et corps.
2. **Carte anatomique** (`chart.ts`) : tout est placé en (θ azimut, v hauteur entre repères), et les tailles sont en millimètres.
3. **Graphe de composition** (`nodes.ts`, `film.ts`, `compose.ts`) : des nœuds ordonnés modifient la composition du tissu.
4. **Optique** (`optics.ts`) : la composition devient une couleur. La différence avec la composition intrinsèque, en OKLab, s'ajoute à l'identité.
5. **Interaction lumière** (`shade.ts`) : rapport d'albédo × relief × exposition, plus reflets et lumières secondaires.
6. **Rendu** : `raster.ts` (face, cou, oreilles) et `turntable.ts` (tête 3D). Les deux appellent le même échantillonneur.

Sur la face SVG, le résultat est posé en calques de fusion (`multiply`, `color-dodge`, `screen`, `normal`) par-dessus la peau déjà éclairée :
un rapport d'albédo ne réécrit pas l'éclairage. Lèvres et oreilles sont détourées par leurs contours, avec la transformation de la tête posée.

## Modules (`src/skin/chroma/`)

| fichier | rôle |
|---|---|
| `optics.ts` | modèle spectral 400 – 700 nm à deux couches, transmission des tissus fins |
| `identity.ts` | sous-tons, mélanine déduite de la couleur de base, gamut |
| `chart.ts` | coordonnées anatomiques et 21 régions de la tête et du cou |
| `marks.ts` | 12 familles sur une primitive commune, index spatial, filtrage |
| `nodes.ts` | pigmentation, vascularisation, états circulatoires, lésions, cicatrices |
| `states.ts` | événements → réponses avec latence, montée, seuil, décroissance |
| `relief.ts`, `curves.ts` | pores, microrelief, écailles, rides, cicatrices, vaisseaux |
| `film.ts` | sébum, eau, sueur, larmes, squames, poussière, boue |
| `style.ts` | cinq grammaires artistiques |
| `noise.ts` | bruit déterministe |

Contrats : `src/schema/skin-complexion.ts` et `skin-complexion-surface.ts`. Vérification : `src/verify/skin-chroma*.ts`.

## Modèle optique : sources et approximations

- Hémoglobine : table de S. Prahl (omlc.org), relevée tous les 10 nm.
- Eumélanine et absorption de base : lois de S. Jacques (omlc.org, *Skin Optics*).
- Phéomélanine : loi attribuée à Donner & Jensen 2006, **citée de mémoire, non revérifiée**.
- Colorimétrie : ajustement analytique CIE 1931 de Wyman, Sloan & Shirley 2013, cité de mémoire.
- **Approximations assumées** : caroténoïdes, bilirubine et biliverdine en gaussiennes ; trajet optique ; rétrodiffusion.

Ce n'est pas un simulateur biomédical. Trois étalonnages sont **artistiques** :

- La luminosité dessinée (0,28 – 0,95) est ramenée à la plage du modèle (0,36 – 0,74).
- Un afflux artériel perd moins de jaune, pour éviter un voile mauve sur teint chaud.
- Les amplitudes de sous-tons ont été réglées à l'œil.

## Invariants

- **Déterminisme** : aucun `Math.random` ; le cache optique est une fonction pure de la composition arrondie.
- **Stabilité** : la marque n° i ne dépend que de (graine, famille, i) ; augmenter la densité n'en déplace aucune.
- **Niveau de détail** : un détail sous environ un pixel s'efface progressivement ou s'atténue à énergie constante.
- **Temps** : l'état à l'instant `time` est une fonction pure de la liste d'événements.

## Commandes

```bash
npx vitest run tests/skin-chroma.test.ts
npx tsx scripts/artefacts-skin-chroma.ts            # planches (≈ 15 min sur un cœur ; filtrable : 03 07)
npx tsx scripts/verify-skin-chroma.ts sweep 0 48    # puis 48 90, puis 90 120
npx tsx scripts/verify-skin-chroma.ts report
```

Le calcul est fait en TypeScript, pixel par pixel : compter plusieurs secondes par portrait, bien plus pour un gros plan à haute résolution.

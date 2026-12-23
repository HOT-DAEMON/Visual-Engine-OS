# Moteur de bouche : silhouettes, joues, volume (5e passe)

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Manques : [REMAINING-5](MOUTH-ENGINE-REMAINING-5.md). Preuves : `artefacts/mouth-engine-5/` (planches 50–59).

## Silhouettes (`mouth.shape`)

Sept presets inspirés à l'œil de `references/levres/04.jpg` (formes seules, noms anatomiques neutres) : `plumpRound`, `sharpBow`, `softRound`, `fullLower`, `rosebud`, `thinUpper`, `flatBow`.

- `amount` mélange en continu la forme historique et la silhouette. `upperFull`, `lowerFull`, `bow`, `sharp`, `keel`, `round` surchargent le preset.
- `pucker` resserre la bouche, épaissit les lèvres, arrondit l'orifice et ferme les commissures. Il agit sans preset.
- `shape` modifie `mouthGeometry` : modelé, reflets, dents et vérification suivent.
- Défaut neutre : avec `off` et `pucker: 0`, la géométrie historique est inchangée.

Fichiers : `src/schema/face-mouth-form.ts`, `src/face/mouth/shape.ts`, `src/face/mouth/geometry.ts`.

## Joues et menton (`mouth.cheek`)

Pommettes (suivent la montée des commissures lue sur la géométrie), fossettes (creusées au sourire), mentonnier (sillon, bombé, fossettes en deux rangées). `mode: 'off'` par défaut.
Les plis nasogéniens **existaient déjà** (nez et `folds.ts`) : ils ne sont pas dupliqués.
La fronce du menton n'est pas pilotée par la grammaire : il faut la demander.

## Corrections

- « Colonne » sous la lèvre inférieure en OO : le bord externe recopiait le profil de la fente.
- Croisement d'arcades de la famille `irregular` : la couronne supérieure s'arrête au collet inférieur. La tolérance du test est retirée.
- **Changement de rendu volontaire** : `speech.OO`, `speech.OH` et `defiance.pursed` emploient désormais `pucker`. Toute bouche à fente non neutre a aussi un bord inférieur lissé.

## Lèvres en volume (T6, première tranche)

`face/mouth/volume/lip-mesh.ts` construit un maillage depuis les contours 2D (recul d'arcade + bourrelet). `render/face/structure/lip-volume.ts` l'ombre.
Lacet, tangage, roulis. **Module autonome** : non branché sur le rendu de la tête ni sur le head-turntable.

## Vérification (`src/verify/mouth-form.ts`)

| Couche | Contrôles |
|---|---|
| Géométrie | valeurs finies, bords non croisés, pas de marche sous la lèvre, identité du volume à pose nulle |
| Anatomie | lèvres dans le visage, part de la lèvre supérieure, profondeur plausible, commissures closes en moue, pommettes dans le visage |
| Style | pas de « V » sous la lèvre inférieure, pommettes au-dessus de la bouche |

Les avertissements restent possibles aux réglages extrêmes. La couche « style » mesure des invariants, elle ne juge pas la beauté : la revue visuelle reste nécessaire.

## Commandes

```
npx tsx scripts/artefacts-mouth-ext-6.ts [shapes heads cheek visemes volume variety verify]
npx vitest run tests/mouth-form
```

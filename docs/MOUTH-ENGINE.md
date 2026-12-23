# Moteur de bouche étendu — vue d'ensemble

Extension du moteur de bouche structuré, issue de `TODO-MOUTH-RENFORCEMENT.md`. Suites : [lèvres](MOUTH-ENGINE-LIPS.md) · [dents et cavité](MOUTH-ENGINE-DENTITION.md) · [rendu](MOUTH-ENGINE-RENDER.md) · [vérification et variété](MOUTH-ENGINE-VERIFY.md) · [reste à faire](MOUTH-ENGINE-REMAINING.md). **2e passe** : [lumière de la cavité](MOUTH-ENGINE-LIGHT.md) · [lèvres 2](MOUTH-ENGINE-LIPS-2.md) · [surface et palette](MOUTH-ENGINE-SURFACE.md) · [langue 2](MOUTH-ENGINE-ORAL-2.md) · [vérification 2](MOUTH-ENGINE-VERIFY-2.md). **3e passe (expressions)** : [grammaire](MOUTH-ENGINE-GRAMMAR.md) · [familles](MOUTH-ENGINE-GRAMMAR-FAMILIES.md) · [vérification 3](MOUTH-ENGINE-VERIFY-3.md) · [matrice](MOUTH-ENGINE-MATRIX.md) · [reste 3](MOUTH-ENGINE-REMAINING-3.md). **5e passe** : [silhouettes, joues, volume](MOUTH-ENGINE-FORM.md) · [reste 5](MOUTH-ENGINE-REMAINING-5.md). Preuves visuelles : `artefacts/mouth-engine-5/`, `artefacts/mouth-engine/` (1re passe), `artefacts/mouth-engine-2/` (2e passe) et `artefacts/mouth-engine-3/` (3e passe).

## Principe

On n'a pas recommencé le moteur. `mouthGeometry()`, `MouthGeo`, le schéma `FaceMouth` et les relations mandibulaires sont conservés ; une **couche d'extension** se calcule après eux et ne les modifie pas.

1. **`FaceMouth` reste l'unique source de l'existant** (`upperLip`, `lowerLip`, `width`, `cupid`, `teeth`, `gums`, `tongue`, `color`…). Les nouveaux sous-objets n'ajoutent que ce qui n'existait pas.
2. **Tout défaut est neutre.** Tant que `lips.mode = legacy`, `dentition.mode = bands`, `oral.mode = legacy`, `repr.mode = volumetric`, `finish.preset = off` et que `aperture`/`commissure` sont à zéro, le rendu est identique à l'octet près (`tests/mouth-ext-neutral.test.ts`, `scripts/regress.ts check`).
3. **La géométrie et sa représentation graphique sont deux couches.** `repr` décide quoi dessiner (volume, aplat, trait) sans jamais modifier la géométrie (testé pour les 8 modes).
4. **Visibilité ≠ intensité** (détail dans [LIPS](MOUTH-ENGINE-LIPS.md)).

## Pourquoi pas les 8 `Spec` proposées

Le document propose `LipSystem`, `LipMorphologySpec`, `LipContourSpec`, `LipVisibilitySpec`, `LipReliefSpec`, `LipSurfaceSpec`, `LipMaterialSpec`, `LipStyleSpec` (et six `Dental*Spec`). Critique :

- **Doublons.** L'épaisseur, la largeur, l'arc de Cupidon, la courbure et l'asymétrie des commissures existent déjà dans `FaceMouth` ; une `LipMorphologySpec` en créerait une seconde copie à synchroniser.
- **Contrat de mesure.** `mouth.shape.*` du système de contrats est calculé sur **toutes** les clés de `MouthGeo` : y ajouter des champs aurait changé des contrats existants. L'extension vit donc dans un module séparé (`mouthExt`).
- **`VisibilitySpec` séparée** : la visibilité appartient à chaque composant (on ne peut pas régler « sillons » sans savoir ce qu'ils sont) ; elle est donc portée par chaque sous-objet, avec un même type `MouthVis`.
- Les familles de dents sont conservées, mais comme **table de règles** (`FAMILIES`), pas comme classes.

## Carte des fichiers

| Rôle | Fichier |
|---|---|
| Contrat Zod des extensions | `src/schema/face-mouth-ext.ts` (branché dans `src/schema/face.ts`) |
| Fente labiale (profil), seul point touchant `geometry.ts` | `src/face/mouth/ext/aperture.ts` |
| Visibilité à 3 canaux | `src/face/mouth/ext/visibility.ts` |
| Lèvres détaillées | `src/face/mouth/ext/lips.ts` |
| Dents (familles puis génération) | `src/face/mouth/ext/dentition-families.ts`, `dentition.ts` |
| Cavité, langue, palais | `src/face/mouth/ext/oral.ts` |
| Générateur de variété (3 niveaux) | `src/face/mouth/ext/variety.ts` |
| Rendu étendu | `src/render/face/structure/mouth-ext/` (`index`, `lips`, `teeth`, `oral`, `material`, `repr`) |
| Vérification (3 couches) | `src/verify/mouth-ext.ts` |
| Tests | `tests/mouth-ext-*.test.ts`, `tests/helpers-mouth-ext.ts`, `tests/mouth-grammar.test.ts` (3e passe) |
| Grammaire expressive (3e passe) | `src/face/mouth/grammar/`, `src/schema/face-mouth-grammar.ts`, `src/verify/mouth-expression*.ts`, `scripts/artefacts-mouth-ext-4.ts`, `scripts/lib/{mouth-matrix,mouth-boards-3}.ts` |
| Planches | `scripts/artefacts-mouth-ext.ts`, `scripts/artefacts-mouth-ext-2.ts`, `scripts/artefacts-mouth-ext-3.ts` (2e passe), `scripts/lib/{mouth-boards,mouth-boards-2,mouth-pixels,mouth-proof-overlay,diversity}.ts` |

Branchement : `renderStructure` appelle `renderMouthExtended` **seulement si** `mouthExtActive(p)` ; sinon le rendu historique (`mouth.ts`) passe tel quel et reste le référent neutre.

## Exemple

```ts
const p = FaceParams.parse({
  anatomyEngine: 'structured',
  mouth: {
    open: 0.8, gums: 0.8, tongue: 0.65,
    aperture: { span: 0.9 },                        // ferme les coins carrés du sourire ouvert
    lips: { mode: 'detailed', roll: -0.4, sublabial: { bumpLeft: 0.8 } },
    dentition: { mode: 'individual', family: 'shark' },
    oral: { mode: 'anatomical', tongue: { twist: 0.6 } },
    finish: { preset: 'gloss', upperColor: '#6b1f3a' },
    repr: { mode: 'hybrid' },
  },
});
```

## Commandes

```
npx tsx scripts/artefacts-mouth-ext.ts [01 02 …]       # planches 01–08
npx tsx scripts/artefacts-mouth-ext-2.ts [heads|verif|variety|expressions|dentition100]
npx tsx scripts/artefacts-mouth-ext-3.ts [light|lips|aperture|surface|palette|tongue|vis|heads|proof|variety]   # planches 14–23
npx vitest run tests/mouth-ext                          # 66 tests
npx tsx scripts/regress.ts check                        # neutralité visuelle
```

## Constat sur le document de travail

Le philtrum est dit « absent comme structure autonome » : `nose.regions.philtrum` (gouttière, crêtes, bande de transition) **existe et est rendu** par le moteur de nez. Il n'a pas été recodé ; l'extension le **raccorde** aux pics de l'arc (`LipAnatomy.philtral`, testé).

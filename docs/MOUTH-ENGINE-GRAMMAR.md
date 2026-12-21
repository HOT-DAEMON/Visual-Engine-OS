# Grammaire expressive de la bouche (T4) — 3e passe

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Familles et paramètres : [GRAMMAR-FAMILIES](MOUTH-ENGINE-GRAMMAR-FAMILIES.md) · vérification : [VERIFY-3](MOUTH-ENGINE-VERIFY-3.md) · matrice : [MATRIX](MOUTH-ENGINE-MATRIX.md) · reste : [REMAINING-3](MOUTH-ENGINE-REMAINING-3.md). Preuves : `artefacts/mouth-engine-3/`.

## Ce que disait le document de travail

> « Le système possède plusieurs déformations expressives, mais il ne dispose pas encore d'une grammaire complète de la bouche. » — 12 familles, expressions combinables, déformations locales et asymétriques, intensité et exagération contrôlées, formes phonétiques ; dette `mouthFor` ↔ déformations structurées.

## Critique avant d'implémenter

| Idée tentante | Pourquoi elle a été écartée |
|---|---|
| Ajouter un champ `mouth.expression` dans `FaceParams` | Il aurait changé le schéma de tous les visages, les contrats `mouth.shape.*` et peut-être des hashs de régression. La grammaire est une **fonction pure** qui COMPILE des couches en un patch de `FaceParams` : aucun rendu existant ne peut changer (aucun fichier suivi de `src/` n'est modifié). |
| Une table de valeurs **absolues** par expression | Un sourire « absolu » écrase la morphologie (lèvres fines et lèvres pleines deviennent identiques). Les variantes produisent des **pulsions relatives** (`add`) ajoutées à la valeur du personnage ; seuls les visèmes sont des **cibles** (`to`), car un phonème est une forme, pas un déplacement. |
| Mélanger les expressions par moyenne pondérée | Deux sourires donneraient la moyenne d'un sourire. On **combine** : un seul contributeur = sa valeur exacte ; mêmes signes = « OU bruité » `1 − Π(1 − cᵢ)` (saturation douce) ; signes contraires = somme (une moue annule un sourire). |
| Réécrire `mouthFor` | Ses graines historiques changeraient. On ajoute à côté `eyeEmotionLayers` / `mouthForEmotion` : les 13 émotions du moteur d'yeux sont traduites en couches de la grammaire. |
| Refaire un moteur de joues/mandibule | Hors périmètre et déjà couvert : la grammaire écrit les axes `deform.expression.*` (joues, plis nasogéniens, menton) et `deform.articulation.*` (serrage, décalage, avancée) **existants**. |

## Architecture

```
ExpressionLayer[]  ──►  compileMouthExpression(layers, base?, {engine})  ──►  patch de FaceParams  ──►  rendu existant
 (famille, variante,         │ collect : add / to / set par chemin pointé                              (aucune nouvelle
  intensité, côté,           │ combine : OU bruité / somme / exact                                      branche de rendu)
  asymétrie, exagération,    │ clamp aux plages du schéma (PATH_RANGES, testées contre le schéma)
  tremblement, graine)       └ modes étendus activés SAUF si la morphologie en a décidé autrement
```

| Fichier | Rôle |
|---|---|
| `src/face/mouth/grammar/types.ts` | familles, `Variant` (`add` / `to` / `set`), `ExpressionLayer` |
| `src/face/mouth/grammar/keys.ts`, `paths.ts` | noms courts des chemins pilotés, plages, lecture/écriture pointée, valeurs de la morphologie |
| `families-a/b/c.ts`, `visemes.ts`, `families.ts` | les 12 familles et leurs variantes ([table](MOUTH-ENGINE-GRAMMAR-FAMILIES.md)) |
| `compose.ts` | `compileMouthExpression`, `applyMouthExpression`, `combine`, `mergeDeep` |
| `eye-link.ts` | émotions d'yeux → couches (dette `mouthFor`) |
| `expect.ts` | **attendus géométriques** de chaque variante (contrat lisible) |
| `src/schema/face-mouth-grammar.ts` | contrat Zod d'une couche (variante validée contre sa famille) |

## Exemple

```ts
import { applyMouthExpression } from 'src/face/mouth/grammar';
const p = FaceParams.parse(applyMouthExpression({ anatomyEngine: 'structured', mouth: { upperLip: 0.1 } }, [
  { family: 'smile', variant: 'forced', intensity: 0.8 },
  { family: 'pain', variant: 'wince', intensity: 0.5, tremor: 0.6, seed: 7 },
  { family: 'contempt', variant: 'smirk', side: -1, intensity: 0.4 },   // côté gauche de l'IMAGE
]));
```

## Propriétés (toutes testées, `tests/mouth-grammar.test.ts`)

- **Identité** : aucune couche ou intensité 0 ⇒ patch vide (`{}`).
- **Relatif** : la pulsion s'ajoute à la morphologie ; `upperLip`, `lowerLip`, `width`, `y` ne sont jamais écrits.
- **Monotonie** : plus d'intensité ⇒ valeur motrice strictement croissante.
- **Déterminisme** : le tremblement dérive d'une graine ; mêmes entrées ⇒ même fente.
- **Côté** : `side` ±1 produit des asymétries exactement opposées ; `asymmetry` fait tirer un côté à n'importe quelle variante.
- **Validité** : toute variante × côté × intensité × exagération compile en `FaceParams` valide ; chaque borne de `PATH_RANGES` est acceptée par le schéma.
- **Moteur** : `legacy` ne pilote que les champs lus par le rendu historique et ne force aucun mode.

## Limites assumées

- Les **joues** ne sont pas un composant propre : elles suivent l'axe `smile` (remontée) et `foldDeepen`. Pas de compression/étirement indépendant.
- `pursed` rétrécit la bouche mais ne la **fronce** pas ; `FV` ne rentre pas la lèvre inférieure sous les dents (non modélisé).
- `surprise.oh` / `speech.AH` étirent la lèvre inférieure (limite de la géométrie historique pour `open` élevé, voir [REMAINING](MOUTH-ENGINE-REMAINING.md), « Problèmes connus »).
- Aucune **temporalité** (T7) : un visème est une pose, pas une séquence.
- `random-face` utilise toujours `mouthFor` (seulement `curve` et `open`) : il **plante** sur l'émotion `anguished` du moteur d'yeux (clé absente de sa table). Non modifié ici pour ne pas déplacer les graines ; la grammaire la gère.

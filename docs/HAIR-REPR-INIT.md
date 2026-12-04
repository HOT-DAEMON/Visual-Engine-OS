# Initialisation explicite du registre des représentations (passe 19)

## Problème
`repr/registry.ts` crée un registre **vide** ; `builtin.ts`, `builtin-board.ts` et `builtin-refs.ts` n'y inscrivent leurs profils que **par effet de bord de l'import**. `src/index.ts` n'importe pas `builtin.ts`.
Conséquence mesurée : un hôte qui n'importe pas ces modules obtient, en silence, le rendu **procédural** (`referenceHair` rend `null` pour un id inconnu) — la même scène donne deux images selon l'ordre des imports.
Les tests de restitution contournaient la difficulté en enregistrant à la main.

## Solution (`src/hair-grammar/repr/init.ts`)
| Fonction | Rôle |
|---|---|
| `ensureBuiltinRepresentations()` | charge les profils du dépôt ; **idempotente** ; **répare** un registre vidé (`clearRepresentations`) ; ne remplace **jamais** une représentation déclarée par l'hôte sous le même id ; rend l'inventaire |
| `representationInventory()` | lecture seule : `loaded` (id, tiers, pose, provenance, couches `ribbons`/`bands`, nombres de rubans / masses / bandes), `missing`, `hostDeclared`, `complete` |
| `requireRepresentation(id)` | rend la représentation ou **lève** en listant les ids chargés |
| `referenceAvailability(id)` | `ready` · `unregistered` · `no-faithful-layer` |

## Décision : `src/index.ts` n'importe PAS `init.ts`
Les profils extraits pèsent ≈ 2,2 Mo de JSON. Les importer depuis le point d'entrée les mettrait dans **chaque** bundle, y compris pour un hôte sans référence ; le registre vide garantit un rendu identique
à l'octet près quand `hair.reference` est absent. C'est à l'hôte d'appeler `ensureBuiltinRepresentations()` **une fois**. Un test de bundle (esbuild, métafichier) prouve que `src/index.ts` n'embarque aucun profil.

## Vérifié dans chaque environnement
| Environnement | Preuve |
|---|---|
| Application / hôte | `tests/hair-repr-init.test.ts` : sans appel, aucun attribut `data-repr=` dans le SVG ; avec appel, `data-repr="ref-03-swept_back"` |
| Script de génération | `scripts/hair-grammar/render-head.ts` appelle `ensureBuiltinRepresentations()` et **lève** si l'inventaire est incomplet |
| Test | 11 tests : registre vide, chargement, idempotence, réparation, ids de l'hôte, couches, `require`, déterminisme |
| Bundle | esbuild : `src/index.ts` sans profils ; l'entrée `repr/init.ts` les embarque tous |
| Inventaire en ligne de commande | `npx tsx scripts/hair-grammar/registry-inventory.ts` (code de sortie 1 si incomplet) |

## Limite
Le rendu principal ne **lève** toujours pas pour un id inconnu (il retombe sur le procédural, comportement historique conservé pour ne casser aucun hôte). Un hôte qui veut l'échec explicite utilise `requireRepresentation`.

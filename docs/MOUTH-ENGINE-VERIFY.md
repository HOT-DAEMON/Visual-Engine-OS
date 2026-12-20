# Vérification et variété

Suite de [MOUTH-ENGINE.md](MOUTH-ENGINE.md). Code : `src/verify/mouth-ext.ts`, `src/face/mouth/ext/variety.ts`, `scripts/lib/diversity.ts`.

## Couche de vérification (3 couches demandées)

Distinction du document : « une bouche peut satisfaire toutes les contraintes numériques et rester visuellement médiocre ». Les contrôles ci-dessous sont donc complétés par la lecture des planches (`artefacts/mouth-engine/`) ; ils détectent des **incohérences**, pas la beauté.

**Géométrie** (`mouthExtGeometryChecks`) : tout est fini ; dents dans la cavité (≥ 99,9 % des sommets) ; aire des dents non nulle ; largeurs positives ; langue dans la cavité ; bords externes des lèvres ordonnés (épaisseur jamais négative) ; lignes de vermillon complètes ; fente dans le philtrum.

**Anatomie** (`mouthExtAnatomyChecks`) : incisives centrales sur la ligne médiane (tolérance qui croît avec diastème et irrégularité) ; collets de l'arcade inférieure sous ceux de la supérieure ; arcades qui ne se croisent pas (tolérance 1 u = `W/300`) ; nombre de dents ≤ demandé ; canine pas plus courte que la latérale (familles régulières) ; langue posée sur le plancher ; reliefs sous-labiaux entre la lèvre et le sillon effectif ; colonnes philtrales près des pics de l'arc.

**Style** (`mouthExtStyleChecks`, lit le MARKUP rendu) : modes à trait sans volume de lèvre ; mode volumétrique avec modelé ; traits entre 0,25 u et 5 u ; homogénéité des traits d'encrage (rapport ≤ 4) ; émail clair ; lèvres distinctes de la peau.

Sévérités : `error` invalide, `warn` signale un défaut esthétique.

## Les contrôles ne sont pas vides (mutations)

`tests/mouth-ext-verify.test.ts` détruit volontairement le résultat et exige que le contrôle correspondant échoue : une dent décalée de 40 px hors cavité, du volume injecté dans le mode `minimal`, une langue remontée de 60 px. Les 10 configurations de la grille passent sans erreur.

## Défauts trouvés PAR cette couche et corrigés

| Contrôle | Cause réelle | Correction |
|---|---|---|
| sommets hors cavité (78–88 %) | colliets posés sur le bord ; inclinaison | confinement vertical des sommets |
| reliefs sous le sillon | lèvre épaisse + bouche très ouverte dépasse le sillon du menton | sillon effectif |
| bord de lèvre sous le bord bas | épaisseur plancher de 0,5 px près des commissures | plancher supprimé |
| dents hors cavité à `span` 0,73 | arcade plus large que la fente | arcade bornée à l'ouverture visible |
| arcades qui se croisent (33 cas / 80) | dents verticales cisaillées + dents dans une fente < 1 px | inclinaison selon la pente, pas de dent si fente < 2 px, partage de la fente |

Contrôle écarté car **mal conçu** : « arcade inférieure au-dessus » comparait le centre des couronnes (faux quand les dents sont hautes) ; remplacé par la comparaison des collets.

## Variété : trois niveaux (`mouthExtDraw(seed, niveau)`)

Flux dérivé (`seed ^ 0x6d6f7574`) : aucun visage existant ne bouge. `controlled` (plages cohérentes) · `combinatorial` (axes indépendants recombinés sur toute la plage) · `experimental` (valeurs poussées vers les bornes, combinaisons contradictoires). Les 6 axes de visibilité de chaque composant, la cicatrice, le liner sont tirés ; **aucun axe numérique figé** (`tests/mouth-ext-variety.test.ts`, 300 tirages). La couverture de la variété de base (`tests/face-variety.test.ts`) exclut ces axes, qui ont leur propre générateur opt-in.

## Mesure sur les images (`variete-mesures.json`, 40 tirages par niveau, graines 1000–1039)

Distance quadratique moyenne par canal (0–255) sur la zone de la bouche, résolution native.

| Population | Distance moyenne | Plus proche voisin (min) | Erreurs de vérification |
|---|---|---|---|
| historique (référence, mêmes graines) | 60,4 | 32,6 | 0 |
| controlled | 38,8 | 23,4 | 0 |
| combinatorial | 59,9 | 36,0 | 1 / 40 |
| experimental | 57,2 | 36,1 | 0 / 40 |

**Lecture honnête.** La distance **moyenne n'augmente pas** : la population historique varie déjà beaucoup via l'ouverture et l'expression, et la distance pixel pondère trop la grande cavité sombre. Ce qui augmente est la distance **minimale** au plus proche voisin (32,6 → 36,0) : moins de bouches qui se ressemblent. `controlled` est plus bas par construction (plages étroites). Aucune affirmation de gain de variété au-delà de cela ; la richesse de détail (dents, vermillon, matériaux) se juge sur les planches, pas sur cette mesure.

## Régression et neutralité

`scripts/regress.ts check` : identique avant/après (34 cas « close », même verdict qu'à l'état initial). Tests ciblés visage/schéma/génération : verts. `tests/nose-visibility.test.ts` (garde-fou de hash du nez « d'avant le pivot ») échoue **à l'identique à l'état initial** ; sans rapport avec la bouche.
